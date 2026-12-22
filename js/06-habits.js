/* ---------- habits ---------- */
let hd = 0;
const plan = (d) => (S.gym[L(d).gp] ? L(d).gp : Object.keys(S.gym)[0]),
  sets = (d) =>
    S.gym[plan(d)].flatMap((g, i) => [...Array(g[1])].map((_, j) => !!(L(d).gs || {})[i + '_' + j]));
const ml = (d = TODAY) => (L(d).wl || []).reduce((a, b) => a + b, 0) + (L(d).wf || 0),
  mlt = (x) => x.toLocaleString('en-AU');
function done(i, d = TODAY) {
  const l = L(d),
    a = S.habits[i].a;
  return a == 'water' ? ml(d) >= (l.wg || S.water.goal) : a == 'sleep' ? (l.s || 0) >= 7 : !!(l.h && l.h[i]);
}
const count = (d) => S.habits.reduce((n, _, i) => n + done(i, d), 0);
const streak = (i) => {
  let d = done(i) ? TODAY : TODAY - 1,
    n = 0;
  for (; ; d--) {
    if (done(i, d)) n++;
    else if (!sick(d)) break;
  }
  return n;
};
function toggle(i, d) {
  const l = W(d),
    a = S.habits[i].a,
    on = done(i, d);
  if (a == 'water') {
    if (!on) {
      l.wg = S.water.goal;
      l.wf = (l.wf || 0) + S.water.goal - ml(d);
    } else if (l.wf) delete l.wf;
    else $('#water').scrollIntoView({ block: 'center', behavior: 'smooth' });
  } else if (a == 'sleep') {
    if (on) delete l.s;
    else l.s = 7;
  } else {
    l.h = l.h || {};
    l.h[i] = !on;
  }
  all();
}
const ICON = [
  '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
  '<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>',
  '<path d="M2 9l10-5 10 5-10 5zM6 11.5v5c3 3 9 3 12 0v-5"/>',
  '<path d="M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10z"/>',
  '<path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z"/>',
  '<path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v13"/>',
  '<path d="M7 4v6a3 3 0 0 0 6 0V4M10 4v16M18 4c-2 2-2 6 0 8v8"/>',
  '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M4 4l16 16"/>',
];
function drawHabits() {
  const d = TODAY - hd;
  $$('#hday button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.d == hd));
  put(
    '#habits',
    S.habits
      .map((h, i) => {
        const n = streak(i),
          l = L(d);
        return `<button class="habit" role="checkbox" aria-checked="${done(i, d)}" data-k="h${i}" style="--h:${esc(h.c)}"><span><b>${esc(h.n)}</b><span class="sm">${h.a == 'water' ? mlt(ml(d)) + ' of ' + mlt(l.wg || S.water.goal) + ' ml' : h.a == 'sleep' && l.s ? l.s + ' hours' : esc(h.sub)}</span></span><span class="sm">${n ? n + ' day streak' : 'Start today'}</span><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[i]}</svg></button>`;
      })
      .join(''),
  );
  kick();
  const top = S.habits
    .map((h, i) => [h.n, streak(i)])
    .filter((x) => x[1])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  $('#streaks').innerHTML = top.length
    ? top
        .map(([n, s]) => {
          const g = [3, 7, 14, 21, 30, 60, 100, 200, 365].find((x) => x > s) || s + 100;
          return `<div class="streak"><b class="num">${s}</b><div>${s > 1 ? 'days' : 'day'} of ${esc(n)}<div class="bar" style="margin-top:6px"><i style="width:${(s / g) * 100}%"></i></div><span class="soft sm">${g - s} more to reach ${g}</span></div></div>`;
        })
        .join('')
    : '<p class="empty">Finish a habit today and your first streak starts here.</p>';
}
$('#habits').onclick = (e) => {
  const b = e.target.closest('button');
  b && toggle(+b.dataset.k.slice(1), TODAY - hd);
};
$('#hday').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    hd = +b.dataset.d;
    drawHabits();
  }
};
$('#hedit').onclick = () =>
  ask(
    'Edit habits',
    S.habits.map((h, i) => ({
      pair: [
        { k: 'n' + i, l: 'Habit ' + (i + 1), v: h.n, a: 'required maxlength="24"' },
        h.a == 'water'
          ? { html: '<label>Note<input disabled value="Follows the water card"></label>' }
          : { k: 's' + i, l: 'Note', v: h.sub, a: 'maxlength="30"' },
      ],
    })),
    (v) => {
      S.habits.forEach((h, i) => {
        h.n = v['n' + i] || h.n;
        if (v['s' + i] != null) h.sub = v['s' + i];
      });
      all();
    },
  );
