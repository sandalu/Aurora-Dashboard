/* ---------- habits ---------- */
let hd = 0;
const plan = (d) => (S.gym[L(d).gp] ? L(d).gp : Object.keys(S.gym)[0]),
  sets = (d) =>
    S.gym[plan(d)].flatMap((g, i) => [...Array(g[1])].map((_, j) => !!(L(d).gs || {})[i + '_' + j]));
const ml = (d = TODAY) => (L(d).wl || []).reduce((a, b) => a + b, 0) + (L(d).wf || 0),
  mlt = (x) => x.toLocaleString('en-AU');
function done(h, d = TODAY) {
  const l = L(d);
  return h.a == 'water'
    ? ml(d) >= (l.wg || S.water.goal)
    : h.a == 'sleep'
      ? (l.s || 0) >= 7
      : h.a == 'breathe'
        ? (l.br || 0) > 0
        : !!(l.h && l.h[h.id]);
}
/* the habits someone had on a day: a new habit does not count against older days */
const had = (d) => [...S.habits, ...S.oldh].filter((h) => (h.from ?? d) <= d && d < (h.end ?? d + 1)),
  count = (d) => had(d).reduce((n, h) => n + done(h, d), 0),
  total = (d) => had(d).length;
const streak = (h) => {
  let d = done(h) ? TODAY : TODAY - 1,
    n = 0;
  for (; ; d--) {
    if (done(h, d)) n++;
    else if (!sick(d)) break;
  }
  return n;
};
function toggle(i, d) {
  const l = W(d),
    h = S.habits[i],
    a = h.a,
    on = done(h, d);
  if (h.from > d) h.from = d;
  if (a == 'water') {
    if (!on) {
      l.wg = S.water.goal;
      l.wf = (l.wf || 0) + S.water.goal - ml(d);
    } else if (l.wf) delete l.wf;
    else $('#water').scrollIntoView({ block: 'center', behavior: 'smooth' });
  } else if (a == 'sleep') {
    if (on) delete l.s;
    else l.s = 7;
  } else if (a == 'breathe') {
    if (on) delete l.br;
    else l.br = 1;
  } else {
    l.h = l.h || {};
    l.h[h.id] = !on;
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
  '<path d="M12 20S3.5 14.5 3.5 8.7A4.5 4.5 0 0 1 12 6.5a4.5 4.5 0 0 1 8.5 2.2C20.5 14.5 12 20 12 20z"/>',
  '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4 -1.4"/>',
  '<path d="M4 20l1 -4L16 5l3 3L8 19zM13.5 7.5l3 3"/>',
  '<path d="M9 18V5l11 -2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  '<path d="M8 7l-5 5 5 5M16 7l5 5 -5 5M13.5 5l-3 14"/>',
  '<path d="M4 20C4 10 10 4 20 4c0 10 -6 16 -14 14M4 20l8 -8"/>',
  '<path d="M4 11l8 -7 8 7v9H4zM10 20v-6h4v6"/>',
  '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v10M14.5 9c-3 -2 -5.5 0 -4 1.7s4.5 1 4 3 -3 2 -5 .8"/>',
];
function drawHabits() {
  const d = TODAY - hd;
  $$('#hday button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.d == hd));
  put(
    '#habits',
    S.habits
      .map((h, i) => {
        const n = streak(h),
          l = L(d);
        return `<button class="habit" role="checkbox" aria-checked="${done(h, d)}" data-k="h${i}" style="--h:${esc(h.c)}"><span><b>${esc(h.n)}</b><span class="sm">${h.a == 'water' ? mlt(ml(d)) + ' of ' + mlt(l.wg || S.water.goal) + ' ml' : h.a == 'sleep' && l.s ? l.s + ' hours' : esc(h.sub)}</span></span><span class="sm">${n ? n + ' day streak' : 'Start today'}</span><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[h.i] || ICON[4]}</svg></button>`;
      })
      .join(''),
  );
  kick();
  const top = S.habits
    .map((h) => [h.n, streak(h)])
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
/* habits that a card on Today fills in by itself */
const LINKED = {
  water: ['Drink water', '', '#5aa9e0', 0, 'Follows the Water card'],
  gym: ['Gym', '', '#e2785a', 1, 'Follows the Gym card'],
  sleep: ['Sleep well', '7 hours or more', '#a98cf0', 3, 'Follows the Sleep card'],
  breathe: ['Breathe', '1 minute', '#7fd8c4', 9, 'Follows the Breathe card'],
};
$('#hedit').onclick = () => {
  let rows = S.habits.map((h) => ({ ...h })),
    open = -1;
  const svg = (i) =>
    `<svg viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[i] || ICON[4]}</svg>`;
  ask(
    'Edit habits',
    [
      {
        html: '<p class="soft sm" style="margin-bottom:12px">Keep up to 12. Tap an icon to change it. Each habit is one light in your sky.</p><div id="hr"></div><div class="chips" id="hrn" style="margin:4px 0 16px"></div>',
      },
    ],
    () => {
      if (!rows.length) return 'Keep at least one habit.';
      if (rows.some((h) => !h.n.trim())) return 'Every habit needs a name.';
      for (const h of S.habits) if (!rows.some((r) => r.id === h.id)) S.oldh.push({ ...h, end: TODAY });
      S.habits = rows.map((h) => ({
        ...h,
        n: h.n.trim(),
        sub: (h.sub || '').trim(),
        ...(h.id == null ? { id: S.hid++, from: TODAY } : {}),
      }));
      all();
    },
  );
  const draw = () => {
    $('#hr').innerHTML = rows
      .map(
        (h, i) =>
          `<div class="hbr" data-i="${i}"><button type="button" class="hbi" data-ic aria-expanded="${i == open}" aria-label="Icon of habit ${i + 1}" style="color:${esc(h.c)}">${svg(h.i)}</button><input type="color" data-f="c" value="${esc(h.c)}" aria-label="Colour of habit ${i + 1}"><input type="text" data-f="n" value="${esc(h.n)}" maxlength="24" placeholder="Name" aria-label="Name of habit ${i + 1}"><button type="button" class="x" data-rm aria-label="Remove habit ${i + 1}">&times;</button><input type="text" class="hbn" data-f="sub" value="${esc(h.a == 'water' || h.a == 'gym' ? LINKED[h.a][4] : h.sub)}" ${h.a == 'water' || h.a == 'gym' ? 'disabled' : ''} maxlength="30" placeholder="Note" aria-label="Note for habit ${i + 1}">${i == open ? `<div class="hbp">${ICON.map((_, j) => `<button type="button" data-j="${j}" aria-label="Icon ${j + 1}" aria-pressed="${j == h.i}">${svg(j)}</button>`).join('')}</div>` : ''}</div>`,
      )
      .join('');
    $('#hrn').innerHTML =
      rows.length >= 12
        ? ''
        : '<button type="button" data-add="">Add a habit</button>' +
          Object.keys(LINKED)
            .filter((a) => !rows.some((h) => h.a == a))
            .map((a) => `<button type="button" data-add="${a}">Add ${LINKED[a][0]}</button>`)
            .join('');
  };
  draw();
  $('#hr').oninput = (e) => {
    const h = rows[e.target.closest('.hbr').dataset.i];
    h[e.target.dataset.f] = e.target.value;
    if (e.target.dataset.f == 'c') e.target.previousElementSibling.style.color = h.c;
  };
  $('#hr').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const i = +b.closest('.hbr').dataset.i;
    if ('ic' in b.dataset) open = open == i ? -1 : i;
    else if ('rm' in b.dataset) {
      rows.splice(i, 1);
      open = -1;
    } else {
      rows[i].i = +b.dataset.j;
      open = -1;
    }
    draw();
    $(`#hr [data-i="${Math.min(i, rows.length - 1)}"] [data-ic]`)?.focus();
  };
  $('#hrn').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const a = b.dataset.add,
      l = LINKED[a],
      c = ['#5aa9e0', '#e2785a', '#7f9cf0', '#a98cf0', '#e0a63f', '#5cc49a', '#e58aa8', '#8fc25a'];
    rows.push(
      l
        ? { n: l[0], sub: l[1], c: l[2], i: l[3], a }
        : {
            n: '',
            sub: '',
            c: c.find((x) => !rows.some((h) => h.c == x)) || c[rows.length % 8],
            i: 4,
            a: '',
          },
    );
    draw();
    $('#hr .hbr:last-child [data-f=n]').focus();
  };
};
