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
  lvl = Array(12).fill(0);
let glow = 0,
  clk = 0,
  last = 0,
  frame = 0;
const motion = () => S.motion || (matchMedia('(prefers-reduced-motion:reduce)').matches ? 'off' : 'full');
const RIB = [
  [0.3, 0.9, 0],
  [0.52, 1.15, 2.4],
  [0.74, 0.75, 4.6],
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
      q = RIB.map(([b, f, o]) => [
        b + 0.1 * Math.sin(u * 4.2 * f + t * 0.16 + o) + 0.05 * Math.sin(u * 9.5 * f - t * 0.23 + o * 2),
        0.62 + 0.38 * Math.sin(u * 5.5 * f + t * 0.2 + o * 1.7),
      ]);
    for (let y = 0; y < hh; y++) {
      const v = y / hh;
      let [R, G, B] = theme.base;
      for (let i = 0; i < 3; i++) {
        const z = v - q[i][0],
          a = st * q[i][1] * (z < 0 ? Math.exp(z * 5.2) : Math.exp(-z * 11));
        R += theme.rib[i][0] * a;
        G += theme.rib[i][1] * a;
        B += theme.rib[i][2] * a;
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
const aim = (i) => (S.habits[i] && done(S.habits[i]) ? 1 : 0.22);
function still() {
  for (let i = 0; i < 12; i++) lvl[i] = aim(i);
  glow = count(TODAY) / total(TODAY);
  paintHero(clk);
  paintPage(clk);
  paintAir(clk, 0);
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
  paintAir(clk, dt);
  if (!$('#today').hidden && scrollY < 470) paintHero(clk, dt);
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
