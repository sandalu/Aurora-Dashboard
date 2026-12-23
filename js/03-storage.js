/* ---------- saved data ---------- */
const KEY = 'my-dashboard-v1',
  KIND = {}; // event types by id, filled from S.types by syncTypes()
const TYPES = [
  { id: 'shift', n: 'Work', c: '#c98a2b', h: 20 },
  { id: 'uni', n: 'Uni', c: '#4a8fe0', h: 12 },
  { id: 'gym', n: 'Gym', c: '#d9694a', h: 5 },
  { id: 'life', n: 'Life', c: '#1fa27c', h: 4 },
];
const fresh = () => ({
  v: 1,
  name: '',
  city: null,
  show: { roads: 1 },
  id: 1,
  habits: [
    ['Drink water', '', '#5aa9e0', 'water'],
    ['Gym', '', '#e2785a', 'gym'],
    ['Study', '2 hours', '#7f9cf0'],
    ['Sleep well', '7 hours or more', '#a98cf0', 'sleep'],
    ['Plan tomorrow', '5 minutes', '#e0a63f'],
    ['Read', '10 pages', '#5cc49a'],
    ['Protein goal', '4 meals', '#e58aa8'],
    ['Phone away', 'by 10:30pm', '#8fc25a'],
  ].map((h, i) => ({ id: i, i, n: h[0], sub: h[1], c: h[2], a: h[3] || '' })),
  hid: 8, // id for the next habit. Ids are never used twice, because the log is kept by id
  oldh: [], // removed habits, so past days keep their colour in the year picture
  back: 'land', // what shows behind the cards: land, sky or board
  theme: 'auto',
  novid: 1,
  g: null, // Google Calendar: which calendars to show and what to send
  gmap: {}, // Aurora events that are in Google, and how they looked when sent
  hide: [], // cards the person does not want on Today
  log: {},
  events: [],
  todos: [],
  due: [],
  goals: [],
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
  grades: [],
  roads: [],
  pts: [], // answers for the points check before the new test was added
  pt: {}, // answers for the points check
  unis: [],
  prop: '',
  review: {}, // notes typed before the review was written for you
  focus: {}, // the focus of each week, by week number
  pay: {},
  types: TYPES.map((t) => ({ ...t })),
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
  cats: [
    ['food', 'Food', '#338ced'],
    ['home', 'Home and bills', '#e76624'],
    ['move', 'Transport', '#00a888'],
    ['fun', 'Fun', '#d28e05'],
    ['health', 'Health', '#e24d8b'],
    ['study', 'Study', '#0aac23'],
    ['other', 'Other', '#9887ef'],
  ].map((c) => ({ id: c[0], n: c[1], c: c[2], b: '' })),
  spend: [], // expenses
  income: [], // money that is not pay from shifts
  bills: [],
  medals: {}, // the day each medal was earned
  since: [], // things to stop: the day of the last time, and the best count
  paid: {}, // what arrived for a pay day, by job and day
  jobs: [{ id: 1, n: 'My job', a: 0, b: '', sun: '', from: 24, brk: 0, next: '', every: 14 }],
});
const DEG = /master|bachelor|degree|diploma|universit|\buni\b/i;
function linkUnit(S, st) {
  st.u = S.id++;
  const g = S.grades.find((g) => !g.u && String(g.n).trim().toLowerCase() == st.t.toLowerCase());
  if (g) g.u = st.u;
  else S.grades.push({ n: st.t, m: '', w: st.d ? 100 : 0, t: 85, u: st.u, ...(st.d ? { p: 1 } : {}) });
}
/* data saved before types could be edited had five fixed ones, with the hours kept in targets */
function loadTypes(o) {
  const old = o.targets || {},
    list = Array.isArray(o.types)
      ? o.types
      : TYPES.map((t) => ({
          ...t,
          h: old[t.id] ?? t.h,
        }));
  const ok = list
    .filter((t) => t && /^[a-z0-9]+$/.test(t.id) && t.n && t.id != 'video')
    .map((t) => ({
      id: t.id,
      n: String(t.n).slice(0, 20),
      c: /^#[0-9a-f]{6}$/i.test(t.c) ? t.c : '#8791ad',
      h: Math.max(0, +t.h || 0),
    }));
  for (const t of [TYPES[0], TYPES[3]]) if (!ok.some((x) => x.id == t.id)) ok.push({ ...t });
  return ok;
}
/* data saved before roads could be edited had two fixed ones, saved as lists of done stops */
function loadRoads(old, shown) {
  if (Array.isArray(old))
    return old
      .filter((r) => r && r.t && Array.isArray(r.s))
      .map((r) => ({
        t: String(r.t),
        c: Math.abs(+r.c) || 0,
        x: ROADS[r.x] ? r.x : '',
        s: r.s
          .filter((s) => s && s.t)
          .map((s) => ({ t: String(s.t), n: OLDNOTE[s.n] || String(s.n || ''), d: !!s.d })),
      }));
  return ['pr', 'phd']
    .filter((k) => shown || (old && old[k] && old[k].some(Boolean)))
    .map((k) => {
      const r = ROADS[k];
      return {
        t: r.t,
        c: r.c,
        x: r.x,
        s: r.s.map(([t, n], i) => ({ t, n, d: !!(old && old[k] && old[k][i]) })),
      };
    });
}
/* notes on the PR road that the new points test made out of date. A note you changed yourself stays */
const OLDNOTE = {
  'A higher English score is the quickest way to add points, up to 20.':
    'A higher English score adds up to 20 points today, and up to 40 from 1 July 2027.',
  '65 points is the minimum. Real invitations often need more.':
    '65 points is the minimum today. A new points table starts on 1 July 2027.',
};
/* the first points check kept the place of each answer in a list. Its age groups do not fit the new test,
   so age is asked again */
function oldPoints(l) {
  if (!Array.isArray(l) || !l.some(Boolean)) return {};
  const at = (i, v) => v[+l[i] || 0] || '',
    p = {
      eng: at(1, ['', 'c', 'p', 's']),
      edu: at(2, ['b', 'phd', 'd']),
      au: at(3, ['', '1', '3', '5', '8']),
      os: at(4, ['', '3', '5', '8']),
      study: at(5, ['y', '']),
      reg: at(6, ['', 'y', '']),
      stem: at(7, ['', 'y']),
      py: at(8, ['', 'y']),
      lang: at(9, ['', 'y']),
      par: at(10, ['', 'no', 'y', 'y', 'x']),
      pe: at(10, ['', '', 'c', 'c']),
      ps: at(10, ['', '', 'y']),
    };
  return Object.fromEntries(Object.entries(p).filter((x) => x[1]));
}
function syncTypes() {
  for (const k in KIND) delete KIND[k];
  for (const t of S.types) {
    KIND[t.id] = t.n;
    document.documentElement.style.setProperty('--' + t.id, t.c);
  }
}
const hoursFor = (k) => S.types.find((t) => t.id == k).h;
function load(o) {
  const n = { ...fresh(), ...o };
  if (!('city' in o)) n.city = { n: 'Canberra', lat: -35.28, lon: 149.13 };
  const shown = 'show' in o ? +!!(o.show && o.show.roads) : 1;
  n.show = { roads: Array.isArray(o.roads) ? shown : 1 };
  n.roads = loadRoads(o.roads, shown);
  n.types = loadTypes(o);
  n.habits = o.habits.map((h, i) => ({ ...h, id: h.id ?? i, i: h.i ?? i % 8 }));
  n.oldh = Array.isArray(o.oldh) ? o.oldh : [];
  /* videos were part of the first version. Their habit moves to the removed ones, so past days keep their colour */
  if (!o.novid) {
    const v = n.habits.filter((h) => h.n == 'Make a video');
    if (v.length < n.habits.length) {
      n.habits = n.habits.filter((h) => !v.includes(h));
      n.oldh = [...n.oldh, ...v.map((h) => ({ ...h, end: TODAY }))];
    }
  }
  n.novid = 1;
  if (!o.theme) n.theme = 'aurora';
  n.since = (Array.isArray(o.since) ? o.since : [])
    .filter((x) => x && x.t && Number.isFinite(x.from))
    .map((x) => ({
      id: +x.id || n.id++,
      t: String(x.t),
      from: x.from,
      best: +x.best || 0,
      slips: +x.slips || 0,
    }));
  n.pt = {};
  const pt = o.pt && typeof o.pt == 'object' ? o.pt : oldPoints(o.pts);
  for (const k in pt) if (typeof pt[k] == 'string') n.pt[k] = pt[k];
  n.focus = {};
  for (const w in o.focus || {}) {
    const x = o.focus[w];
    if (x && ['habit', 'sleep', 'tow', 'plans'].includes(x.k) && x.n > 0)
      n.focus[+w] = { k: x.k, n: +x.n, ...(x.k == 'habit' ? { h: +x.h } : {}) };
  }
  n.medals = {};
  for (const k in o.medals || {}) if (Number.isFinite(o.medals[k])) n.medals[k] = o.medals[k];
  n.hide = Array.isArray(o.hide) ? o.hide : [];
  n.hid = Math.max(+o.hid || 8, ...[...n.habits, ...n.oldh].map((h) => h.id + 1));
  n.events = n.events.map((e) => (n.types.some((t) => t.id == e.kind) ? e : { ...e, kind: 'life' }));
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
        return {
          t: x.t,
          d: !!x.d,
          ...(k.length ? { s: k } : {}),
          ...(x.l && x.l.n > 0 ? { l: x.l } : {}),
        };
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
  o.habits.length > 0 &&
  o.habits.every((h) => h && h.n) &&
  ['events', 'todos', 'due', 'goals', 'grades', 'unis', 'pts'].every((k) => Array.isArray(o[k])) &&
  ['log', 'gym', 'roads', 'review', 'pay'].every((k) => o[k] && typeof o[k] == 'object');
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
  checkMedals();
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    if (!canSave) {
      canSave = true;
      warn('');
    }
    gLater();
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
