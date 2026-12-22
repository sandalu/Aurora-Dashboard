/* ---------- colour themes: the accent colours, and the colours of the moving sky ---------- */
const LIGHT = {
  '--edge': '#1024361f',
  '--bad': '#a8261c',
  '--duel': '#7a4b00',
  '--menu': '#ffffff',
  '--r0': '#c5d6d6',
};
const THEMES = {
  aurora: {
    n: 'Aurora',
    base: [7, 11, 24],
    rib: [
      [60, 205, 170],
      [70, 130, 225],
      [150, 95, 225],
    ],
    v: {},
  },
  ocean: {
    n: 'Ocean',
    base: [5, 14, 32],
    rib: [
      [30, 140, 200],
      [40, 90, 220],
      [40, 180, 190],
    ],
    v: { '--gold': '#86dcff', '--teal': '#9db8ff', '--ongold': '#04222f', '--ground': '#050e20' },
  },
  sunset: {
    n: 'Sunset',
    base: [22, 9, 24],
    rib: [
      [225, 105, 70],
      [205, 60, 110],
      [120, 60, 190],
    ],
    v: {
      '--gold': '#ffc59e',
      '--teal': '#ffa6bb',
      '--ongold': '#3a1504',
      '--onteal': '#3d0717',
      '--ground': '#160918',
    },
  },
  forest: {
    n: 'Forest',
    base: [5, 17, 13],
    rib: [
      [60, 165, 85],
      [30, 120, 105],
      [130, 150, 50],
    ],
    v: {
      '--gold': '#c8ee95',
      '--teal': '#93e3bd',
      '--ongold': '#1a2b04',
      '--onteal': '#04261a',
      '--ground': '#05110d',
    },
  },
  frost: {
    n: 'Frost',
    light: 1,
    base: [112, 160, 184],
    rib: [
      [10, 90, 90],
      [-60, 0, 80],
      [60, 110, 90],
    ],
    v: {
      ...LIGHT,
      '--ink': '#0f2236',
      '--soft': '#33495f',
      '--glass': 'linear-gradient(155deg, #ffffffb8, #ffffff85 70%)',
      '--raise': '#ffffff8f',
      '--hover': '#ffffffd9',
      '--track': '#0f223624',
      '--well': '#ffffff80',
      '--gold': '#0c5f94',
      '--teal': '#0f6d97',
      '--ongold': '#ffffff',
      '--onteal': '#ffffff',
      '--ground': '#dbe9f0',
      '--node': '#f4fafc',
      '--node2': '#ffffff',
      '--mapt': '#33495f',
      '--slt': '#0f223624',
      '--sl': '#6a5fd0',
    },
  },
  mint: {
    n: 'Mint',
    light: 1,
    base: [206, 228, 219],
    rib: [
      [-70, -5, -30],
      [34, -4, -26],
      [-30, 0, 22],
    ],
    v: {
      ...LIGHT,
      '--ink': '#10241d',
      '--soft': '#476055',
      '--glass': 'linear-gradient(155deg, #fffffff2, #ffffffc9 80%)',
      '--raise': '#0d4f3c14',
      '--hover': '#0d4f3c26',
      '--track': '#0d4f3c1c',
      '--well': '#0d4f3c0d',
      '--gold': '#0d4f3c',
      '--teal': '#1c7c5e',
      '--ongold': '#ffffff',
      '--onteal': '#ffffff',
      '--ground': '#e4efe9',
      '--node': '#f6fbf8',
      '--node2': '#ffffff',
      '--mapt': '#476055',
      '--slt': '#0d4f3c1f',
      '--sl': '#6a5fd0',
    },
  },
};
let theme = THEMES.aurora;
/* 'By the clock' wears a different theme for each part of the day */
const CLOCK = { morning: 'mint', afternoon: 'frost', evening: 'sunset', night: 'aurora' };
function wear(id) {
  if (id == 'auto') id = CLOCK[partName(sceneNow())];
  theme = THEMES[id] || THEMES.aurora;
  const b = document.body;
  b.removeAttribute('style');
  for (const k in theme.v) b.style.setProperty(k, theme.v[k]);
  document.documentElement.style.background = theme.v['--ground'] || '#060a18';
  b.dataset.tone = theme.light ? 'light' : 'dark';
  b.dataset.theme = THEMES[id] ? id : 'aurora';
}
const themePicker = () =>
  `<p class="soft" style="font-size:14px;margin-bottom:8px">Colours. Tap to try, it changes right away.</p><div class="themes" id="themes"><button type="button" data-theme="auto" aria-pressed="${S.theme == 'auto'}"><i style="background:conic-gradient(#cfe6da 0 25%,#7fb3cc 0 50%,#d9705f 0 75%,#1d3b63 0)"></i>By the clock</button>${Object.entries(
    THEMES,
  )
    .map(([k, t]) => {
      const c = (i) =>
        `rgb(${t.base.map((x, j) => Math.max(0, Math.min(255, x + t.rib[i][j] * (t.light ? 0.9 : 0.75)))).join(',')})`;
      return `<button type="button" data-theme="${k}" aria-pressed="${k == S.theme}"><i style="background:radial-gradient(circle at 30% 25%, #ffffff90, transparent 32%), linear-gradient(140deg, ${c(0)}, ${c(1)} 55%, ${c(2)})"></i>${t.n}</button>`;
    })
    .join('')}</div>`;
document.addEventListener('click', (e) => {
  const b = e.target.closest('#themes [data-theme]');
  if (!b) return;
  S.theme = b.dataset.theme;
  wear(S.theme);
  save();
  $$('#themes button').forEach((x) => x.setAttribute('aria-pressed', x == b));
  if (motion() == 'off') still();
});
