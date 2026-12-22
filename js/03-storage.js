/* ---------- saved data ---------- */
const KEY = 'my-dashboard-v1',
  KIND = { shift: 'Work', uni: 'Uni', gym: 'Gym', video: 'Videos', life: 'Life' };
const fresh = () => ({
  v: 1,
  name: '',
  city: null,
  show: { videos: 1, roads: 0 },
  id: 1,
  habits: [
    ['Drink water', '', '#5aa9e0', 'water'],
    ['Gym', '', '#e2785a', 'gym'],
    ['Study', '2 hours', '#7f9cf0'],
    ['Sleep well', '7 hours or more', '#a98cf0', 'sleep'],
    ['Make a video', '1 step forward', '#e0a63f'],
    ['Read', '10 pages', '#5cc49a'],
    ['Protein goal', '4 meals', '#e58aa8'],
    ['Phone away', 'by 10:30pm', '#8fc25a'],
  ].map((h) => ({ n: h[0], sub: h[1], c: h[2], a: h[3] || '' })),
  log: {},
  events: [],
  todos: [],
  due: [],
  goals: [
    ['Finish my degree', ['First Year', 'Second Year', 'Graduate']],
    ['Get fit', ['Join a gym', 'Train 3 days a week', 'Run 5 km']],
    ['Save money', ['Set a budget', 'Emergency fund', 'Book a trip']],
  ].map((g) => ({ t: g[0], s: g[1].map((t) => ({ t, d: false })) })),
  gym: {
    Upper: [
      ['Bench press', 4],
      ['Seated row', 4],
      ['Shoulder press', 3],
      ['Lat pulldown', 3],
    ],
    Lower: [
      ['Squat', 4],
      ['Romanian deadlift', 4],
      ['Leg press', 3],
      ['Calf raise', 3],
    ],
  },
  vids: [],
  ch: ['Channel 1', 'Channel 2'],
  posts: {},
  grades: [],
  roads: { pr: Array(8).fill(0), phd: Array(8).fill(0) },
  pts: Array(11).fill(0),
  unis: [],
  prop: '',
  review: {},
  pay: {},
  targets: { shift: 20, uni: 12, gym: 5, video: 8, life: 4 },
  water: {
    goal: 2000,
    cups: [
      ['Glass', 250],
      ['Mug', 350],
      ['Bottle', 600],
      ['Big bottle', 1000],
    ],
  },
  gl: 1,
  pass: 50,
  jobs: [{ id: 1, n: 'My job', a: 0, b: '', sun: '', from: 24, brk: 0, next: '', every: 14 }],
});
const DEG = /master|bachelor|degree|diploma|universit|\buni\b/i;
function linkUnit(S, st) {
  st.u = S.id++;
  const g = S.grades.find((g) => !g.u && String(g.n).trim().toLowerCase() == st.t.toLowerCase());
  if (g) g.u = st.u;
  else S.grades.push({ n: st.t, m: '', w: st.d ? 100 : 0, t: 85, u: st.u, ...(st.d ? { p: 1 } : {}) });
}
function load(o) {
  const n = { ...fresh(), ...o };
  if (!('city' in o)) n.city = { n: 'Canberra', lat: -35.28, lon: 149.13 };
  if (!('show' in o)) n.show = { videos: 1, roads: 1 };
  const flat = (l) =>
    (l || []).flatMap((x) => {
      const k = flat(x.s);
      return [{ t: x.t, d: k.length ? k.every((q) => q.d) : !!x.d, ...(x.u ? { u: x.u } : {}) }, ...k];
    });
  n.goals = n.goals
    .filter((g) => g && g.t)
    .map((g) => ({
      t: g.t,
      s: (g.s || []).map((x) => {
        const k = flat(x.s);
        return { t: x.t, d: !!x.d, ...(k.length ? { s: k } : {}) };
      }),
      ...(g.col != null ? { col: g.col } : {}),
      ...(g.c ? { c: 1 } : {}),
      ...(g.d && !(g.s || []).length ? { d: true } : {}),
    }));
  if (!Array.isArray(o.jobs) || !o.jobs.length) n.jobs = [{ ...fresh().jobs[0], ...o.pay }];
  for (const l of Object.values(n.log))
    if (l.w != null) {
      if (l.w > 0) {
        l.wl = [...(l.wl || []), ...Array(Math.min(40, Math.round(l.w))).fill(250)];
        l.wg = l.wg || 2000;
      }
      delete l.w;
    }
  if (!o.gl) {
    n.gl = 1;
    for (const g of n.goals)
      if (DEG.test(g.t)) for (const q of g.s) for (const st of q.s || []) if (!st.u) linkUnit(n, st);
  }
  if (!(n.pass > 0)) n.pass = 50;
  if (!n.water || !Array.isArray(n.water.cups) || !(n.water.goal > 0)) n.water = fresh().water;
  return n;
}
const valid = (o) =>
  o &&
  o.v === 1 &&
  Array.isArray(o.habits) &&
  o.habits.length === 8 &&
  ['events', 'todos', 'due', 'goals', 'vids', 'grades', 'unis', 'pts'].every((k) => Array.isArray(o[k])) &&
  ['log', 'gym', 'posts', 'roads', 'review', 'pay', 'targets'].every((k) => o[k] && typeof o[k] == 'object');
let S = fresh(),
  canSave = true;
const warn = (t) => {
  $('#warn').hidden = !t;
  $('#warn').textContent = t || '';
};
let raw = null;
try {
  raw = localStorage.getItem(KEY);
} catch {
  canSave = false;
  warn('This browser is not saving your data. Open the file in Chrome or Edge, not in a private window.');
}
if (raw) {
  let o = null;
  try {
    o = JSON.parse(raw);
  } catch {}
  if (valid(o)) S = load(o);
  else {
    try {
      localStorage.setItem(KEY + '-old', raw);
    } catch {}
    warn(
      'Your saved data could not be read, so a copy was kept and a fresh start was loaded. If you have a backup, restore it from Settings.',
    );
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    if (!canSave) {
      canSave = true;
      warn('');
    }
  } catch {
    canSave = false;
    warn('Your last change could not be saved. Save a backup from Settings now.');
  }
}
addEventListener('storage', (e) => {
  if (e.key == KEY) location.reload();
});
const nid = () => S.id++,
  L = (d = TODAY) => S.log[d] || {},
  W = (d = TODAY) => S.log[d] || (S.log[d] = {});
