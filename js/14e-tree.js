/* ---------- a tree for your year: one leaf for each day with a finished habit, one blossom for each full sky ---------- */
let tday = null, // the day the slider is on, when you have moved it
  tshow = 0, // leaves on screen, so it can grow smoothly
  traf = 0,
  tplay = 0,
  tdata = null;
/* the shape is always the same: branches first, then 365 places for leaves */
const TREE = (() => {
  const r = rand(4391),
    seg = [],
    tips = [];
  (function grow(x, y, a, len, dep, par) {
    const X = x + Math.cos(a) * len,
      Y = y + Math.sin(a) * len,
      me = seg.push({ x, y, X, Y, dep, par, n: 0, b: (r() - 0.5) * len * 0.22 }) - 1;
    if (dep >= 3) tips.push(me);
    if (dep == 6) return;
    const kids = dep < 1 ? 3 : 2;
    for (let i = 0; i < kids; i++) {
      const side = i - (kids - 1) / 2,
        b = a + side * (dep ? 0.78 : 0.62) + (r() - 0.5) * 0.34;
      /* branches bend a little back up */
      grow(X, Y, b + (-Math.PI / 2 - b) * 0.1, len * (0.74 + r() * 0.12), dep + 1, me);
    }
  })(0, 0, -Math.PI / 2, 74, 0, -1);
  const spots = [...Array(366)].map((_, i) => {
    const s = tips[Math.floor(((i * 0.61803) % 1) * tips.length)],
      f = 0.35 + r() * 0.7,
      q = seg[s];
    return {
      s,
      x: q.x + (q.X - q.x) * f + (r() - 0.5) * 17,
      y: q.y + (q.Y - q.y) * f + (r() - 0.5) * 17,
      z: 0.8 + r() * 0.45,
      a: r() * 7,
      c: Math.floor(r() * 4),
    };
  });
  return { seg, spots };
})();
/* the tree starts on the first day with a finished habit. After 365 days a new one starts */
function treeYear() {
  const lit = Object.keys(S.log)
      .map(Number)
      .filter((d) => d <= TODAY && count(d) > 0),
    first = lit.length ? Math.min(...lit) : TODAY,
    k = Math.floor((TODAY - first) / 365),
    a = first + k * 365,
    now = TODAY - a + 1,
    days = [],
    hs = [...S.habits, ...S.oldh].map((h) => ({ h, n: 0, at: [] }));
  for (let d = a; d <= TODAY; d++) {
    const l = S.log[d],
      c = l ? count(d) : 0;
    days.push({ c, full: c > 0 && c == total(d) });
    for (const q of hs) q.at.push((q.n += +(!!l && had(d).includes(q.h) && done(q.h, d))));
  }
  /* what comes next is a guess from the last 28 days. Today counts once something is done */
  const w = (days.at(-1).c ? days : days.slice(0, -1)).slice(-28),
    m = w.length || 1,
    any = w.some((d) => d.c),
    pace = any
      ? {
          lit: w.filter((d) => d.c).length / m,
          full: w.filter((d) => d.full).length / m,
          hab: w.reduce((s, d) => s + d.c, 0) / m,
        }
      : { lit: 1, full: 0.1, hab: 1 };
  hs.sort((p, q) => q.n - p.n);
  return { k, a, now, days, pace, any, m, top: hs.filter((q) => q.n && any).slice(0, 2) };
}
/* everything the tree shows on day n */
function treeAt(T, n) {
  const known = T.days.slice(0, n),
    more = Math.max(0, n - T.now),
    leaves = known.filter((d) => d.c).map((d) => ({ f: d.full })),
    real = leaves.length,
    bloom = leaves.filter((l) => l.f).length,
    addL = Math.round(more * T.pace.lit),
    addF = Math.min(addL, Math.round(more * T.pace.full));
  for (let i = 0; i < addL; i++)
    leaves.push({ f: Math.floor(((i + 1) * addF) / addL) > Math.floor((i * addF) / addL), g: 1 });
  return {
    leaves,
    real,
    more,
    bloom: bloom + addF,
    hab: known.reduce((s, d) => s + d.c, 0) + Math.round(more * T.pace.hab),
    tops: T.top.map((q) => {
      const w = Math.max(1, Math.min(T.m, T.now)),
        rate = (q.at.at(-1) - (q.at.at(-1 - w) || 0)) / w;
      return [q.h.n, (q.at[Math.min(n, T.now) - 1] || 0) + Math.round(more * rate)];
    }),
  };
}
const TSAY = [
  [330, 'Look how big it is.'],
  [240, 'People can sit in its shade.'],
  [150, 'It stands up by itself now.'],
  [90, 'The roots are holding.'],
  [45, 'It has real branches.'],
  [14, 'The first branches.'],
  [2, 'A small start, and it is yours.'],
  [0, 'The first leaf.'],
];
function drawTree() {
  const T = (tdata = treeYear()),
    n = Math.min(365, tday ?? T.now),
    q = treeAt(T, n),
    all = q.leaves.length;
  T.q = q;
  $('#tday').textContent = 'Day ' + n;
  $('#tname').textContent = T.k ? `Your tree, year ${T.k + 1}` : 'Your tree';
  $('#tsay').textContent = all ? TSAY.find((t) => all > t[0])[1] : 'Finish a habit and the first leaf opens.';
  $('#twhen').textContent =
    n == T.now
      ? `Today. Each leaf is a day with a finished habit.`
      : n < T.now
        ? `${long(T.a + n - 1)}.`
        : `${long(T.a + n - 1)} ${date(T.a + n - 1).getFullYear()}, ${T.any ? 'if you keep going like now' : 'if you finish one habit a day'}. The pale leaves are still to come.`;
  $('#tnums').innerHTML = [
    [q.hab, q.hab == 1 ? 'habit done' : 'habits done'],
    ...q.tops.map(([t, v]) => [v, `${v == 1 ? 'day' : 'days'} of ${t}`]),
    [q.bloom, q.bloom == 1 ? 'full sky' : 'full skies'],
  ]
    .map(([v, t]) => `<div><b>${v.toLocaleString('en-AU')}</b><span class="soft sm">${esc(t)}</span></div>`)
    .join('');
  const s = $('#tslide');
  s.value = n;
  s.style.setProperty('--at', (n - 1) / 364);
  s.style.setProperty('--now', (Math.min(365, T.now) - 1) / 364);
  s.setAttribute('aria-valuetext', `Day ${n}, ${all} leaves`);
  $('#tmarks').innerHTML = [
    [7, 'First week'],
    [30, 'First month'],
    [100, '100 days'],
    [200, '200 days'],
  ]
    .map(
      ([v, t]) =>
        `<span class="${q.real >= v ? 'on' : all >= v ? 'soon' : ''}">${t}${q.real >= v ? '<span class="vh">, reached</span>' : ''}</span>`,
    )
    .join('');
  $('#ttoday').hidden = n == T.now;
  runTree();
}
/* only moves while the Year screen is open */
function runTree() {
  cancelAnimationFrame(traf);
  if ($('#year').hidden || !tdata) return;
  if (!moves()) {
    tshow = tdata.q.leaves.length;
    paintTree(0);
    return;
  }
  let was = performance.now();
  const step = (now) => {
    if ($('#year').hidden) return;
    const dt = Math.min(0.05, (now - was) / 1000),
      to = tdata.q.leaves.length;
    was = now;
    tshow += (to - tshow) * Math.min(1, dt * 7);
    if (Math.abs(to - tshow) < 0.05) tshow = to;
    paintTree(now / 1000);
    traf = requestAnimationFrame(step);
  };
  traf = requestAnimationFrame(step);
}
function paintTree(t) {
  const c = $('#tree'),
    W = c.clientWidth,
    H = c.clientHeight,
    d = Math.min(2, devicePixelRatio || 1);
  if (!W) return;
  if (c.width != Math.round(W * d) || c.height != Math.round(H * d)) {
    c.width = W * d;
    c.height = H * d;
  }
  const x = c.getContext('2d'),
    light = document.body.dataset.tone == 'light',
    { seg, spots } = TREE,
    n = tshow,
    g = Math.sqrt(Math.min(1, n / 330)),
    K = Math.min(H / 385, W / 390) * (0.36 + 0.64 * g),
    leaves = tdata.q.leaves,
    sway = (y) => Math.sin(t * 0.9 + y * 0.012) * 0.00009 * y * y;
  x.setTransform(d, 0, 0, d, 0, 0);
  x.clearRect(0, 0, W, H);
  /* the hill */
  const hy = H - 34,
    hg = x.createLinearGradient(0, hy - 24, 0, H);
  hg.addColorStop(0, light ? '#8fce9a' : '#3f8f76');
  hg.addColorStop(1, light ? '#6fb58c' : '#1d4f55');
  x.fillStyle = light ? '#1b3a4a1c' : '#0000003d';
  x.beginPath();
  x.ellipse(W / 2, hy + 14, Math.min(W * 0.47, 250), 19, 0, 0, 7);
  x.fill();
  x.fillStyle = hg;
  x.beginPath();
  x.moveTo(W / 2 - Math.min(W * 0.44, 230), hy + 12);
  x.quadraticCurveTo(W / 2, hy - 30, W / 2 + Math.min(W * 0.44, 230), hy + 12);
  x.quadraticCurveTo(W / 2, hy + 30, W / 2 - Math.min(W * 0.44, 230), hy + 12);
  x.fill();
  x.save();
  x.translate(W / 2, hy - 7);
  x.scale(K, K);
  /* how many leaves each branch holds decides how thick it is */
  for (const s of seg) s.n = 0;
  for (let i = 0; i < Math.ceil(n) && i < 366; i++) {
    const w = Math.min(1, n - i);
    for (let k = spots[i].s; k >= 0; k = seg[k].par) seg[k].n += w;
  }
  x.lineCap = 'round';
  x.strokeStyle = light ? '#8a6a4c' : '#b08d6e';
  for (const s of seg) {
    if (!s.n && s.dep) continue;
    x.lineWidth = s.dep || n ? 1.5 + 1.05 * Math.sqrt(s.n) : 2;
    if (!n) x.lineWidth = 5;
    x.beginPath();
    x.moveTo(s.x + sway(s.y), s.y);
    x.quadraticCurveTo((s.x + s.X) / 2 + s.b + sway(s.y), (s.y + s.Y) / 2, s.X + sway(s.Y), s.Y);
    x.stroke();
  }
  const G = light
      ? ['#5fb573', '#7cc77f', '#4aa58a', '#9ad17f']
      : ['#6fd9a2', '#92e6b0', '#56c3a4', '#b5ec9c'],
    P = ['#ffb3d1', '#ffd0e2', '#f79cc4', '#ffe1ec'],
    base = 19 - 6.5 * g;
  for (let i = 0; i < Math.ceil(n) && i < 366; i++) {
    const p = spots[i],
      l = leaves[i] || { g: 1 },
      z = base * p.z * Math.min(1, n - i) * (l.f ? 1.12 : 1);
    x.globalAlpha = l.g ? 0.6 : 0.96;
    x.fillStyle = (l.f ? P : G)[p.c];
    x.save();
    x.translate(p.x + sway(p.y), p.y);
    x.rotate(p.a + 0.16 * Math.sin(t * 1.4 + i));
    x.beginPath();
    if (l.f) {
      for (let k = 0; k < 5; k++) {
        const a = k * 1.2566;
        x.moveTo(0, 0);
        x.arc(Math.cos(a) * z * 0.52, Math.sin(a) * z * 0.52, z * 0.46, 0, 7);
      }
      x.fill();
      x.fillStyle = '#ffdf8e';
      x.beginPath();
      x.arc(0, 0, z * 0.26, 0, 7);
      x.fill();
    } else {
      x.moveTo(-z, 0);
      x.quadraticCurveTo(0, -z * 0.95, z, 0);
      x.quadraticCurveTo(0, z * 0.95, -z, 0);
      x.fill();
    }
    x.restore();
  }
  x.restore();
}
const stopTree = () => {
  clearInterval(tplay);
  tplay = 0;
  $('#tplay').textContent = 'Watch it grow';
};
$('#tslide').oninput = (e) => {
  stopTree();
  tday = +e.target.value;
  drawTree();
};
$('#ttoday').onclick = () => {
  stopTree();
  tday = null;
  drawTree();
};
$('#tplay').onclick = () => {
  if (tplay) return stopTree();
  if (!moves()) {
    tday = 365;
    return drawTree();
  }
  let n = 1;
  tshow = 0;
  $('#tplay').textContent = 'Stop';
  tplay = setInterval(() => {
    tday = n;
    drawTree();
    if ((n += 2) > 366 || $('#year').hidden) {
      tday = 365;
      stopTree();
      drawTree();
    }
  }, 45);
};
addEventListener('resize', runTree);
document.addEventListener('visibilitychange', runTree);
