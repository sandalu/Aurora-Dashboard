"""Browser tests. Run with: pytest

Set CHROME_PATH to use an installed Chrome instead of Playwright's own browser.
"""

import datetime as dt
import json
import os
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

URL = (Path(__file__).parent.parent / "index.html").as_uri()
NOW = dt.datetime(2027, 3, 9, 22, 0, tzinfo=dt.timezone.utc)  # Wednesday 10 March 2027, 9am in Sydney


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None, args=["--no-sandbox"])
        yield b
        b.close()


def set_up(page):
    """The first visit: a name, three example goals, all eight usual habits, and no tour."""
    page.fill("[name=name]", "Alex")
    page.click("#da .main")
    for goal in ["Finish my degree", "Get fit", "Save money"]:
        page.click(f"#sg >> text={goal}")
    page.click("#da .main")
    for habit in ["Gym", "Study", "Plan tomorrow", "Protein goal", "Phone away"]:
        page.click(f"#sh >> text={habit}")
    page.click("#da .main")
    page.click("#gtip >> text=Skip")


@pytest.fixture
def page(browser):
    ctx = browser.new_context(viewport={"width": 1500, "height": 950}, timezone_id="Australia/Sydney")
    ctx.route("**/*open-meteo.com/**", lambda r: r.abort())
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.clock.install(time=NOW)
    page.goto(URL)
    set_up(page)
    yield page
    assert errors == []
    ctx.close()


def test_first_visit_asks_for_a_name(page):
    assert page.inner_text("#hello") == "Good morning, Alex"


def test_data_is_kept_after_reload(page):
    page.click("#cups button >> nth=2")
    page.reload()
    assert not page.evaluate("$('#dlg').open")
    assert page.evaluate("ml()") == 600


def test_quick_text_goes_to_the_right_place(page):
    page.fill("#dump", "dentist fri 4pm\nbuy flowers\nlecture every mon 9am to 11am")
    page.click("#sort")
    events = page.evaluate("S.events.map(e => [e.title, iso(e.day), e.start, e.dur])")
    assert ["Dentist", "2027-03-12", 16, 0.5] in events
    assert sum(e[0] == "Lecture" for e in events) == 12
    assert page.evaluate("S.todos.map(t => t.t)") == ["Buy flowers"]


def test_pay_uses_the_evening_rate_and_real_finish_time(page):
    page.evaluate("""() => {
        Object.assign(S.jobs[0], { a: 30, b: 36, from: 18 });
        S.events.push({ id: nid(), day: TODAY, start: 14, dur: 4, title: 'Shift', kind: 'shift', done: false, job: 1 });
        all();
    }""")
    assert page.evaluate("payFor(S.events[0]).m") == 120
    page.click("[data-fi]")
    page.click('#fch [data-h="2"]')
    page.click("#da .main")
    assert page.evaluate("payFor(S.events[0]).m") == 120 + 72


def test_sick_day_cancels_plans_and_keeps_streaks(page):
    page.evaluate("""() => {
        for (let d = TODAY - 3; d < TODAY; d++) W(d).h = { 2: true };
        S.events.push({ id: nid(), day: TODAY, start: 14, dur: 4, title: 'Shift', kind: 'shift', done: false });
        all();
    }""")
    page.click("#sickb")
    page.click("#da .main")
    assert page.evaluate("S.events[0].x") == "sick"
    assert page.evaluate("streak(S.habits[2])") == 3


def test_passing_a_unit_completes_it_in_the_goal_map(page):
    page.click(".nav [data-go=goals]")
    page.click("#medit")
    page.click("#map [data-k=s0_0]")
    page.click('#map [data-k="+"]')
    page.keyboard.type("Statistics")
    page.click("#da .main")
    page.click("#msave")
    page.fill("#grades [data-f=m]", "72")
    page.fill("#grades [data-f=w]", "100")
    page.press("#grades [data-f=w]", "Enter")
    assert page.evaluate("fin(S.goals[0].s[0])")


def test_cancel_in_edit_mode_restores_the_map(page):
    page.click(".nav [data-go=goals]")
    before = page.evaluate("JSON.stringify(S.goals)")
    page.click("#medit")
    page.click("#map [data-k=a0]")
    page.fill("#db [name=t]", "Extra")
    page.click("#da .main")
    page.click("#mcancel")
    page.click("#mcancel")
    assert page.evaluate("JSON.stringify(S.goals)") == before


def test_typed_text_is_never_run_as_html(page):
    page.fill("#todoadd input", "<img src=x onerror=alert(1)>")
    page.press("#todoadd input", "Enter")
    assert page.locator("#todo img").count() == 0


def test_damaged_data_is_kept_as_a_copy(page):
    page.evaluate("localStorage.setItem(KEY, '{bad')")
    page.reload()
    assert page.is_visible("#warn")
    assert page.evaluate("localStorage.getItem(KEY + '-old')") == "{bad"


def test_fits_a_phone(page):
    page.set_viewport_size({"width": 390, "height": 844})
    for screen in ["today", "week", "goals", "year"]:
        page.click(f".nav [data-go={screen}]")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390


def test_city_search(page):
    page.route("**/geocoding-api.open-meteo.com/**", lambda r: r.fulfill(
        status=200, headers={"access-control-allow-origin": "*"},
        body=json.dumps({"results": [{"name": "Perth", "latitude": -31.9, "longitude": 115.8, "country": "Australia"}]})))
    page.click("#set")
    page.fill("[name=city]", "perth")
    page.click("#da .main")
    page.wait_for_function("S.city && S.city.n === 'Perth'")


def test_own_event_type_is_used_by_quick_text(page):
    page.click(".nav [data-go=week]")
    page.click("#tedit")
    page.click("#tyadd")
    page.keyboard.type("Music")
    page.click("#da .main")
    page.evaluate("addEvent(parse('music practice fri 5pm'))")
    kind = page.evaluate("S.events[0].kind")
    assert page.evaluate("k => KIND[k]", kind) == "Music"


def test_removing_a_type_keeps_its_events(page):
    page.evaluate("addEvent(parse('lecture fri 9am'))")
    page.click(".nav [data-go=week]")
    page.click("#tedit")
    page.click('[aria-label="Remove Uni"]')
    page.click("#da .main")
    assert page.evaluate("S.events[0].kind") == "life"


def test_older_data_keeps_its_types_hours_and_events(page):
    page.evaluate("""() => {
        const o = JSON.parse(JSON.stringify(S));
        delete o.types;
        delete o.show;
        Object.assign(o, { targets: { shift: 24, uni: 12, gym: 5, video: 10, life: 4 }, vids: [{ id: 9, t: 'Idea' }] });
        o.events = [{ id: 5, day: TODAY, start: 9, dur: 1, title: 'Edit', kind: 'video', done: false }];
        localStorage.setItem(KEY, JSON.stringify(o));
    }""")
    page.reload()
    assert page.evaluate("S.types.map(t => [t.n, t.h])") == [["Work", 24], ["Uni", 12], ["Gym", 5], ["Life", 4]]
    assert page.evaluate("S.events[0].kind") == "life"
    assert page.evaluate("S.vids.length") == 1


def test_roads_start_empty_and_can_come_from_a_template(page):
    page.click("nav >> text=Roads")
    assert page.evaluate("S.roads") == []
    assert not page.is_visible("#ptf")
    page.click("#roadlist [data-start=pr]")
    page.click("#da .main")
    assert page.locator("#roadlist .rs").count() == 8
    assert page.is_visible("#ptf")
    assert not page.is_visible("#prop")


def test_make_edit_reorder_and_delete_a_road(page):
    page.click("nav >> text=Roads")
    page.click("#roadadd")
    page.click("#rst [data-start='']")
    page.fill("#db [name=t]", "Road to a marathon")
    for i, stop in enumerate(["Run 5 km", "Run 10 km", "Race day"]):
        page.fill(f"#gr [data-j='{i}']", stop)
    page.fill("#gr [data-n='0']", "Go slowly")
    page.click("#da .main")
    assert "Go slowly" in page.inner_text(".nextup")
    page.click("#roadlist .rs >> nth=0")
    assert "Next: Run 10 km" in page.inner_text(".nextup")
    page.click("#roadlist [data-road='0']")
    page.click("#gr [data-u='2']")
    page.click("#da .main")
    page.reload()
    assert page.evaluate("S.roads[0].s.map(s => [s.t, s.d])") == [
        ["Run 5 km", True],
        ["Race day", False],
        ["Run 10 km", False],
    ]
    page.click("nav >> text=Roads")
    page.click("#roadlist [data-road='0']")
    page.click("#da >> text=Delete road")
    page.click("#da >> text=Delete road")
    assert page.evaluate("S.roads") == []


def test_older_roads_keep_their_progress(page):
    page.evaluate(
        """() => { const o = JSON.parse(JSON.stringify(S));
        o.show = { roads: 1 }; o.pts = [1]; o.prop = 'My idea';
        o.roads = { pr: [1,1,0,0,0,0,0,0], phd: [1,0,0,0,0,0,0,0] };
        S = load(o); all(); }"""
    )
    roads = page.evaluate("S.roads.map(r => [r.t, r.s.filter(s => s.d).length, r.s.length])")
    assert roads == [["Road to PR", 2, 8], ["Road to PhD", 1, 8]]
    assert page.evaluate("S.prop") == "My idea"


def test_habits_can_be_added_changed_and_removed(page):
    page.click("#habits button >> nth=2")
    page.click("#hedit")
    page.click("#hr [data-i='7'] [data-rm]")
    page.click("#hrn [data-add='']")
    page.keyboard.type("Walk the dog")
    page.click("#hr [data-i='7'] [data-ic]")
    page.click(".hbp [data-j='9']")
    page.click("#da .main")
    assert page.locator("#habits button").count() == 8
    page.click("text=Walk the dog")
    page.click("#hedit")
    page.click("#hr [data-i='0'] [data-rm]")
    page.click("#da .main")
    page.reload()
    assert page.evaluate("[count(TODAY), total(TODAY), S.habits.at(-1).i]") == [2, 7, 9]
    # yesterday still counts the 8 habits of that day
    assert page.evaluate("total(TODAY - 1)") == 8


def test_cards_can_be_hidden_and_the_row_fills_up(page):
    page.click("#cards")
    page.uncheck("[name=sleep]")
    page.uncheck("[name=gym]")
    page.click("#da .main")
    page.reload()
    assert not page.is_visible("#sleep")
    row = page.evaluate("$$('#today [data-card]:not([hidden])').map(e => +e.style.getPropertyValue('--s'))")
    total = 0
    for width in row:
        total += width
        assert total <= 12
        total %= 12
    assert total == 0


def test_undo_brings_back_a_deleted_event_and_to_do(page):
    page.fill("#todoadd input", "Buy flowers")
    page.press("#todoadd input", "Enter")
    page.click("#todo .x")
    assert page.evaluate("S.todos.length") == 0
    page.click("#toast button")
    assert page.evaluate("S.todos[0].t") == "Buy flowers"
    page.fill("#planadd input", "Dentist 4pm")
    page.press("#planadd input", "Enter")
    page.click("#plan [data-ed]")
    page.click("#da >> text=Delete")
    assert page.evaluate("S.events.length") == 0
    page.click("#toast button")
    assert page.evaluate("S.events[0].title") == "Dentist"


def test_phone_shows_one_day_and_nothing_runs_off_the_screen(page):
    page.set_viewport_size({"width": 390, "height": 844})
    page.reload()
    page.fill("#planadd input", "Dentist 4pm")
    page.press("#planadd input", "Enter")
    page.click("nav >> text=Week")
    assert page.locator("#cal .col").count() == 1
    assert page.locator("#cal .ev").count() == 1
    page.click("#days [data-d='0']")
    page.click("#days [data-d='6']")
    assert page.locator("#cal .ev").count() == 0
    page.click("nav >> text=Goals")
    assert page.evaluate("$('#map').getBoundingClientRect().right <= innerWidth")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def test_older_habits_keep_their_history(page):
    page.evaluate(
        """() => { for (let d = TODAY - 4; d <= TODAY; d++) W(d).h = { 4: true, 5: true };
        const o = JSON.parse(JSON.stringify(S));
        o.habits.forEach(h => { delete h.id; delete h.i; });
        o.habits[4].n = 'Make a video';
        delete o.hid; delete o.oldh; delete o.hide; delete o.novid;
        localStorage.setItem(KEY, JSON.stringify(o)); canSave = false; }"""
    )
    page.reload()
    # the old video habit is gone, but past days still count it
    assert page.evaluate("S.habits.some(h => /video/i.test(h.n))") is False
    assert page.evaluate("[S.habits[4].n, streak(S.habits[4])]") == ["Read", 5]
    assert page.evaluate("[count(TODAY - 2), total(TODAY - 2), total(TODAY)]") == [2, 8, 7]
    page.click("nav >> text=Overview")
    assert "ideo" not in page.inner_text("#overview")


def test_opening_plays_and_a_finished_to_do_leaves_the_list(page):
    assert page.locator("#open").count() == 0
    page.fill("#todoadd input", "Buy flowers")
    page.press("#todoadd input", "Enter")
    page.click("#todo .tick")
    page.wait_for_function("sparks.length > 20")
    assert page.locator("#todo .tick").count() == 0
    page.click("#tdone")
    assert page.locator("#todo .tick").count() == 1
    page.reload()
    assert page.locator("#open").count() == 1
    page.locator("#open").wait_for(state="detached")


def test_no_motion_when_it_is_turned_off(page):
    page.evaluate("S.motion = 'off'; all()")
    page.reload()
    assert page.locator("#open").count() == 0


def test_expenses_budget_and_undo(page):
    page.fill("#dump", "$12.50 lunch\ngroceries $80 yesterday\nbuy flowers")
    page.click("#sort")
    assert page.evaluate("S.spend.map(x => [x.t, x.a, x.cat])") == [["Lunch", 12.5, "food"], ["Groceries", 80, "food"]]
    assert page.evaluate("S.todos.length") == 1
    page.click("nav >> text=Money")
    page.fill("#madd [name=a]", "30")
    page.fill("#madd [name=t]", "Fuel")
    page.click("#madd .main")
    assert page.evaluate("S.spend.at(-1).cat") == "move"
    page.click("#mbudget")
    page.fill("#bg2 [data-i='0'] [data-f=b]", "50")
    page.click("#da .main")
    assert "$42.50 over" in page.inner_text("#mcats")
    page.click("#mlist .mrow >> nth=0")
    page.click("#da >> text=Delete")
    page.click("#toast button")
    assert page.evaluate("S.spend.length") == 3


def test_pay_joins_the_budget_and_can_be_confirmed(page):
    page.evaluate("""() => { Object.assign(S.jobs[0], { n: 'Cafe', a: 30, brk: 0, next: iso(TODAY) });
      const m = wkOf(TODAY) * 7;
      S.events.push({ id: nid(), day: m - 3, start: 9, dur: 4, title: 'Cafe', kind: 'shift', job: 1, done: true });
      all(); }""")
    page.click("nav >> text=Money")
    assert "$120" in page.inner_text("#min")
    page.click("#min [data-key]")
    page.fill("#db [name=a]", "104.40")
    page.click("#da .main")
    assert "confirmed" in page.inner_text("#min")
    page.reload()
    assert page.evaluate("inFor(...span2(my, mm))") == 104.4


def test_a_paid_bill_becomes_an_expense_and_moves_on(page):
    page.click("nav >> text=Money")
    page.click("#mbilladd")
    page.fill("#db [name=t]", "Rent")
    page.fill("#db [name=a]", "450")
    page.fill("#db [name=d]", "2027-01-31")
    page.click("#da .main")
    page.click("#mbills [data-pay]")
    assert page.evaluate("[S.spend[0].a, iso(S.bills[0].next)]") == [450, "2027-02-28"]
    page.click("#mbills [data-pay]")
    assert page.evaluate("iso(S.bills[0].next)") == "2027-03-31"


def test_overview_and_titles_show_real_numbers(page):
    page.click("#habits button >> nth=2")
    page.fill("#dump", "work shift today 1pm to 5pm\n$20 lunch")
    page.click("#sort")
    assert "Afternoon" in page.inner_text("#plan")
    page.click("nav >> text=Overview")
    assert "1 of 9 done today" in page.inner_text("#otitle")
    page.wait_for_timeout(2500)
    assert page.inner_text("#onum div >> nth=0").split() == ["1", "habits", "done"]
    assert "$20" in page.inner_text("#omoney")
    page.click("nav >> text=Week")
    assert "4 hours of work" in page.inner_text("#wtitle")


def test_month_view_opens_a_day(page):
    page.fill("#dump", "dentist fri 4pm")
    page.click("#sort")
    page.click("nav >> text=Week")
    page.click("#wview [data-v=month]")
    assert "Dentist" in page.inner_text("#month")
    page.click("#wnext2")
    assert page.inner_text("#weekname") == "April 2027"
    page.click("#wprev")
    page.click("#month >> text=Dentist")
    assert page.is_visible("#cal")
    assert page.locator("#cal .ev").count() == 1


def test_theme_changes_at_once_and_is_kept(page):
    page.click("#set")
    page.click("#themes [data-theme=mint]")
    assert page.evaluate("document.body.dataset.tone") == "light"
    page.click("#da .main")
    page.reload()
    assert page.evaluate("document.body.dataset.theme") == "mint"


def test_sub_goal_fills_from_a_habit(page):
    page.click(".nav [data-go=goals]")
    page.click("#medit")
    page.click("#map [data-k=a1]")
    page.fill("#db [name=t]", "Read twice")
    page.select_option("#db [name=h]", label="By itself, from the habit Read")
    page.fill("#db [name=n]", "2")
    page.select_option("#db [name=w]", "0")
    page.click("#da .main")
    page.click("#msave")
    assert page.evaluate("part(S.goals[1].s[3])") == 0
    page.evaluate("W(TODAY).h = { 5: true }; W(TODAY - 1).h = { 5: true }; all()")
    page.reload()
    assert page.evaluate("[fin(S.goals[1].s[3]), fill(S.goals[1].s[3].l).t]") == [True, "2 of 2"]
    page.click(".nav [data-go=goals]")
    page.click("#map [data-k=s1_3]")
    assert "fills by itself from Read" in page.inner_text("#toast")


def test_picture_follows_the_clock_and_the_season(page):
    # the test clock is set to a morning in March
    page.evaluate("S.city = { n: 'Canberra', lat: -35.3, lon: 149 }")
    assert page.evaluate("sceneName()") == "Autumn morning"
    page.evaluate("S.city = { n: 'Oslo', lat: 59.9, lon: 10 }")
    assert page.evaluate("sceneName()") == "Spring morning"
    page.click("#set")
    page.select_option("#db [name=st]", "night")
    page.select_option("#db [name=ss]", "winter")
    page.click("#da .main")
    page.reload()
    assert page.inner_text("#gscene") == "Winter night"
    page.click("#tour")
    page.wait_for_function("tour && $('#gscene').textContent != 'Winter night'")
    page.click("#tour")


def test_picture_keeps_moving(page):
    shot = "$('#lights').toDataURL().slice(-4000)"
    before = page.evaluate(shot)
    page.wait_for_timeout(400)
    assert page.evaluate(shot) != before


PIXEL = bytes.fromhex(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c63f8cfc0f01f00050001ff89993d1d0000000049454e44ae426082"
)


def test_vision_board_keeps_photos_and_words(page):
    page.click("nav >> text=Overview")
    page.set_input_files("#vfile", {"name": "lake.png", "mimeType": "image/png", "buffer": PIXEL})
    page.wait_for_function("V.length == 1")
    page.click("#vwords")
    page.fill("#db [name=t]", "A small house near the lake")
    page.select_option("#db [name=g]", "Save money")
    page.click("#da .main")
    page.wait_for_function("V.length == 2")
    page.click("#vback")
    page.reload()
    page.wait_for_function("V.length == 2 && $('#board img')")
    page.click("nav >> text=Overview")
    assert page.locator("#vb img").count() == 1
    assert "Save money, 0%" in page.inner_text("#vb")
    page.click("#vb .vw")
    page.click("#da >> text=Delete")
    page.wait_for_function("V.length == 1")
    page.click("#toast button")
    page.wait_for_function("V.length == 2")


def test_new_people_get_colours_that_follow_the_clock(page):
    assert page.evaluate("[S.theme, document.body.dataset.theme]") == ["auto", "mint"]
    page.evaluate("S.sky = { t: 'night' }; wear('auto')")
    assert page.evaluate("document.body.dataset.theme") == "aurora"


# ---------- Google Calendar, with a pretend Google ----------
SITE = "https://sandalu.github.io/Aurora-Dashboard/"
FAKE_SIGN_IN = """
window.google = { accounts: { oauth2: {
  initTokenClient: (c) => ({ requestAccessToken: () => setTimeout(() =>
    c.callback({ access_token: 'pass', expires_in: 3600, scope: c.scope }), 0) }),
  hasGrantedAllScopes: () => true,
  revoke: (t, f) => f(),
} } };
"""


def timed(id, title, start, end):
    return {
        "id": id,
        "status": "confirmed",
        "summary": title,
        "htmlLink": "https://www.google.com/calendar/event?eid=1",
        "start": {"dateTime": start},
        "end": {"dateTime": end},
    }


@pytest.fixture
def google(browser):
    """The app on its real address, talking to a small pretend Google that keeps its events in a dictionary."""
    root = Path(__file__).parent.parent
    store = {
        "g1": timed("g1", "Dentist <b>", "2027-03-10T14:00:00+11:00", "2027-03-10T15:00:00+11:00"),
        "g2": {**timed("g2", "Family visit", "", ""), "start": {"date": "2027-03-10"}, "end": {"date": "2027-03-12"}},
    }
    calls = []

    def api(route):
        req = route.request
        path = req.url.split("/calendar/v3/")[1].split("?")[0]
        assert req.headers["authorization"] == "Bearer pass"
        if path.startswith("users/me"):
            items = [{"id": "me@example.com", "summary": "Me", "primary": True, "backgroundColor": "#7986cb"}]
            return route.fulfill(json={"items": items})
        key = path.split("/events")[1].strip("/")
        if req.method != "GET":
            calls.append(req.method)
        if req.method == "GET":
            return route.fulfill(json={"items": list(store.values())})
        if req.method == "DELETE":
            store.pop(key, None)
            return route.fulfill(status=204)
        key = key or f"new{len(calls)}"
        store[key] = {"id": key, "status": "confirmed", **store.get(key, {}), **req.post_data_json}
        return route.fulfill(json=store[key])

    ctx = browser.new_context(viewport={"width": 1500, "height": 950}, timezone_id="Australia/Sydney")
    ctx.route("**/*open-meteo.com/**", lambda r: r.abort())
    ctx.route(SITE + "**", lambda r: r.fulfill(path=root / (r.request.url[len(SITE) :].split("?")[0] or "index.html")))
    ctx.route("https://accounts.google.com/gsi/client", lambda r: r.fulfill(body=FAKE_SIGN_IN, content_type="text/javascript"))
    ctx.route("https://www.googleapis.com/**", api)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.clock.install(time=NOW)
    page.goto(SITE)
    set_up(page)
    page.click("nav >> text=Week")
    page.click("#gbar >> text=Connect")
    page.wait_for_selector("text=Google Calendar is connected")
    page.click("#da .main")
    page.store, page.calls = store, calls
    yield page
    assert errors == []
    ctx.close()


def synced(page):
    page.clock.run_for(2000)
    page.wait_for_function("!gbusy && !gWaiting().n")


def test_google_events_show_and_nothing_is_sent_unasked(google):
    synced(google)
    assert "Dentist <b>" in google.inner_text("#cal .gev")
    assert google.locator("#days .gall").count() == 2
    google.click("#cal .gev")
    assert "2pm to 3pm" in google.inner_text("#db")
    google.click("#da .main")
    google.click("nav >> text=Today")
    assert "Dentist <b>" in google.inner_text("#plan")
    google.fill("#planadd input", "Call home 8pm")
    google.press("#planadd input", "Enter")
    synced(google)
    assert google.calls == []


def test_a_ticked_event_is_sent_changed_and_removed(google):
    google.click("#evadd")
    google.fill("#db [name=title]", "Study group")
    google.fill("#db [name=a]", "10:00")
    google.fill("#db [name=b]", "11:30")
    google.check("#db [name=gg]")
    google.click("#da .main")
    synced(google)
    sent = next(e for e in google.store.values() if e["summary"] == "Study group")
    assert sent["start"]["dateTime"] == "2027-03-09T23:00:00.000Z"
    google.evaluate("S.events[0].start = 12; all()")
    synced(google)
    assert google.calls == ["POST", "PATCH"]
    google.click("#gbar >> text=Sync")
    synced(google)
    # it is not shown twice
    assert google.locator("#cal >> text=Study group").count() == 1
    google.evaluate("drop('events', () => true)")
    synced(google)
    assert sorted(google.store) == ["g1", "g2"]
    google.click("#toast button")
    synced(google)
    assert any(e["summary"] == "Study group" for e in google.store.values())


def test_changes_made_in_google_come_back(google):
    google.click("#gbar >> text=Options")
    google.check("#db [name=tshift]")
    google.click("#da .main")
    synced(google)
    google.evaluate(
        "S.events.push({ id: nid(), day: TODAY + 1, start: 9, dur: 4, title: 'Cafe shift', kind: 'shift', job: 1, done: false }); all()"
    )
    synced(google)
    sent = next(e for e in google.store.values() if e["summary"] == "Cafe shift")
    sent["start"] = {"dateTime": "2027-03-11T10:00:00+11:00"}
    google.click("#gbar >> text=Sync")
    synced(google)
    assert google.evaluate("[S.events[0].start, S.events[0].dur]") == [10, 3]
    assert google.calls == ["POST"]
    del google.store[sent["id"]]
    google.evaluate("for (const k in S.gmap) S.gmap[k].t = 0")
    google.click("#gbar >> text=Sync")
    synced(google)
    assert google.evaluate("S.events.length") == 1
    assert google.calls == ["POST"]


def test_disconnect_keeps_google_as_it_is(google):
    google.click("#gbar >> text=Options")
    google.click("#da >> text=Disconnect")
    google.clock.run_for(3000)
    assert google.locator("#cal .gev").count() == 0
    assert google.evaluate("localStorage.getItem(KEY + '-g')") is None
    assert google.calls == []


def test_google_needs_the_website(page):
    page.click("nav >> text=Week")
    page.click("#gbar >> text=Connect")
    assert "works on the website" in page.inner_text("#dt")


def test_new_people_choose_their_own_goals_and_habits(page):
    page.evaluate("S = fresh(); all(); welcome()")
    page.fill("#db [name=name]", "Sam")
    page.click("#da .main")
    page.fill("#sgown", "Open a bakery")
    page.press("#sgown", "Enter")
    page.click("#sg >> text=Travel somewhere new")
    page.click("#da .main")
    page.fill("#shown", "Bake something")
    page.click("#da >> text=Back")
    # going back keeps what was chosen
    page.wait_for_selector("#sg")
    assert page.locator("#sg [aria-pressed=true]").count() == 2
    page.click("#da .main")
    page.fill("#shown", "Bake something")
    page.click("#da .main")
    assert page.evaluate("S.goals.map(g => [g.t, g.s.length])") == [["Travel somewhere new", 3], ["Open a bakery", 0]]
    assert page.evaluate("S.habits.map(h => h.n)") == ["Drink water", "Sleep well", "Read", "Bake something"]
    assert "Open a bakery" in page.text_content("#maph")
    page.click("#gtip >> text=Skip")


def test_goal_screen_helps_when_it_is_empty(page):
    page.evaluate("S.goals = []; all()")
    page.click("nav >> text=Goals")
    assert not page.is_visible("#map") and not page.is_visible("#medit")
    page.click("#mapnone >> text=Get a new job")
    assert page.is_visible("#map") and page.is_visible("#medit")
    assert page.evaluate("S.goals[0].s.length") == 3


@pytest.mark.parametrize("size", [(1500, 950), (390, 780)])
def test_tour_visits_every_screen(page, size):
    page.set_viewport_size({"width": size[0], "height": size[1]})
    page.click("#set")
    page.click("#da >> text=Show me around")
    seen = []
    for _ in range(10):
        page.wait_for_timeout(80)
        seen.append(page.evaluate("$('main > .screen:not([hidden])').id"))
        tip = page.locator("#gtip").bounding_box()
        assert tip["y"] >= 0 and tip["y"] + tip["height"] <= size[1]
        assert tip["x"] >= 0 and tip["x"] + tip["width"] <= size[0]
        page.click("#gtip .main")
    assert seen == ["today"] * 4 + ["week", "goals", "money", "overview", "today", "today"]
    assert not page.is_visible("#guide")


def quick(page, text):
    page.keyboard.press("/")
    page.fill("#qi", text)


def test_quick_add_puts_things_in_the_right_place(page):
    page.click("nav >> text=Goals")
    quick(page, "Dentist fri 4pm")
    assert page.inner_text("#qsay") == "Dentist. Friday 12 March at 4pm."
    page.keyboard.press("Enter")
    quick(page, "$12.50 lunch yesterday")
    page.keyboard.press("Enter")
    assert page.evaluate("[S.spend[0].t, S.spend[0].a, S.spend[0].day - TODAY]") == ["Lunch", 12.5, -1]
    page.click("#toast button")
    assert page.evaluate("S.spend.length") == 0
    # you can choose another place than the one it suggests
    quick(page, "30 fuel")
    page.click("#qto >> text=Money")
    page.click("#qgo")
    quick(page, "Call mum at 5pm")
    page.click("#qto >> text=To do")
    page.click("#qgo")
    assert page.evaluate("[S.events.length, S.spend[0].a, S.spend[0].cat, S.todos[0].t]") == [1, 30, "move", "Call mum at 5pm"]


def test_search_finds_things_and_opens_them(page):
    quick(page, "Dentist fri 4pm")
    page.keyboard.press("Enter")
    page.keyboard.press("Control+k")
    page.fill("#qi", "dent")
    assert "Friday 12 March, 4pm" in page.inner_text("#qr")
    page.keyboard.press("ArrowDown")
    page.keyboard.press("Enter")
    assert page.is_visible("#week")
    quick(page, "emergency")
    page.click("#qr >> text=Emergency fund")
    assert page.is_visible("#goals")
    quick(page, "<img src=x>")
    assert page.locator("#quick img").count() == 0
    page.keyboard.press("Escape")
    # typing / in a box is just a letter
    page.click("nav >> text=Today")
    page.click("#dump")
    page.keyboard.press("/")
    assert not page.is_visible("#quick")


def test_days_since_keeps_the_best_count_after_a_slip(page):
    page.click("#sinceadd")
    page.fill("#db [name=t]", "Fast food")
    page.fill("#db [name=d]", "2027-02-26")
    page.click("#da .main")
    assert "12" in page.inner_text("#since .ring")
    page.click("#since [data-slip]")
    assert page.evaluate("[sinceDays(S.since[0]), sinceBest(S.since[0])]") == [0, 12]
    page.click("#toast button")
    assert page.evaluate("[sinceDays(S.since[0]), S.since[0].slips]") == [12, 0]
    page.click("#since [data-slip]")
    page.reload()
    assert "Your best is 12 days" in page.inner_text("#since")


def test_medals_are_earned_and_taken_back_the_same_day(page):
    page.click("#habits >> text=Read")
    page.wait_for_selector("#cheer >> text=First light")
    assert page.evaluate("Object.keys(S.medals)") == ["light"]
    page.click("#habits >> text=Read")
    page.wait_for_function("!Object.keys(S.medals).length")
    # an older medal is kept, also after a reload
    page.evaluate("S.medals.light = TODAY - 5; all()")
    page.wait_for_timeout(600)
    page.reload()
    page.wait_for_timeout(600)
    page.click("nav >> text=Overview")
    assert page.inner_text("#mcount") == "1 of 16 stars"
    page.click("#medals [data-m=week]")
    assert "0 of 7" in page.inner_text("#minfo")


def test_someone_with_history_gets_one_message_for_all_medals(page):
    page.evaluate("for (let d = TODAY - 34; d <= TODAY; d++) W(d).h = { 5: true }; S.log[TODAY - 1].line = 'hi'; all()")
    page.wait_for_selector("#cheer >> text=You already have 3 stars")
    assert sorted(page.evaluate("Object.keys(S.medals)")) == ["light", "month", "week"]


def test_a_backup_with_broken_new_parts_still_opens(page):
    got = page.evaluate(
        "(() => { const n = load({...S, since: [{t: 5, from: 3, id: '<b>'}, {t: 'x'}, null], medals: {light: 'x', week: 4}});"
        "return [n.since.length, typeof n.since[0].t, typeof n.since[0].id, n.medals] })()"
    )
    assert got == [1, "string", "number", {"week": 4}]


MONTH = """
    const [a, z] = span2(2027, 1);
    for (let d = a; d <= z; d++) { W(d).h = { 5: true, 2: d % 2 == 0 }; W(d).s = 7.5; W(d).tow = 1; }
    S.events.push({id: 801, title: 'Cafe', day: a + 5, start: 9, dur: 6, kind: 'shift', done: true});
    S.spend.push({id: 802, t: 'Rent secret', a: 777, day: a + 2, cat: 'home'});
    all();
"""


def test_month_story_shows_the_last_whole_month(page):
    page.evaluate(MONTH)
    page.click("nav >> text=Overview")
    assert page.inner_text("#splay") == "Play your February"
    page.click("#splay")
    seen = []
    for _ in range(8):
        seen.append(page.inner_text("#stbody"))
        if page.is_disabled("#stnext"):
            break
        page.click("#stnext")
    text = "\n".join(seen)
    assert "You lit up 28 of 28 days." in text and "Your longest run was 28 days." in text
    assert "You worked 6 hours." in text and "$777" in text
    assert page.evaluate("st.f.best.map((x) => [x.h.n, x.n])") == [["Sleep well", 28], ["Read", 28], ["Study", 14]]
    assert page.evaluate("st.f.hab") == 70
    # the picture downloads, and money is never on it
    assert "777" not in page.evaluate("JSON.stringify(storyNums(st.f))")
    with page.expect_download() as d:
        page.click("#stbody >> text=Save as picture")
    assert d.value.suggested_filename == "Aurora February 2027.png"
    page.keyboard.press("Escape")
    assert not page.is_visible("#story")


def test_month_story_moves_by_itself_and_can_pause(page):
    page.evaluate(MONTH)
    page.evaluate("openStory()")
    page.click("#stpause")
    page.evaluate("st.t = LONG - 50")
    page.wait_for_timeout(400)
    assert page.evaluate("st.i") == 0
    page.click("#stpause")
    page.wait_for_function("st.i == 1")
    page.keyboard.press("ArrowLeft")
    assert page.evaluate("st.i") == 0


def test_month_story_button_waits_for_something_to_tell(page):
    page.click("nav >> text=Overview")
    assert not page.is_visible("#splay")


def test_breathe_for_a_minute_counts_and_can_fill_a_habit(page):
    page.evaluate("S.habits.push({id: S.hid++, i: 9, n: 'Breathe', sub: '1 minute', c: '#7fd8c4', a: 'breathe'}); all()")
    page.click("#brgo")
    assert page.inner_text("#brword") == "Breathe in"
    page.evaluate("br.at -= 5000")
    page.wait_for_selector("#brword >> text=Breathe out")
    # stopping early does not count
    page.click("#brgo")
    assert page.evaluate("L().br || 0") == 0
    page.click("#brgo")
    page.evaluate("br.at -= 60000")
    page.wait_for_selector("#brn >> text=1 minute today")
    assert page.evaluate("done(S.habits.at(-1))") is True


def test_sleep_shows_hours_and_minutes(page):
    page.evaluate("setSleep(5.5)")
    assert "5h 30m" in page.text_content("#sleep")


def test_money_left_counts_bills_and_adds_usuals_with_one_tap(page):
    page.evaluate("""
        S.cats.forEach((c) => (c.b = 0)); S.cats[0].b = 300;
        for (let i = 1; i < 4; i++) S.spend.push({id: nid(), t: 'Coffee', a: 5, day: TODAY - i, cat: 'food'});
        S.bills.push({id: nid(), t: 'Phone', a: 25, every: 'm', cat: 'home', next: TODAY + 2, d: 12});
        S.bills.push({id: nid(), t: 'Bus pass', a: 10, every: 'w', cat: 'move', next: TODAY + 1});
        all();
    """)
    page.click("nav >> text=Money")
    assert page.evaluate("leftIn(my, mm).left") == 285
    # today is 10 March: the phone once, and the bus pass on 11, 18 and 25 March
    assert "$55 of it is for bills. The rest is about $10 a day for 22 days." in page.inner_text("#lsay")
    page.click("#lchips [data-ns]")
    assert "1 day with no spending" in page.inner_text("#lnote")
    page.click("#lchips >> text=Coffee")
    assert page.evaluate("leftIn(my, mm).left") == 280
    assert page.locator("#receipt [data-id]").count() == 4
    assert page.is_disabled("#lchips [data-ns]")
    page.click("#toast button")
    assert page.evaluate("leftIn(my, mm).left") == 285
    # money in is used in place of the budget as soon as there is some
    page.evaluate("S.income.push({id: nid(), t: 'Gift', a: 1000, day: TODAY}); all()")
    assert page.evaluate("leftIn(my, mm).left") == 985


def test_the_tree_has_one_leaf_for_each_day_and_looks_ahead(page):
    page.click("nav >> text=Year")
    assert page.inner_text("#tday") == "Day 1"
    assert "first leaf" in page.inner_text("#tsay")
    page.evaluate("for (let d = TODAY - 19; d <= TODAY; d++) if (d % 2 == TODAY % 2) W(d).h = { 5: true }; all()")
    # the first of the 20 days had nothing, so the tree starts one day later
    assert page.inner_text("#tday") == "Day 19"
    assert page.evaluate("[tdata.q.real, tdata.q.leaves.length]") == [10, 10]
    page.evaluate("$('#tslide').value = 365; $('#tslide').oninput({ target: $('#tslide') })")
    assert page.inner_text("#tday") == "Day 365"
    assert "if you keep going like now" in page.inner_text("#twhen")
    real, every = page.evaluate("[tdata.q.real, tdata.q.leaves.length]")
    assert real == 10 and 180 <= every <= 195
    page.click("#ttoday")
    assert page.inner_text("#tday") == "Day 19"
    # after 365 days a new tree starts
    assert page.evaluate("(() => { W(TODAY - 400).h = { 5: true }; const T = treeYear(); return [T.k, T.now] })()") == [1, 36]


def points(page, **a):
    return page.evaluate("(a) => { const r = score(a); return [r.now, r.then] }", a)


def test_points_for_the_test_today_and_the_new_one(page):
    # age and English
    ages = {"18": (25, 35), "21": (25, 40), "25": (30, 40), "30": (30, 32), "33": (25, 32), "34": (25, 24)}
    ages |= {"37": (25, 16), "40": (15, 8), "42": (15, 4), "44": (15, 0)}
    for k, v in ages.items():
        assert points(page, age=k) == list(v), k
    assert points(page, eng="s") == [20, 40]
    # work: capped at 20 today, one amount in the new test
    assert points(page, au="8", os="8", work="1") == [20, 20]
    # priority skills take the place of the qualification
    assert points(page, edu="b", prio="y") == [15, 50]
    assert points(page, edu="phd", prio="y") == [20, 50]
    # only today: STEM research and professional year. Regional is not in the new 189
    assert points(page, stem="y", py="y", reg="y", lang="y", study="y") == [30, 10]
    # the nine partner rows of the new table
    assert points(page, par="no") == [10, 20]
    rows = {("phd", "s"): 20, ("phd", "p"): 15, ("phd", ""): 10, ("b", "s"): 15, ("b", "p"): 10, ("b", ""): 5}
    rows |= {("", "s"): 10, ("", "p"): 5, ("", "c"): 0}
    for (q, e), want in rows.items():
        assert points(page, par="y", pq=q, pe=e)[1] == want, (q, e)
    assert points(page, par="y", pe="c", ps="y")[0] == 10
    assert points(page, par="y", pe="c")[0] == 5
    assert points(page, par="o", pe="s", pq="phd") == [5, 0]


def test_points_card_saves_answers_and_shows_both_tests(page):
    page.click("nav >> text=Roads")
    page.click("#roadlist [data-start=pr]")
    page.click("#da .main")
    assert "Still to answer" in page.inner_text("#pttodo")
    for k, v in {"age": "30", "eng": "s", "edu": "b", "study": "y", "reg": "y", "par": "no"}.items():
        page.select_option(f"#ptf [data-p={k}]", v)
    assert page.locator("#ptt .ptn").all_inner_texts() == ["85", "117"]
    # the 190 gets the regional 5 and a state group of 5 to 25
    assert "127 to 147" in page.inner_text("#ptt")
    assert not page.is_visible("#pttodo")
    page.reload()
    assert page.evaluate("S.pt.eng") == "s"


def test_older_points_answers_move_over_and_age_is_asked_again(page):
    got = page.evaluate("load({ ...S, pt: undefined, pts: [1, 3, 0, 1, 0, 0, 0, 0, 0, 0, 2] }).pt")
    assert got == {"eng": "s", "edu": "b", "au": "1", "study": "y", "par": "y", "pe": "c", "ps": "y"}
    # answers nobody touched are not counted as answers
    assert page.evaluate("load({ ...S, pt: undefined, pts: Array(11).fill(0) }).pt") == {}
    note = page.evaluate(
        "load({ ...S, roads: [{ t: 'Road to PR', x: 'pr', s: [{ t: 'a', n: '65 points is the minimum. Real invitations often need more.' }, { t: 'b', n: 'mine' }] }] }).roads[0].s.map((s) => s.n)"
    )
    assert "1 July 2027" in note[0] and note[1] == "mine"


def test_review_is_written_from_what_was_logged(page):
    # today is Wednesday 10 March 2027. Look at the week before
    page.click("nav >> text=Week")
    page.evaluate("wk = wkOf(TODAY) - 1; drawWeek()")
    assert "nothing to say" in page.inner_text("#rvf")
    assert page.locator("#rvf textarea").count() == 0
    page.evaluate("""
        const a = (wkOf(TODAY) - 1) * 7;
        for (let d = a; d < a + 7; d++) { W(d).h = { 5: true }; W(d).s = d < a + 4 ? 5 : 6; }
        W(a + 6).sick = 1;
        S.events.push({id: 901, title: 'Dentist', day: a, start: 9, dur: 1, kind: 'life', done: false});
        S.events.push({id: 902, title: 'Away', day: a, start: 9, dur: 1, kind: 'life', done: false, x: 'cancel'});
        all();
    """)
    good, bad = page.evaluate("(() => { const r = reviewOf(wk); return [r.good.map((x) => x.slice(0, 2)), r.bad.map((x) => x.slice(0, 2))] })()")
    # the sick day is left out, and so is the cancelled plan
    assert ["Read", "6 of 6 days"] in good
    assert ["1 plan not ticked", "Dentist"] in bad
    assert any(x[0] == "Short sleep" for x in bad)
    assert "1 sick day not counted" in page.inner_text("#rvw")
    # a focus can not be chosen for a week that is over
    page.evaluate("wk = wkOf(TODAY) - 2; drawWeek()")
    assert page.locator("#rvf [data-own]").count() == 0
    page.evaluate("wk = wkOf(TODAY) - 1; drawWeek()")
    # untick a day, and the review follows
    page.evaluate("W(wk * 7).h = {}; all()")
    assert "5 of 6 days" in page.inner_text("#rvf")


def test_focus_is_measured_the_next_week(page):
    page.click("nav >> text=Week")
    page.evaluate("wk = wkOf(TODAY) - 1; drawWeek()")
    page.click("#rvf [data-own]")
    page.select_option("#db [name=w]", "h5")
    page.fill("#db [name=n]", "9")
    page.click("#da .main")
    assert page.inner_text("#de") == "A week has 7 days."
    page.fill("#db [name=n]", "2")
    page.click("#da .main")
    page.evaluate("W(TODAY - 1).h = { 5: true }; all()")
    page.reload()
    assert "Read on 2 days" in page.inner_text("#wfocus") and "1 of 2" in page.inner_text("#wfocus")
    page.click("#habits >> text=Read")
    assert "Done" in page.inner_text("#wfocus")
    page.click("nav >> text=Week")
    assert "Done. You reached 2." in page.inner_text("#rvf .rvc")


def test_older_review_notes_are_kept(page):
    page.evaluate("S.review[wkOf(TODAY)] = ['Went <b>great</b>', '', 'Rest']; S = load(JSON.parse(JSON.stringify(S))); all()")
    page.click("nav >> text=Week")
    page.click("#rvf summary")
    assert "Went <b>great</b>" in page.inner_text(".rvo")
