/* ---------- weekly review: written from what was logged, so nobody can type a week that did not happen ---------- */
/* everything that was really logged in week w. Sick days are left out, and today only counts for what is done */
function weekFacts(w) {
  const a = w * 7,
    z = Math.min(a + 6, TODAY),
    first = Math.min(...Object.keys(S.log).map(Number), TODAY),
    days = [];
  for (let d = Math.max(a, first); d <= z; d++) days.push(d);
  const well = days.filter((d) => !sick(d)),
    seen = days.filter((d) => S.log[d]),
    habits = [...S.habits, ...S.oldh]
      .map((h) => {
        const on = well.filter((d) => had(d).includes(h)),
          n = on.filter((d) => S.log[d] && done(h, d)).length;
        return { h, n, of: on.filter((d) => d < TODAY || done(h, d)).length };
      })
      .filter((x) => x.of),
    ev = S.events.filter((e) => e.day >= a && e.day <= z && live(e) && !sick(e.day)),
    past = ev.filter((e) => e.done || e.day < TODAY),
    nights = seen.map((d) => L(d).s).filter((s) => s > 0);
  return {
    a,
    z,
    days,
    seen,
    habits,
    past,
    nights,
    sick: days.length - well.length,
    full: seen.filter((d) => total(d) && count(d) == total(d)).length,
    done: past.filter((e) => e.done).length,
    left: past.filter((e) => !e.done),
    tow: seen.reduce((s, d) => s + (L(d).tow || 0), 0),
    out: spentIn(a, z),
    any: seen.some((d) => count(d) || L(d).s || L(d).tow) || past.some((e) => e.done) || spentIn(a, z) > 0,
  };
}
const weekBudget = () => (S.cats.reduce((s, c) => s + (+c.b || 0), 0) * 12) / 52,
  nOf = (n, m) => `${n} of ${many(m, 'day')}`;
/* what went well and what slipped: [headline, the numbers behind it, how strong it is] */
function reviewOf(w) {
  const f = weekFacts(w),
    b = weekFacts(w - 1),
    over = f.a + 6 < TODAY || f.a + 6 == TODAY,
    good = [],
    bad = [],
    was = (h) => (b.any ? b.habits.find((x) => x.h == h) : null);
  if (!f.any) return { f, good, bad };
  for (const x of f.habits) {
    /* with enough nights logged, the sleep line below says it better */
    if (x.h.a == 'sleep' && f.nights.length >= 3) continue;
    const p = was(x.h),
      r = x.n / x.of,
      up = p && over && p.of >= 5 ? x.n - p.n : 0;
    if (x.n && (r >= 0.7 || up >= 2))
      good.push([
        x.h.n,
        nOf(x.n, x.of) + (up > 0 ? `, up from ${p.n} the week before` : ''),
        r + Math.max(0, up) / 5,
        1,
      ]);
    else if (x.of >= 3 && (x.n == 0 || up <= -2))
      bad.push([
        x.h.n,
        nOf(x.n, x.of) + (up < 0 ? `, down from ${p.n} the week before` : ''),
        1 - r - up / 5,
        1,
      ]);
  }
  if (f.full)
    good.push([many(f.full, 'full sky', 'full skies'), 'Every habit done in one day', 0.8 + f.full / 7]);
  if (f.past.length) {
    const r = f.done / f.past.length;
    if (f.done && r >= 0.6)
      good.push(['Kept your plans', `${f.done} of ${many(f.past.length, 'plan')} ticked`, r]);
    if (f.left.length && r < 0.6) {
      const names = [...new Set(f.left.map((e) => e.title))];
      bad.push([
        many(f.left.length, 'plan') + ' not ticked',
        names.slice(0, 3).join(', ') + (names.length > 3 ? ` and ${names.length - 3} more` : ''),
        1 - r,
      ]);
    }
  }
  if (f.nights.length >= 3) {
    const m = mean(f.nights),
      short = f.nights.filter((s) => s < 6).length;
    if (m >= 7)
      good.push([
        'Slept well',
        `${one(m)} hours a night, from ${many(f.nights.length, 'night')} logged`,
        0.9,
      ]);
    else if (m < 6.5)
      bad.push([
        'Short sleep',
        `${one(m)} hours a night${short ? `, ${many(short, 'night')} under 6 hours` : ''}`,
        0.9,
      ]);
  }
  if (f.tow >= 4)
    good.push([`${one((f.tow * 25) / 60)} hours of focus`, many(f.tow, 'focus block'), 0.6 + f.tow / 40]);
  const plan = weekBudget();
  if (plan && f.out > plan * 1.1)
    bad.push([
      'Spent over budget',
      `${cash(f.out)}, and a week of your budget is about ${cash(plan)}`,
      Math.min(1.2, f.out / plan - 0.4),
    ]);
  else if (plan && f.out && over)
    good.push(['Inside your budget', `${cash(f.out)} of about ${cash(plan)} for a week`, 0.7]);
  for (const x of S.since)
    if (x.slips && x.from >= f.a && x.from <= f.z)
      bad.push([x.t, `The count started again on ${fmt(x.from, { weekday: 'long' })}`, 0.8]);
  for (const m of MEDALS)
    if (S.medals[m.id] >= f.a && S.medals[m.id] <= f.z) good.push([`New star: ${m.n}`, m.how, 0.75]);
  /* four lines at most. Habits fill them only when nothing else happened, or they would hide the rest */
  const top = (l) => {
    l.sort((p, q) => q[2] - p[2]);
    const hs = l.filter((x) => x[3]),
      rest = l.filter((x) => !x[3]);
    return [...hs.slice(0, Math.max(2, 4 - rest.length)), ...rest].slice(0, 4);
  };
  return { f, good: top(good), bad: top(bad) };
}
/* a focus is always something the app can count: a habit, long nights, focus blocks or plans */
function focusName(x) {
  const h = [...S.habits, ...S.oldh].find((q) => q.id == x.h);
  return x.k == 'habit'
    ? `${h ? h.n : 'A habit'} on ${many(x.n, 'day')}`
    : x.k == 'sleep'
      ? `Sleep 7 hours on ${many(x.n, 'night')}`
      : x.k == 'tow'
        ? `Finish ${many(x.n, 'focus block')}`
        : `Tick off ${many(x.n, 'plan')}`;
}
function focusHave(x, w) {
  let n = 0;
  for (let d = w * 7; d <= Math.min(w * 7 + 6, TODAY); d++) {
    if (x.k == 'plans') n += S.events.filter((e) => e.day == d && e.done && live(e)).length;
    else if (S.log[d]) {
      const h = [...S.habits, ...S.oldh].find((q) => q.id == x.h);
      n +=
        x.k == 'habit'
          ? +!!(h && had(d).includes(h) && done(h, d))
          : x.k == 'sleep'
            ? +(L(d).s >= 7)
            : L(d).tow || 0;
    }
  }
  return n;
}
/* up to three ideas for the week after w, small enough to reach */
function focusIdeas(w) {
  const { f } = reviewOf(w),
    l = [],
    next = (w + 1) * 7,
    due = S.due
      .filter((u) => u.day >= Math.max(next, TODAY) && u.day < next + 14)
      .sort((p, q) => p.day - q.day)[0];
  if (due)
    l.push({ k: 'tow', n: Math.max(6, Math.min(16, f.tow + 2)), why: `${due.t} is due ${long(due.day)}` });
  const weak = f.habits
    .filter((x) => S.habits.includes(x.h) && x.h.a != 'sleep' && x.of >= 3 && x.n / x.of < 0.7)
    .sort((p, q) => p.n / p.of - q.n / q.of);
  for (const x of weak.slice(0, 2))
    l.push({ k: 'habit', h: x.h.id, n: Math.min(7, x.n + 2), why: `It was ${nOf(x.n, x.of)}` });
  if (f.nights.length >= 3 && mean(f.nights) < 7)
    l.push({
      k: 'sleep',
      n: Math.min(7, f.nights.filter((s) => s >= 7).length + 2),
      why: `Your average was ${one(mean(f.nights))} hours`,
    });
  if (f.past.length >= 3 && f.done / f.past.length < 0.6)
    l.push({ k: 'plans', n: f.done + 2, why: `You ticked ${f.done} of ${f.past.length}` });
  if (!l.length && S.habits.length) {
    const h = f.habits.filter((x) => S.habits.includes(x.h)).sort((p, q) => q.n - p.n)[0];
    l.push({
      k: 'habit',
      h: (h?.h || S.habits[0]).id,
      n: Math.min(7, Math.max(3, h?.n || 0)),
      why: f.any ? 'Keep your strongest habit going' : 'A small first step',
    });
  }
  return l.slice(0, 3);
}
const sameFocus = (p, q) => !!p && !!q && p.k == q.k && p.h == q.h && p.n == q.n;
let ideas = [];
function drawReview() {
  const { f, good, bad } = reviewOf(wk),
    ahead = f.a > TODAY,
    running = !ahead && f.a + 6 > TODAY,
    planned = Object.keys(KIND).reduce((s, k) => s + hrs(f.a, f.a + 6, k), 0),
    marks = f.habits.reduce((s, x) => [s[0] + x.n, s[1] + x.of], [0, 0]),
    now = S.focus[wk],
    next = S.focus[wk + 1];
  $('#rvw').textContent = ahead
    ? 'This week has not started'
    : (running
        ? 'So far this week'
        : [f.a, f.a + 6].map((d) => fmt(d, { day: 'numeric', month: 'short' })).join(' to ')) +
      (f.sick ? `. ${many(f.sick, 'sick day')} not counted` : '');
  $('#rvs').innerHTML = [
    [marks[1] ? Math.round((marks[0] / marks[1]) * 100) + '%' : '0%', 'habits done'],
    [`${f.done} of ${f.past.length}`, 'plans ticked'],
    [one((f.tow * 25) / 60), 'hours of focus'],
    [n1(planned), 'hours in your calendar'],
  ]
    .map((x) => `<span><b class="num">${x[0]}</b><span class="soft sm">${x[1]}</span></span>`)
    .join('');
  const list = (l, none) =>
    l.length
      ? `<ul>${l.map(([t, y]) => `<li><b>${esc(t)}</b><span class="soft sm">${esc(y)}</span></li>`).join('')}</ul>`
      : `<p class="soft">${none}</p>`;
  let check = '';
  if (now) {
    const n = focusHave(now, wk),
      ok = n >= now.n;
    check = `<div class="rvc ${ok ? 'ok' : ''}"><b>${ahead || running ? 'Your focus' : 'Your focus was'}: ${esc(focusName(now))}</b><span>${
      ahead
        ? 'It starts on Monday.'
        : ok
          ? `Done. You reached ${n}.`
          : running
            ? `${n} of ${now.n} so far.`
            : `You reached ${n} of ${now.n}.`
    }</span></div>`;
  }
  /* notes typed in the older version stay readable */
  const old = (S.review[wk] || []).filter(Boolean);
  /* once the week of the focus is over, it can not be chosen or changed any more */
  const shut = wk + 1 < wkOf(TODAY);
  ideas = ahead || shut ? [] : focusIdeas(wk);
  if (next && !shut && !ideas.some((x) => sameFocus(x, next)))
    ideas.unshift({ ...next, why: 'You chose this' });
  put(
    '#rvf',
    `${check}<div><h3>What went well</h3>${list(
      good,
      ahead
        ? 'Nothing to review yet.'
        : f.any
          ? 'Nothing stands out yet.'
          : 'Nothing was logged, so there is nothing to say.',
    )}</div><div><h3>What slipped</h3>${list(
      bad,
      ahead
        ? 'Nothing to review yet.'
        : f.any
          ? 'Nothing slipped in what you logged.'
          : 'Tick habits and plans, and Aurora writes this for you.',
    )}</div><div><h3>Focus for ${wk == wkOf(TODAY) ? 'next week' : 'the week after'}</h3>${
      ahead
        ? '<p class="soft">Choose it in the review of the week before.</p>'
        : shut
          ? next
            ? `<ul><li><b>${esc(focusName(next))}</b><span class="soft sm">${focusHave(next, wk + 1) >= next.n ? 'Reached' : `You reached ${focusHave(next, wk + 1)} of ${next.n}`}</span></li></ul>`
            : '<p class="soft">No focus was chosen.</p>'
          : `<div class="rvi">${ideas
              .map(
                (x, i) =>
                  `<button data-k="fi${i}" data-fo="${i}" aria-pressed="${sameFocus(x, next)}"><b>${esc(focusName(x))}</b><span class="sm">${esc(x.why)}</span></button>`,
              )
              .join('')}<button class="lnk" data-k="fown" data-own>Choose another</button></div>`
    }</div>${old.length ? `<details class="rvo"><summary>Your older notes</summary>${old.map((t) => `<p>${esc(t)}</p>`).join('')}</details>` : ''}`,
  );
  $('#rvtrue').textContent = ahead
    ? ''
    : 'Written from what you ticked and logged. To change it, update your days.';
}
/* the focus of this week, also on Today */
function drawFocusLine() {
  const x = S.focus[wkOf(TODAY)],
    el = $('#wfocus');
  el.hidden = !x;
  if (!x) return;
  const n = focusHave(x, wkOf(TODAY));
  el.innerHTML = `<span>This week: <b>${esc(focusName(x))}</b></span><span class="num">${n >= x.n ? 'Done' : `${n} of ${x.n}`}</span><span class="bar"><i style="width:${Math.min(1, n / x.n) * 100}%"></i></span>`;
}
function setFocus(x) {
  const w = wk + 1,
    was = S.focus[w];
  if (sameFocus(was, x)) delete S.focus[w];
  else S.focus[w] = { k: x.k, n: x.n, ...(x.h != null ? { h: x.h } : {}) };
  all();
  toast(S.focus[w] ? `Focus set: ${focusName(x)}.` : 'Focus removed.', () => {
    if (was) S.focus[w] = was;
    else delete S.focus[w];
  });
}
$('#rvf').onclick = (e) => {
  const b = e.target.closest('[data-fo]');
  if (b) return setFocus(ideas[b.dataset.fo]);
  if (!e.target.closest('[data-own]')) return;
  ask(
    'Choose your focus',
    [
      {
        k: 'w',
        l: 'What',
        type: 'select',
        v: '',
        o: [
          ...S.habits.map((h) => ['h' + h.id, h.n + ', in days']),
          ['sleep', 'Sleep 7 hours, in nights'],
          ['tow', 'Focus blocks of 25 minutes'],
          ['plans', 'Plans ticked off'],
        ],
      },
      { k: 'n', l: 'How many', type: 'number', v: 4, a: 'min="1" max="50" step="1" required' },
    ],
    (v) => {
      const n = Math.round(+v.n),
        days = v.w[0] == 'h' || v.w == 'sleep';
      if (!(n > 0)) return 'Choose a number from 1.';
      if (days && n > 7) return 'A week has 7 days.';
      const x = v.w[0] == 'h' ? { k: 'habit', h: +v.w.slice(1), n } : { k: v.w, n };
      if (!sameFocus(S.focus[wk + 1], x)) setFocus(x);
    },
  );
};
$('#rvn').onclick = () => {
  wk = wkOf(TODAY) + 1;
  drawWeek();
  scrollTo({ top: 0, behavior: 'smooth' });
};
