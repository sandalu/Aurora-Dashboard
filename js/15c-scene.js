/* ---------- the living picture on Today: it follows the clock, the season and the weather ---------- */
const SEASONS = ['summer', 'autumn', 'winter', 'spring'],
  south = () =>
    S.city
      ? S.city.lat < 0
      : /^(Australia|Antarctica)|Auckland|Johannesburg|Sao_Paulo|Buenos|Santiago|Harare|Fiji/.test(
          Intl.DateTimeFormat().resolvedOptions().timeZone || '',
        );
function seasonNow() {
  const m = new Date().getMonth(),
    i = Math.floor(((m + 1) % 12) / 3); // December, January and February are 0
  return SEASONS[south() ? i : (i + 2) % 4];
}
let tour = null; // while Play the day runs: { h, season }
const PICK = { morning: 8.5, afternoon: 14, evening: 18.4, night: 22.5 };
function sceneNow() {
  if (tour) return { ...tour, up: 6.2, down: 18.6 };
  const p = S.sky || {},
    season = p.s || seasonNow(),
    sun = !p.t && wx && wx.sun,
    len = { summer: [5.8, 20.2], autumn: [6.6, 18.2], winter: [7.1, 17.1], spring: [6, 18.4] }[season];
  return p.t
    ? { h: PICK[p.t], season, up: 6.2, down: 18.6 }
    : { h: nowH(), season, up: sun ? sun[0] : len[0], down: sun ? sun[1] : len[1] };
}
const partName = ({ h, up, down }) =>
  h < up - 1 || h >= down + 1.2
    ? 'night'
    : h < 12
      ? 'morning'
      : h < Math.min(17, down - 1.2)
        ? 'afternoon'
        : 'evening';
/* sky colours through a day: top, middle, horizon, and how light it is */
const HOURS = {
  night: [[5, 9, 28], [11, 22, 56], [28, 48, 92], 0],
  dawn: [[42, 46, 104], [150, 96, 148], [252, 172, 130], 0.4],
  early: [[52, 116, 190], [126, 176, 220], [250, 216, 178], 0.85],
  noon: [[32, 106, 192], [86, 160, 222], [176, 216, 238], 1],
  gold: [[56, 92, 168], [204, 146, 142], [255, 190, 108], 0.72],
  dusk: [[34, 28, 84], [130, 60, 118], [246, 120, 88], 0.28],
};
const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k),
  rgb = (c, a = 1) => `rgba(${c.map(Math.round).join(',')},${a})`;
function skyAt({ h, up, down }) {
  const st = [
    [0, 'night'],
    [up - 1.3, 'night'],
    [up, 'dawn'],
    [up + 1.6, 'early'],
    [up + 4, 'noon'],
    [down - 3, 'noon'],
    [down - 0.7, 'gold'],
    [down + 0.35, 'dusk'],
    [down + 1.6, 'night'],
    [24.1, 'night'],
  ];
  const i = Math.max(
      1,
      st.findIndex((s) => s[0] > h),
    ),
    [a, b] = [st[i - 1], st[i]],
    k = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0] || 1))),
    [p, q] = [HOURS[a[1]], HOURS[b[1]]];
  return {
    top: mix(p[0], q[0], k),
    mid: mix(p[1], q[1], k),
    low: mix(p[2], q[2], k),
    light: p[3] + (q[3] - p[3]) * k,
  };
}
const LANDS = {
  spring: {
    far: [126, 156, 178],
    mid: [112, 166, 124],
    near: [84, 146, 90],
    tree: [
      [246, 172, 200],
      [252, 204, 220],
      [124, 182, 108],
    ],
  },
  summer: {
    far: [108, 146, 178],
    mid: [96, 152, 98],
    near: [62, 124, 72],
    tree: [
      [58, 118, 66],
      [84, 146, 76],
      [44, 100, 62],
    ],
  },
  autumn: {
    far: [142, 138, 160],
    mid: [184, 142, 86],
    near: [146, 104, 60],
    tree: [
      [226, 122, 46],
      [240, 168, 56],
      [198, 76, 50],
    ],
  },
  winter: {
    far: [172, 190, 212],
    mid: [210, 222, 236],
    near: [232, 240, 248],
    tree: [
      [232, 240, 248],
      [150, 168, 186],
      [112, 132, 150],
    ],
  },
};
const skyLayer = document.createElement('canvas'),
  landLayer = document.createElement('canvas'),
  beam = document.createElement('canvas');
beam.width = 220;
beam.height = 80;
let baked = '',
  bits = [],
  bitKind = '',
  puffs = null,
  puffSky = '',
  px = 0,
  pxTo = 0,
  sky = null;
/* hills, trees and water only change with the clock, so they are drawn once and kept */
function bake(W, H, sc, k) {
  const key = [W, H, sc.season, k, Math.round(sc.h * (tour ? 12 : 20)), Math.round(sc.up * 4)].join();
  if (key == baked) return;
  baked = key;
  sky = skyAt(sc);
  const dull = k == 'clear' ? 0 : k == 'cloud' ? 0.22 : k == 'snow' || k == 'fog' ? 0.4 : 0.55,
    grey = mix([20, 26, 44], [146, 162, 180], sky.light);
  for (const p of ['top', 'mid', 'low']) sky[p] = mix(sky[p], grey, dull);
  skyLayer.width = landLayer.width = W;
  skyLayer.height = landLayer.height = H;
  const b = skyLayer.getContext('2d'),
    f = landLayer.getContext('2d'),
    g = b.createLinearGradient(0, 0, 0, H * 0.78),
    land = LANDS[sc.season],
    shade = (c, far = 0) =>
      mix(mix(mix([9, 16, 40], c, 0.1 + 0.9 * sky.light), sky.low, 0.08 + far), grey, dull * 0.35);
  g.addColorStop(0, rgb(sky.top));
  g.addColorStop(0.55, rgb(sky.mid));
  g.addColorStop(1, rgb(sky.low));
  b.fillStyle = g;
  b.fillRect(0, 0, W, H);
  const r = rand(31),
    X = (u) => u * (W + 40) - 20,
    ridge = (pts, c, c2) => {
      f.beginPath();
      f.moveTo(-20, H);
      f.lineTo(-20, pts[0] * H);
      pts.forEach((y, i) => {
        if (!i) return;
        const x0 = X((i - 1) / (pts.length - 1)),
          x1 = X(i / (pts.length - 1)),
          m = (x0 + x1) / 2;
        f.bezierCurveTo(m, pts[i - 1] * H, m, y * H, x1, y * H);
      });
      f.lineTo(W + 20, H);
      const q = f.createLinearGradient(0, 0.45 * H, 0, 0.8 * H);
      q.addColorStop(0, rgb(c));
      q.addColorStop(1, rgb(c2 || c));
      f.fillStyle = q;
      f.fill();
    };
  /* mountains, with snow on top in winter */
  const peaks = [0.62, 0.5, 0.58, 0.44, 0.57, 0.52, 0.61, 0.46, 0.56, 0.41, 0.55, 0.5, 0.6],
    step = (W + 40) / (peaks.length - 1);
  f.beginPath();
  f.moveTo(-20, H);
  peaks.forEach((y, i) => f.lineTo(-20 + i * step, y * H));
  f.lineTo(W + 20, H);
  const fg = f.createLinearGradient(0, 0.4 * H, 0, 0.7 * H);
  fg.addColorStop(0, rgb(shade(land.far, 0.16)));
  fg.addColorStop(1, rgb(shade(land.far, 0.42)));
  f.fillStyle = fg;
  f.fill();
  peaks.forEach((y, i) => {
    if (y > (sc.season == 'winter' ? 0.55 : sc.season == 'summer' ? 0 : 0.47)) return;
    const x = -20 + i * step,
      d = 0.055 * H,
      s = (n) => (d / ((peaks[i + n] - y) * H)) * step;
    f.beginPath();
    f.moveTo(x, y * H);
    f.lineTo(x + s(1), y * H + d);
    f.lineTo(x + s(1) * 0.4, y * H + d * 0.7);
    f.lineTo(x, y * H + d * 1.15);
    f.lineTo(x - s(-1) * 0.45, y * H + d * 0.7);
    f.lineTo(x - s(-1), y * H + d);
    f.fillStyle = rgb(shade([246, 250, 255], 0.05));
    f.fill();
  });
  ridge([0.66, 0.61, 0.67, 0.63, 0.7, 0.62, 0.66, 0.6, 0.68], shade(land.mid, 0.2), shade(land.mid, 0.06));
  const shore = [0.71, 0.75, 0.72, 0.765, 0.75, 0.77, 0.735, 0.76, 0.7];
  ridge(shore, shade(land.near, 0.06), shade(land.near));
  /* trees stand on the shore, thicker near the two sides */
  const n = Math.round(W / 26);
  for (let i = 0; i < n; i++) {
    const side = r() < 0.5 ? r() ** 1.7 * 0.42 : 1 - r() ** 1.7 * 0.42,
      x = side * W,
      a = side * (shore.length - 1),
      q = Math.floor(a),
      y = (shore[q] + ((shore[q + 1] ?? shore[q]) - shore[q]) * (a - q) + 0.012) * H,
      s = (0.045 + r() * 0.05) * H,
      c = land.tree[Math.floor(r() * 3)];
    f.fillStyle = rgb(shade([88, 66, 56]));
    f.fillRect(x - 1.2, y - s, 2.4, s);
    if (r() < (sc.season == 'winter' ? 0.7 : 0.28)) {
      /* a pine */
      const pine = sc.season == 'winter' ? [70, 104, 104] : [44, 96, 74];
      for (let j = 0; j < 3; j++) {
        f.beginPath();
        f.moveTo(x, y - s * (1.9 - j * 0.42));
        f.lineTo(x + s * (0.3 + j * 0.13), y - s * (1.25 - j * 0.42));
        f.lineTo(x - s * (0.3 + j * 0.13), y - s * (1.25 - j * 0.42));
        f.fillStyle = rgb(shade(sc.season == 'winter' && !j ? [240, 246, 252] : pine));
        f.fill();
      }
    } else
      for (const [dx, dy, z] of [
        [-0.34, -0.92, 0.42],
        [0.34, -0.96, 0.42],
        [0, -1.28, 0.5],
      ]) {
        f.beginPath();
        f.arc(x + dx * s, y + dy * s, z * s, 0, 7);
        f.fillStyle = rgb(shade(mix(c, [255, 255, 255], dy < -1 ? 0.1 : 0)));
        f.fill();
      }
  }
  /* the lake */
  const wy = 0.795 * H,
    lake = f.createLinearGradient(0, wy, 0, H);
  lake.addColorStop(0, rgb(mix(sky.low, sky.mid, 0.35)));
  lake.addColorStop(1, rgb(mix(sky.top, [6, 14, 34], 0.35)));
  f.fillStyle = lake;
  f.beginPath();
  f.moveTo(0, wy + 4);
  f.bezierCurveTo(W * 0.3, wy - 6, W * 0.62, wy + 8, W, wy);
  f.lineTo(W, H);
  f.lineTo(0, H);
  f.fill();
}
/* what floats in the air */
function airOf(sc, k, light) {
  if (k == 'rain' || k == 'storm') return 'rain';
  if (k == 'snow') return 'snow';
  return { spring: 'petal', autumn: 'leaf', winter: 'snow', summer: light < 0.35 ? 'fire' : 'seed' }[
    sc.season
  ];
}
const AIR = { rain: 130, snow: 70, petal: 34, leaf: 30, fire: 30, seed: 22 };
function newBits(kind, n) {
  const r = rand(77);
  return [...Array(n)].map(() => ({
    x: r(),
    y: r(),
    s: 0.5 + r() * 0.8,
    a: r() * 6.3,
    w: 0.4 + r() * 1.1,
    c: Math.floor(r() * 3),
  }));
}
const LEAF = [
    [232, 128, 50],
    [244, 178, 66],
    [204, 82, 54],
  ],
  PETAL = [
    [255, 196, 216],
    [255, 224, 234],
    [250, 170, 198],
  ];
/* one step of petals, leaves, snow, rain or fireflies. Used by the picture and by the page behind the cards */
function air(x, l, kind, W, H, dt, t, tone) {
  for (const p of l) {
    const sway = Math.sin(t * p.w + p.a);
    if (kind == 'rain') {
      p.y += dt * (1.5 + p.s * 0.7);
      p.x -= dt * 0.12;
    } else if (kind == 'fire') {
      p.x += Math.sin(t * 0.35 * p.w + p.a) * dt * 0.02;
      p.y += Math.cos(t * 0.5 * p.w + p.a * 2) * dt * 0.03;
    } else {
      p.y +=
        dt *
        p.s *
        { snow: 0.09, petal: 0.07, leaf: 0.09, seed: -0.018 }[kind] *
        (400 / Math.max(400, H)) *
        (H > 500 ? 1.6 : 1);
      p.x += dt * (0.012 + sway * 0.022) * (kind == 'snow' ? 0.6 : 1);
    }
    if (p.y > 1.04) p.y = -0.04;
    if (p.y < -0.05) p.y = 1.03;
    if (p.x > 1.03) p.x = -0.03;
    if (p.x < -0.04) p.x = 1.02;
    const X = p.x * W,
      Y = p.y * H;
    if (kind == 'rain') {
      x.strokeStyle = 'rgba(210,226,255,.5)';
      x.lineWidth = 1.2;
      x.beginPath();
      x.moveTo(X, Y);
      x.lineTo(X - 3, Y + 15 * p.s);
      x.stroke();
    } else if (kind == 'fire') {
      const q = Math.max(0, Math.sin(t * p.w * 1.4 + p.a)),
        yy = H > 500 ? Y : H * (0.6 + p.y * 0.34);
      x.fillStyle = `rgba(255,232,130,${0.22 * q})`;
      x.beginPath();
      x.arc(X, yy, 7 * p.s, 0, 7);
      x.fill();
      x.fillStyle = `rgba(255,246,190,${0.95 * q})`;
      x.beginPath();
      x.arc(X, yy, 1.6 * p.s, 0, 7);
      x.fill();
    } else {
      x.save();
      x.translate(X, Y);
      x.rotate(p.a + sway * 1.2 + t * 0.3 * p.w);
      x.beginPath();
      if (kind == 'petal' || kind == 'leaf') {
        x.scale(1, 0.45 + 0.4 * Math.abs(Math.sin(t * p.w * 1.3 + p.a)));
        const s = (kind == 'leaf' ? 5.5 : 4.6) * p.s;
        x.moveTo(-s, 0);
        x.quadraticCurveTo(0, -s, s, 0);
        x.quadraticCurveTo(0, s, -s, 0);
        x.fillStyle = rgb((kind == 'leaf' ? LEAF : PETAL)[p.c], tone);
      } else {
        x.arc(0, 0, (kind == 'snow' ? 2.3 : 1.7) * p.s, 0, 7);
        x.fillStyle = `rgba(255,255,255,${tone * (kind == 'seed' ? 0.75 : 1)})`;
      }
      x.fill();
      x.restore();
    }
  }
}
/* the lights: one curtain for each habit. Finished ones shine, the others stay as a faint glow */
function curtains(t) {
  const x = beam.getContext('2d'),
    w = beam.width,
    hh = beam.height,
    im = x.createImageData(w, hh),
    d = im.data,
    n = S.habits.length,
    wide = Math.max(0.055, Math.min(0.15, 0.62 / n)),
    mid = S.habits.map(
      (_, i) => (i + 0.5) / n + Math.sin(t * 0.31 + i * 1.3) * 0.024 + Math.sin(t * 0.13 + i * 2.1) * 0.014,
    );
  for (let k = 0; k < w; k++) {
    const u = k / w;
    for (let y = 0; y < hh; y++) {
      const v = y / hh;
      let R = 0,
        G = 0,
        B = 0,
        A = 0;
      for (let i = 0; i < n; i++) {
        const dx = (u - mid[i] - Math.sin(v * 3.4 + t * 0.5 + i) * 0.018) / wide;
        if (dx < -1 || dx > 1) continue;
        const e = 1 - dx * dx,
          b = 0.8 + 0.05 * Math.sin(u * 17 + t * 0.6 + i),
          f = v < b ? Math.pow(v / b, 1.5) : Math.max(0, 1 - (v - b) / 0.15),
          a =
            lvl[i] *
            e *
            Math.sqrt(e) *
            f *
            (0.74 + 0.17 * Math.sin(u * 98 + t * 1.2 + i * 2) + 0.09 * Math.sin(u * 247 - t * 1.7)),
          c = HUE[i % 8];
        R += c[0] * a;
        G += c[1] * a;
        B += c[2] * a;
        A += a;
      }
      if (A < 0.004) continue;
      const p = (y * w + k) * 4;
      d[p] = R / A;
      d[p + 1] = G / A;
      d[p + 2] = B / A;
      d[p + 3] = Math.min(1, A) * 235;
    }
  }
  x.putImageData(im, 0, 0);
}
function paintHero(t, dt = 0) {
  const c = $('#lights'),
    W = c.clientWidth,
    H = c.clientHeight;
  if (!W) return;
  if (c.width != W || c.height != H) {
    c.width = W;
    c.height = H;
  }
  const x = c.getContext('2d'),
    sc = sceneNow(),
    k = wx && !tour ? wk1(wx.code) : 'clear';
  bake(W, H, sc, k);
  const { h, up, down } = sc,
    li = sky.light,
    dark = 1 - li,
    wet = k == 'rain' || k == 'storm';
  px += (pxTo - px) * Math.min(1, dt * 3);
  x.globalAlpha = 1;
  x.drawImage(skyLayer, 0, 0);
  /* stars */
  const r = rand(9);
  if (dark > 0.35 && !wet && k != 'fog')
    for (let i = 0; i < 110; i++) {
      const a = r(),
        b = r(),
        z = 0.5 + r() * 1.1,
        tw = 0.55 + 0.45 * Math.sin(t * (0.7 + z) + i * 1.7);
      x.fillStyle = `rgba(255,255,255,${(dark - 0.35) * 1.5 * tw * (k == 'cloud' ? 0.55 : 1)})`;
      x.beginPath();
      x.arc(a * W + px * 2, b * H * 0.62, z, 0, 7);
      x.fill();
    }
  /* a shooting star now and then */
  const sh = (t % 9) / 0.9;
  if (dark > 0.7 && sh < 1 && k == 'clear') {
    const sx = W * (0.5 + 0.35 * Math.sin(Math.floor(t / 9) * 2.4)) - sh * 230,
      sy = H * 0.08 + sh * 80,
      g = x.createLinearGradient(sx, sy, sx + 90, sy - 31);
    g.addColorStop(0, `rgba(255,255,255,${1 - sh})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.strokeStyle = g;
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(sx, sy);
    x.lineTo(sx + 90, sy - 31);
    x.stroke();
  }
  /* the sun crosses the sky by day, and the moon by night */
  const day = h > up - 0.4 && h < down + 0.4,
    night = 24 - (down - up),
    p = day ? (h - up) / (down - up) : ((h - down + 24) % 24) / night,
    ox = W * (0.1 + 0.8 * p) + px * 4,
    oy = H * (0.72 - 0.56 * Math.sin(Math.PI * Math.max(0, Math.min(1, p)))),
    dim = wet ? 0.15 : k == 'clear' ? 1 : 0.6,
    R = Math.max(17, H * 0.062),
    halo = x.createRadialGradient(ox, oy, R * 0.6, ox, oy, R * (day ? 7 + 0.35 * Math.sin(t * 0.8) : 4)),
    tint = day
      ? mix(
          [255, 178, 96],
          [255, 244, 206],
          Math.min(1, Math.sin(Math.PI * Math.max(0, Math.min(1, p))) * 1.4),
        )
      : [206, 220, 255];
  halo.addColorStop(0, rgb(tint, (day ? 0.5 : 0.28) * dim));
  halo.addColorStop(1, rgb(tint, 0));
  x.fillStyle = halo;
  x.fillRect(0, 0, W, H);
  x.globalAlpha = dim;
  x.fillStyle = rgb(mix(tint, [255, 255, 255], 0.45));
  x.beginPath();
  x.arc(ox, oy, R, 0, 7);
  x.fill();
  if (!day) {
    x.fillStyle = 'rgba(150,168,210,.5)';
    for (const [a, b, z] of [
      [-0.3, -0.2, 0.22],
      [0.3, 0.25, 0.17],
      [0.05, 0.45, 0.12],
    ]) {
      x.beginPath();
      x.arc(ox + a * R, oy + b * R, z * R, 0, 7);
      x.fill();
    }
  }
  x.globalAlpha = 1;
  /* the habit lights, bright at night and soft by day */
  curtains(t);
  x.globalCompositeOperation = li < 0.5 ? 'lighter' : 'source-over';
  x.globalAlpha = 0.36 + 0.56 * dark;
  x.imageSmoothingQuality = 'high';
  x.drawImage(beam, px * 3 - 4, -H * 0.04, W + 8, H * 0.72);
  x.globalCompositeOperation = 'source-over';
  x.globalAlpha = 1;
  if (dark > 0.35 && !wet && k != 'fog') skyMedals(x, W, H, t, Math.min(1, (dark - 0.35) * 1.8));
  /* clouds */
  if (puffSky != k + sc.season) {
    puffSky = k + sc.season;
    const q = rand(12),
      n = { clear: 4, cloud: 9, rain: 12, storm: 13, fog: 6, snow: 9 }[k];
    puffs = [...Array(n)].map((_, i) => ({
      x: (i + q() * 0.7) / n,
      y: 0.03 + q() * 0.3,
      s: 0.5 + q() * 0.75,
      v: 0.006 + q() * 0.008,
    }));
  }
  const cc = mix(mix([58, 70, 108], sky.low, 0.2), wet ? [150, 160, 178] : [255, 255, 255], 0.12 + li * 0.82);
  for (const u of puffs) {
    u.x += u.v * dt * (k == 'storm' ? 2.4 : 1);
    if (u.x > 1.15) u.x = -0.2;
    const s = u.s * H * 0.0034,
      a = u.x * W + px * 7,
      b = u.y * H + Math.sin(t * 0.3 + u.s * 9) * 2;
    x.fillStyle = rgb(cc, (k == 'clear' ? 0.62 : 0.78) * (0.42 + 0.5 * li));
    x.beginPath();
    for (const [dx, dy, z] of [
      [-42, 6, 17],
      [-18, -5, 25],
      [14, -11, 30],
      [44, 3, 20],
      [66, 9, 12],
    ]) {
      x.moveTo(a + (dx + z) * s, b + dy * s);
      x.arc(a + dx * s, b + dy * s, z * s, 0, 7);
    }
    x.rect(a - 44 * s, b + 4 * s, 110 * s, 19 * s);
    x.fill('nonzero');
  }
  x.drawImage(landLayer, px * 9 - 9, 0, W + 18, H);
  /* birds by day */
  if (li > 0.5 && !wet) {
    const f = (t % 26) / 26;
    x.strokeStyle = 'rgba(28,40,66,.65)';
    x.lineWidth = 1.8;
    x.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = W * (1.12 - f * 1.35) + Math.abs(i - 2) * 24 + i * 5,
        b = H * (0.3 + 0.05 * Math.sin(f * 9)) + (i - 2) * 13,
        w = 4 + 4 * Math.sin(t * 8 + i);
      x.beginPath();
      x.moveTo(a - 9, b - w);
      x.quadraticCurveTo(a - 3, b - w * 0.4, a, b);
      x.quadraticCurveTo(a + 3, b - w * 0.4, a + 9, b - w);
      x.stroke();
    }
  }
  /* light on the water */
  const wy = H * 0.81,
    q = rand(5);
  for (let i = 0; i < 60; i++) {
    const a = q(),
      b = q(),
      near = Math.exp(-(((a * W - ox) / (W * 0.07)) ** 2)) * dim,
      y = wy + b * (H - wy),
      l = (7 + b * 26) * (0.7 + 0.5 * Math.sin(t * 1.3 + i * 2.2)),
      al = (0.1 + 0.75 * near) * (0.55 + 0.45 * Math.sin(t * 1.7 + i));
    if (al <= 0.02) continue;
    x.fillStyle = rgb(near > 0.2 ? tint : mix(sky.low, [255, 255, 255], 0.5), al);
    x.fillRect(a * W - l / 2, y, l, 1.4 + b);
  }
  /* one lantern on the lake for each habit. It lights up when you finish it */
  S.habits.forEach((hb, i) => {
    const n = S.habits.length,
      on = Math.max(0, (lvl[i] - 0.22) / 0.78),
      a = W * ((i + 0.5) / n) + Math.sin(t * 0.4 + i * 1.9) * 9 + px * 11,
      b = H * (0.895 + 0.03 * Math.sin(i * 2.4)) + Math.sin(t * 1.1 + i) * 2,
      z = Math.min(15, W / n / 3.4),
      col = HUE[i % 8];
    if (on > 0.02) {
      const g = x.createRadialGradient(a, b, 1, a, b, z * 4.2);
      g.addColorStop(0, `rgba(255,206,120,${0.62 * on})`);
      g.addColorStop(0.4, rgb(col, 0.24 * on));
      g.addColorStop(1, rgb(col, 0));
      x.fillStyle = g;
      x.fillRect(a - z * 4.2, b - z * 4.2, z * 8.4, z * 8.4);
      for (let j = 0; j < 4; j++) {
        x.fillStyle = `rgba(255,214,140,${(0.4 - j * 0.09) * on})`;
        const l = z * (1.3 - j * 0.16) + Math.sin(t * 3 + j * 2 + i) * 2.4;
        x.fillRect(a - l / 2, b + z * 0.75 + j * 4, l, 1.8);
      }
    }
    x.fillStyle = rgb(
      mix(mix([70, 82, 116], [214, 222, 236], li * 0.8), [255, 224, 158], on),
      0.6 + 0.4 * on,
    );
    x.beginPath();
    x.roundRect(a - z * 0.5, b - z * 0.75, z, z * 1.3, z * 0.3);
    x.fill();
    x.fillStyle = on > 0.3 ? rgb(col) : rgb(mix([46, 56, 88], [120, 134, 160], li));
    x.fillRect(a - z * 0.6, b - z * 0.82, z * 1.2, z * 0.2);
    x.fillRect(a - z * 0.75, b + z * 0.5, z * 1.5, z * 0.2);
  });
  /* the air */
  const kind = airOf(sc, k, li);
  if (kind != bitKind) {
    bitKind = kind;
    bits = newBits(kind, Math.round(AIR[kind] * Math.min(1, 0.4 + W / 1700)));
  }
  air(x, bits, kind, W, H, dt, t, 0.55 + 0.4 * li);
  if (k == 'fog')
    for (let i = 0; i < 5; i++) {
      const g = x.createLinearGradient(0, H * (0.3 + i * 0.13), 0, H * (0.52 + i * 0.13));
      g.addColorStop(0, rgb(cc, 0));
      g.addColorStop(0.5, rgb(cc, 0.3 + 0.12 * Math.sin(t * 0.3 + i)));
      g.addColorStop(1, rgb(cc, 0));
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
    }
  if (k == 'storm' && t % 7 < 0.24 && Math.sin(t * 60) > -0.3) {
    x.fillStyle = 'rgba(226,234,255,.34)';
    x.fillRect(0, 0, W, H);
  }
}
$('.scene').addEventListener('pointermove', (e) => {
  const b = e.currentTarget.getBoundingClientRect();
  pxTo = 0.5 - (e.clientX - b.left) / b.width;
});
$('.scene').addEventListener('pointerleave', () => (pxTo = 0));
/* one line about now, like 'Summer morning' */
function sceneName() {
  const sc = sceneNow(),
    s = sc.season;
  return `${s[0].toUpperCase()}${s.slice(1)} ${partName(sc)}`;
}
/* Play the day: four days in 20 seconds, one for each season */
$('#tour').onclick = () => {
  if (tour) {
    tour = null;
    return;
  }
  const from = SEASONS.indexOf(seasonNow()),
    t0 = performance.now();
  const step = (now) => {
    const s = (now - t0) / 5000;
    if (s >= 4 || !tour) {
      tour = null;
      $('#tour').textContent = 'Play the day';
      drawSceneText();
      return;
    }
    tour = { h: (5 + (s % 1) * 20) % 24, season: SEASONS[(from + Math.floor(s)) % 4] };
    $('#gscene').textContent = sceneName();
    if (motion() == 'off') paintHero(0);
    requestAnimationFrame(step);
  };
  tour = { h: 5, season: SEASONS[from] };
  $('#tour').textContent = 'Stop';
  requestAnimationFrame(step);
};
const drawSceneText = () => ($('#gscene').textContent = sceneName());
