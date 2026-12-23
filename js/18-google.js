/* ---------- Google Calendar ----------
   There is no server. The browser asks Google for a pass that lasts about an hour, and talks to Google directly.
   The client ID is public by design. It only works from the address of this site. */
const GID = '424636062221-n0j637q6p7t19ri4b7thgpomu2bv9asj.apps.googleusercontent.com',
  GSITE = 'https://sandalu.github.io',
  GSCOPE = [
    'https://www.googleapis.com/auth/calendar.events',
    'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
  ],
  GAPI = 'https://www.googleapis.com/calendar/v3/';
let G = [], // a copy of the Google events, one piece for each day
  gtok = null, // { t: pass, till: time it ends }
  gbusy = false,
  gtimer = 0;
try {
  G = JSON.parse(localStorage.getItem(KEY + '-g')) || [];
  gtok = JSON.parse(sessionStorage.getItem(KEY + '-gt'));
} catch {}
const gOn = () => !!(S.g && S.g.on),
  gLive = () => gOn() && gtok && gtok.till > Date.now() + 60000,
  gShow = (a, b = a) =>
    gOn() ? G.filter((p) => p.day >= a && p.day <= b && S.g.list.some((c) => c.id == p.cal && c.on)) : [],
  gTimed = (a, b) => gShow(a, b).filter((p) => !p.all),
  gCol = (p) => {
    const c = S.g.list.find((x) => x.id == p.cal);
    return c && /^#[0-9a-f]{6}$/i.test(c.c) ? c.c : '#8ab4f8';
  };

/* which Aurora events belong in Google: the ones you ticked, and the types you chose to send */
const gAuto = (e) => gOn() && S.g.types.includes(e.kind) && e.day >= S.g.from,
  gWant = (e) => live(e) && (e.g ?? gAuto(e)),
  gLook = (e) => [e.day, Math.round(e.start * 60), Math.round(e.dur * 60), e.title].join('|');
function gPick(e, on) {
  if (on == null) return;
  if (on == gAuto(e)) delete e.g;
  else e.g = on;
}
function gWaiting() {
  const put = S.events.filter((e) => gWant(e) && S.gmap[e.id]?.s != gLook(e)),
    keep = new Set(S.events.filter(gWant).map((e) => String(e.id))),
    del = Object.keys(S.gmap).filter((id) => !keep.has(id));
  return { put, del, n: put.length + del.length };
}

/* signing in */
const gScript = () =>
  (gScript.p ??= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = ok;
    s.onerror = () => {
      gScript.p = null;
      no();
    };
    document.head.append(s);
  }));
async function gSignIn() {
  if (location.origin != GSITE) {
    ask(
      'Google Calendar works on the website',
      [
        {
          html: `<p style="margin-bottom:12px">Google only allows sign in from a real website, not from a file on your computer.</p><p style="margin-bottom:16px"><a href="${GSITE}/Aurora-Dashboard/" target="_blank" rel="noopener" style="color:var(--teal)">Open Aurora on the web</a>. To take your data with you, save a backup in Settings here and restore it there.</p>`,
        },
      ],
      () => {},
      [],
      'Okay',
    );
    return;
  }
  try {
    await gScript();
  } catch {
    return say('Could not reach Google. Check your internet, or an ad blocker, and try again.');
  }
  google.accounts.oauth2
    .initTokenClient({
      client_id: GID,
      scope: GSCOPE.join(' '),
      callback: gSigned,
      error_callback: (e) =>
        say(
          e.type == 'popup_failed_to_open'
            ? 'Your browser blocked the Google window. Allow pop ups for this site and try again.'
            : 'Google sign in was closed before it finished.',
        ),
    })
    .requestAccessToken(gOn() ? { prompt: '', login_hint: S.g.hint } : { prompt: 'select_account' });
}
async function gSigned(r) {
  if (r.error) return say('Google did not give access. Nothing was changed.');
  if (!google.accounts.oauth2.hasGrantedAllScopes(r, ...GSCOPE))
    return say('Aurora needs both boxes ticked in the Google window. Press Connect and tick them.');
  gtok = { t: r.access_token, till: Date.now() + r.expires_in * 1000 };
  try {
    sessionStorage.setItem(KEY + '-gt', JSON.stringify(gtok));
  } catch {}
  const first = !gOn();
  if (first) {
    S.g = {
      on: 1,
      me: S.g?.me || Math.random().toString(36).slice(2, 10),
      list: [],
      types: [],
      from: TODAY,
      at: 0,
      hint: '',
    };
    S.gmap = {};
  }
  if ((await gSync()) && first) gOptions(true);
}

/* talking to Google */
class GError extends Error {}
async function gCall(path, method = 'GET', body) {
  let r;
  try {
    r = await fetch(GAPI + path, {
      method,
      headers: { Authorization: 'Bearer ' + gtok.t, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new GError('Could not reach Google. Your changes are safe here and will be sent later.');
  }
  if (r.status == 404 || r.status == 410) return null;
  if (r.status == 401) {
    gtok = null;
    throw new GError('Your Google sign in ran out. Press Sync to sign in again.');
  }
  if (!r.ok) {
    const j = await r.json().catch(() => ({})),
      why = j.error?.errors?.[0]?.reason || '';
    throw new GError(
      why == 'accessNotConfigured'
        ? 'Google Calendar API is not turned on in your Google project yet.'
        : /limit/i.test(why)
          ? 'Google asked Aurora to slow down. It will try again in a few minutes.'
          : `Google answered with an error (${r.status}). Try Sync again in a minute.`,
    );
  }
  return r.status == 204 ? {} : r.json();
}
async function gAll(path) {
  const out = [];
  let page = '';
  do {
    const j = await gCall(path + (page && '&pageToken=' + encodeURIComponent(page)));
    if (!j) return out;
    out.push(...(j.items || []));
    page = j.nextPageToken || '';
  } while (page);
  return out;
}
const gTime = (day, h) => {
  const d = date(day),
    m = Math.round(h * 60);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60);
};
const dayHour = (s) => {
  const d = new Date(s);
  return [idx(d.getFullYear(), d.getMonth(), d.getDate()), d.getHours() + d.getMinutes() / 60];
};
/* one Google event becomes one piece for each day it touches */
function gPieces(it, cal, a, b) {
  const o = {
      id: it.id,
      cal,
      title: String(it.summary || 'Busy'),
      u: /^https:\/\/(www|calendar)\.google\.com\//.test(it.htmlLink) ? it.htmlLink : '',
      l: String(it.location || '').slice(0, 200),
    },
    out = [];
  if (it.start?.date) {
    for (let d = Math.max(a, fromIso(it.start.date)); d < Math.min(b + 1, fromIso(it.end.date)); d++)
      out.push({ ...o, day: d, start: 0, dur: 0, all: 1 });
  } else if (it.start?.dateTime) {
    const [d1, h1] = dayHour(it.start.dateTime),
      [d2, h2] = dayHour(it.end.dateTime);
    for (let d = Math.max(a, d1); d <= Math.min(b, d2); d++) {
      const s = d == d1 ? h1 : 0,
        e = d == d2 ? h2 : 24;
      if (e > s || d1 == d2) out.push({ ...o, day: d, start: s, dur: Math.max(0.25, e - s) });
    }
  }
  return out;
}
/* read Google first, then send what changed here */
async function gSync(quiet) {
  if (!gLive() || gbusy) return false;
  gbusy = true;
  drawG();
  let ok = false;
  try {
    const a = TODAY - 60,
      b = TODAY + 240,
      was = S.g.list;
    S.g.list = (await gAll('users/me/calendarList?minAccessRole=reader&maxResults=250')).map((c) => ({
      id: c.id,
      n: String(c.summaryOverride || c.summary || 'Calendar'),
      c: String(c.backgroundColor || ''),
      p: +!!c.primary,
      on: was.find((x) => x.id == c.id)?.on ?? +!!(c.selected || c.primary),
    }));
    const main = S.g.list.find((c) => c.p);
    if (main) S.g.hint = main.id;
    const next = [],
      seen = new Set();
    let news = 0,
      gone = 0;
    for (const c of S.g.list) {
      if (!c.on && !c.p) continue;
      const q = new URLSearchParams({
        singleEvents: true,
        maxResults: 2500,
        timeMin: gTime(a, 0).toISOString(),
        timeMax: gTime(b, 24).toISOString(),
      });
      for (const it of await gAll(`calendars/${encodeURIComponent(c.id)}/events?${q}`)) {
        if (it.status == 'cancelled') continue;
        const [me, id] = (c.p && it.extendedProperties?.private?.aurora?.split(':')) || [];
        if (me == S.g.me) {
          const e = S.events.find((x) => x.id == id),
            m = S.gmap[id];
          if (m && m.g == it.id) seen.add(id);
          if (e && gWant(e) && !m && it.start?.dateTime) {
            /* it was sent before, but the note about it was lost */
            S.gmap[id] = { g: it.id, s: '', t: Date.now() };
            seen.add(id);
            continue;
          }
          if (m && m.g == it.id) {
            if (e && gBack(e, m, it)) news++;
            continue;
          }
          if (e) continue;
        }
        next.push(...gPieces(it, c.id, a, b));
      }
    }
    /* sent events that were deleted in Google stay here, and are not sent again */
    if (main)
      for (const [id, m] of Object.entries(S.gmap)) {
        const e = S.events.find((x) => x.id == id);
        if (!e || seen.has(id) || e.day <= a || e.day >= b || Date.now() - m.t < 120000) continue;
        e.g = false;
        delete S.gmap[id];
        gone++;
      }
    G = next;
    try {
      localStorage.setItem(KEY + '-g', JSON.stringify(G));
    } catch {}
    S.g.at = Date.now();
    await gSend();
    ok = true;
    if (gone)
      say(`${many(gone, 'event')} deleted in Google. Aurora keeps ${gone == 1 ? 'it' : 'them'} here only.`);
    else if (news) say(`${many(news, 'event')} moved to match Google.`);
    else if (!quiet) say('Google Calendar is up to date.');
  } catch (e) {
    if (!(e instanceof GError)) console.error(e);
    if (!quiet || !gtok) say(e instanceof GError ? e.message : 'The sync stopped. Try again in a minute.');
  }
  gbusy = false;
  if (S.g) all();
  return ok;
}
/* you moved or renamed a sent event in Google: do the same here, unless it also changed here */
function gBack(e, m, it) {
  if (!it.start?.dateTime || !it.end?.dateTime) return false;
  const [d1, h1] = dayHour(it.start.dateTime),
    [d2, h2] = dayHour(it.end.dateTime),
    end = d2 == d1 ? h2 : d2 == d1 + 1 && h2 == 0 ? 24 : 0,
    o = { day: d1, start: h1, dur: end - h1, title: it.summary || e.title };
  if (gLook(o) == m.s || gLook(e) != m.s || h1 < H0 || !(o.dur > 0)) return false;
  Object.assign(e, o);
  delete e.pd;
  m.s = gLook(e);
  return true;
}
async function gSend() {
  const w = gWaiting();
  for (const id of w.del) {
    await gCall('calendars/primary/events/' + encodeURIComponent(S.gmap[id].g), 'DELETE');
    delete S.gmap[id];
    save();
  }
  for (const e of w.put) {
    const s = gLook(e),
      zone = Intl.DateTimeFormat().resolvedOptions().timeZone,
      at = (h) => ({ dateTime: gTime(e.day, h).toISOString(), timeZone: zone }),
      body = {
        summary: e.title,
        start: at(e.start),
        end: at(endOf(e)),
        extendedProperties: { private: { aurora: S.g.me + ':' + e.id } },
      },
      m = S.gmap[e.id];
    const r =
      (m && (await gCall('calendars/primary/events/' + encodeURIComponent(m.g), 'PATCH', body))) ||
      (await gCall('calendars/primary/events', 'POST', body));
    if (r?.id) S.gmap[e.id] = { g: r.id, s, t: Date.now() };
    save();
  }
}
/* after a change, wait a moment and send it */
function gLater() {
  if (!gOn()) return;
  clearTimeout(gtimer);
  if (!gLive() || gbusy || !gWaiting().n) return;
  gtimer = setTimeout(async () => {
    if (!gLive() || gbusy) return;
    gbusy = true;
    drawG();
    try {
      await gSend();
    } catch (e) {
      say(e instanceof GError ? e.message : 'The sync stopped. Try again in a minute.');
    }
    gbusy = false;
    drawG();
  }, 1500);
}
setInterval(() => !document.hidden && gSync(true), 300000);

/* the line above the calendar */
function drawG() {
  const n = gOn() ? gWaiting().n : 0,
    at = gOn() && S.g.at ? new Date(S.g.at) : null,
    when = at
      ? (at.toDateString() == new Date().toDateString()
          ? ''
          : at.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) + ', ') +
        clock(at.getHours() + at.getMinutes() / 60)
      : '';
  $('#gbar').innerHTML =
    `<svg viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.5 3v4M15.5 3v4M9 15l2 2 4 -4"/></svg>` +
    (gOn()
      ? `<span class="grow"><b>Google Calendar</b> <span class="soft">${gbusy ? 'Syncing now' : `${when ? `Updated ${when}.` : ''} ${n ? `${many(n, 'change')} to send. ${gLive() ? '' : 'Press Sync.'}` : gLive() ? '' : 'Press Sync to refresh.'}`}</span></span><button class="btn" data-gb="sync" ${gbusy ? 'disabled' : ''}>Sync</button><button class="btn" data-gb="opt">Options</button>`
      : `<span class="grow"><b>Google Calendar</b> <span class="soft">See your Google events here, and send Aurora events to Google.</span></span><button class="btn" data-gb="on">Connect</button>`);
}
$('#gbar').onclick = (e) => {
  const k = e.target.dataset.gb;
  if (k == 'opt') gOptions();
  else if (k == 'on' || (k == 'sync' && !gLive())) gSignIn();
  else if (k == 'sync') gSync();
};
function gOptions(first) {
  ask(
    first ? 'Google Calendar is connected' : 'Google Calendar',
    [
      { html: '<h3 style="margin-bottom:8px">Show these calendars in Aurora</h3>' },
      ...S.g.list.map((c, i) => ({ k: 'c' + i, l: esc(c.n), type: 'checkbox', v: c.on })),
      {
        html: '<h3 style="margin:14px 0 4px">Send these to Google by themselves</h3><p class="soft sm" style="margin-bottom:8px">From today on. You can also choose for one event when you edit it.</p>',
      },
      ...S.types.map((t) => ({ k: 't' + t.id, l: esc(t.n), type: 'checkbox', v: S.g.types.includes(t.id) })),
    ],
    (v) => {
      S.g.list.forEach((c, i) => (c.on = +!!v['c' + i]));
      S.g.types = S.types.filter((t) => v['t' + t.id]).map((t) => t.id);
      all();
      if (gLive()) setTimeout(() => gSync());
    },
    [
      [
        'Disconnect',
        () => {
          const t = gtok?.t;
          clearTimeout(gtimer);
          gtok = null;
          G = [];
          S.g = { me: S.g.me };
          S.gmap = {};
          for (const e of S.events) delete e.g;
          try {
            sessionStorage.removeItem(KEY + '-gt');
            localStorage.removeItem(KEY + '-g');
          } catch {}
          if (t && window.google) google.accounts.oauth2.revoke(t, () => {});
          all();
          say('Disconnected. Events that are already in Google stay there.');
        },
      ],
    ],
  );
}
/* a Google event, read only */
function gOpen(id, day) {
  const p = G.find((x) => x.id == id && x.day == day),
    c = p && S.g.list.find((x) => x.id == p.cal);
  if (!p) return;
  ask(
    p.title,
    [
      {
        html: `<p style="margin-bottom:6px">${long(p.day)}, ${p.all ? 'all day' : `${clock(p.start)} to ${clock(endOf(p))}`}</p>${p.l ? `<p class="soft" style="margin-bottom:6px">${esc(p.l)}</p>` : ''}<p class="soft sm" style="margin-bottom:16px">From your Google calendar ${esc(c ? c.n : '')}. ${p.u ? `<a href="${esc(p.u)}" target="_blank" rel="noopener" style="color:var(--teal)">Open it in Google to change it</a>` : ''}</p>`,
      },
    ],
    () => {},
    [],
    'Okay',
  );
  $('#da [data-x=c]').hidden = true;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ge]');
  if (b) gOpen(b.dataset.ge, +b.dataset.gd);
});
