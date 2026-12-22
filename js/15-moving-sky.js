/* ---------- moving sky: small canvases stretched to full size, so it stays light on the computer ---------- */
const HUE = [
    [95, 240, 192],
    [98, 230, 224],
    [111, 200, 255],
    [143, 168, 255],
    [177, 144, 255],
    [224, 139, 240],
    [125, 240, 168],
    [79, 216, 208],
  ],
  lvl = Array(12).fill(0.1);
let glow = 0,
  clk = 0,
  last = 0,
  frame = 0;
const motion = () => S.motion || (matchMedia('(prefers-reduced-motion:reduce)').matches ? 'off' : 'full');
function paintHero(t) {
  const c = $('#lights'),
    x = c.getContext('2d'),
    w = c.width,
    hh = c.height,
    im = x.createImageData(w, hh),
    d = im.data;
  /* one band for each habit, spread across the sky */
  const n = S.habits.length,
    gap = n > 1 ? 1064 / (n - 1) : 0,
    wide = Math.max(76, Math.min(190, gap * 0.645));
  const mid = S.habits.map(
    (_, i) =>
      (n > 1 ? 142 + i * gap : 650) + Math.sin(t * 0.31 + i * 1.3) * 30 + Math.sin(t * 0.13 + i * 2.1) * 18,
  );
  for (let y = 0; y < hh; y++) {
    const v = y / hh;
    for (let k = 0; k < w; k++) {
      const u = (k / w) * 1300;
      let R = 8,
        G = 16,
        B = 36;
      for (let i = 0; i < n; i++) {
        const dx = (u - mid[i] - Math.sin(v * 3.4 + t * 0.5 + i) * 24) / wide;
        if (dx < -1 || dx > 1) continue;
        const e = 1 - dx * dx,
          b = 0.76 + 0.045 * Math.sin(u * 0.013 + t * 0.6 + i),
          f = v < b ? Math.pow(v / b, 1.5) : Math.max(0, 1 - (v - b) / 0.09),
          a =
            lvl[i] *
            e *
            Math.sqrt(e) *
            f *
            (0.74 + 0.17 * Math.sin(u * 0.075 + t * 1.2 + i * 2) + 0.09 * Math.sin(u * 0.19 - t * 1.7));
        R += HUE[i % 8][0] * a * 0.8;
        G += HUE[i % 8][1] * a * 0.8;
        B += HUE[i % 8][2] * a * 0.8;
      }
      const p = (y * w + k) * 4;
      d[p] = R;
      d[p + 1] = G;
      d[p + 2] = B;
      d[p + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
}
const RIB = [
  [0.3, [60, 205, 170], 0.9, 0],
  [0.52, [70, 130, 225], 1.15, 2.4],
  [0.74, [150, 95, 225], 0.75, 4.6],
];
function paintPage(t) {
  const c = $('#bg'),
    x = c.getContext('2d'),
    w = c.width,
    hh = c.height,
    im = x.createImageData(w, hh),
    d = im.data,
    st = 0.2 + glow * 0.2;
  for (let k = 0; k < w; k++) {
    const u = k / w,
      q = RIB.map(([b, , f, o]) => [
        b + 0.1 * Math.sin(u * 4.2 * f + t * 0.16 + o) + 0.05 * Math.sin(u * 9.5 * f - t * 0.23 + o * 2),
        0.62 + 0.38 * Math.sin(u * 5.5 * f + t * 0.2 + o * 1.7),
      ]);
    for (let y = 0; y < hh; y++) {
      const v = y / hh;
      let R = 7,
        G = 11,
        B = 24;
      for (let i = 0; i < 3; i++) {
        const z = v - q[i][0],
          a = st * q[i][1] * (z < 0 ? Math.exp(z * 5.2) : Math.exp(-z * 11));
        R += RIB[i][1][0] * a;
        G += RIB[i][1][1] * a;
        B += RIB[i][1][2] * a;
      }
      const p = (y * w + k) * 4;
      d[p] = R;
      d[p + 1] = G;
      d[p + 2] = B;
      d[p + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
}
const aim = (i) => (S.habits[i] && done(S.habits[i]) ? 1 : 0.1);
function still() {
  for (let i = 0; i < 12; i++) lvl[i] = aim(i);
  glow = count(TODAY) / total(TODAY);
  paintHero(clk);
  paintPage(clk);
}
function loop(now) {
  if (motion() == 'off') {
    frame = 0;
    return;
  }
  frame = requestAnimationFrame(loop);
  const gap = now - last;
  if (gap < 40) return;
  last = now;
  const dt = Math.min(0.1, gap / 1000);
  clk += dt * (motion() == 'calm' ? 0.4 : 1);
  for (let i = 0; i < 12; i++) lvl[i] += (aim(i) - lvl[i]) * Math.min(1, dt * 2);
  glow += (count(TODAY) / total(TODAY) - glow) * Math.min(1, dt * 1.5);
  paintPage(clk);
  if (!$('#today').hidden && scrollY < 470) paintHero(clk);
}
function kick() {
  document.body.dataset.motion = motion();
  if (motion() == 'off') still();
  else if (!frame) frame = requestAnimationFrame(loop);
}
(() => {
  const r = rand(23);
  $('#stars').innerHTML =
    [...Array(70)]
      .map(
        (_, i) =>
          `<i style="left:${(r() * 100).toFixed(2)}%;top:${(r() * 100).toFixed(2)}%;width:${1 + (i % 3) * 0.6}px;height:${1 + (i % 3) * 0.6}px;animation-delay:${(-r() * 7).toFixed(1)}s"></i>`,
      )
      .join('') + '<b></b>';
})();
