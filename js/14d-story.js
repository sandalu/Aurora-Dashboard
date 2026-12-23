/* ---------- your month as a story: one full screen, a few slides, and a picture to keep ---------- */
const monthKey = (y, m) => y * 12 + m,
  dayKey = (d) => monthKey(date(d).getFullYear(), date(d).getMonth()),
  mean = (l) => l.reduce((a, b) => a + b, 0) / l.length,
  one = (n) => (Math.round(n * 10) / 10).toLocaleString('en-AU');
function monthFacts(k) {
  const y = Math.floor(k / 12),
    m = k % 12,
    [a, z] = span2(y, m),
    end = Math.min(z, TODAY),
    ds = [...Array(end - a + 1)].map((_, i) => a + i),
    hs = [...S.habits, ...S.oldh],
    n = hs.map(() => 0),
    f = {
      k,
      y,
      m,
      a,
      z,
      end,
      name: MO[m],
      open: z >= TODAY,
      hab: 0,
      lit: 0,
      full: 0,
      run: 0,
      tow: 0,
      sleep: [],
      en: [],
    };
  let r = 0;
  for (const d of ds) {
    const l = S.log[d],
      c = l ? count(d) : 0;
    f.hab += c;
    f.lit += !!c;
    f.full += c > 0 && c == total(d);
    if (c) f.run = Math.max(f.run, ++r);
    else if (!sick(d)) r = 0;
    if (!l) continue;
    f.tow += l.tow || 0;
    if (l.s) f.sleep.push(l.s);
    if (l.e != null) f.en.push(l.e + 1);
    hs.forEach((h, i) => (n[i] += had(d).includes(h) && done(h, d)));
  }
  f.best = hs
    .map((h, i) => ({ h, n: n[i] }))
    .filter((x) => x.n)
    .sort((p, q) => q.n - p.n);
  const ev = S.events.filter((e) => e.day >= a && e.day <= end && live(e));
  f.work = ev.filter((e) => e.kind == 'shift').reduce((s, e) => s + e.dur, 0);
  f.plans = ev.filter((e) => e.done).length;
  f.week = DN.map((_, i) => ev.filter((e) => wd(e.day) == i).reduce((s, e) => s + e.dur, 0));
  f.out = spentIn(a, end);
  f.inn = inFor(a, end);
  f.cats = S.cats
    .map((c) => ({ c, a: spentIn(a, end, c.id) }))
    .filter((x) => x.a > 0)
    .sort((p, q) => q.a - p.a);
  f.stars = MEDALS.filter((q) => S.medals[q.id] >= a && S.medals[q.id] <= end);
  return f;
}
/* the months that have something to tell, newest first */
function storyMonths() {
  const s = new Set();
  for (const d in S.log) if (+d <= TODAY && count(+d)) s.add(dayKey(+d));
  for (const e of S.events) if (e.done && e.day <= TODAY) s.add(dayKey(e.day));
  for (const x of S.spend) if (x.day <= TODAY) s.add(dayKey(x.day));
  return [...s].sort((a, b) => b - a).slice(0, 24);
}
/* the last month that is over, or this one when there is no other */
const storyPick = () => {
  const l = storyMonths();
  return l.find((k) => k < dayKey(TODAY)) ?? l[0];
};
const sBars = (l) => {
    const top = Math.max(...l.map((x) => x[1]));
    return `<div class="sbars">${l.map(([t, v, w, c], i) => `<div class="sa" style="--i:${i + 3}"><span class="cutt">${esc(t)}</span><i><b style="width:${(v / top) * 100}%;background:${esc(c)}"></b></i><span class="num">${w}</span></div>`).join('')}</div>`;
  },
  sGrid = (f) =>
    `<div class="sgrid sa" style="--i:3">${DN.map((d) => `<span>${d[0]}</span>`).join('')}${'<b></b>'.repeat(wd(f.a))}${[
      ...Array(f.z - f.a + 1),
    ]
      .map((_, i) => {
        const d = f.a + i,
          p = d <= TODAY && S.log[d] && total(d) ? count(d) / total(d) : 0;
        return `<i style="--d:${i};${p ? `background:rgba(157,240,208,${0.25 + 0.75 * p})` : ''}"></i>`;
      })
      .join('')}</div>`,
  sNums = (l) =>
    `<div class="snums">${l.map(([n, t], i) => `<div class="sa" style="--i:${i + 2}"><b class="num">${n}</b><span>${t}</span></div>`).join('')}</div>`;
function slides(f) {
  const before = !f.open && storyMonths().includes(f.k - 1) ? monthFacts(f.k - 1) : null,
    more = before && before.hab ? f.hab - before.hab : 0,
    days = f.end - f.a + 1,
    o = [
      {
        c: [96, 214, 190],
        t: f.open ? 'So far' : 'Your month',
        b: f.name,
        p: f.lit ? `You lit up ${f.lit} of ${many(days, 'day')}.` : `A look back at ${f.y}.`,
        x: '',
      },
    ];
  if (f.hab)
    o.push({
      c: [92, 156, 240],
      t: 'Habits done',
      b: f.hab.toLocaleString('en-AU'),
      p: [
        more
          ? `${many(Math.abs(more), more > 0 ? 'more' : 'fewer', more > 0 ? 'more' : 'fewer')} than ${before.name}.`
          : '',
        f.full ? `${many(f.full, 'full sky', 'full skies')}.` : '',
        f.run > 2 ? `Your longest run was ${f.run} days.` : '',
      ]
        .filter(Boolean)
        .join(' '),
      x: sGrid(f),
    });
  if (f.best.length > 1)
    o.push({
      c: [186, 130, 246],
      t: 'Your strongest habit',
      b: f.best[0].h.n,
      p: `${many(f.best[0].n, 'day')} out of ${days}.`,
      x: sBars(f.best.slice(0, 5).map((q) => [q.h.n, q.n, q.n, q.h.c])),
    });
  if (f.week.some(Boolean)) {
    const top = f.week.indexOf(Math.max(...f.week));
    o.push({
      c: [246, 170, 90],
      t: 'Your busiest day',
      b: fmt(top, { weekday: 'long' }),
      p: [
        f.work ? `You worked ${many(Math.round(f.work), 'hour')}.` : '',
        f.plans ? `You finished ${many(f.plans, 'plan')}.` : '',
      ]
        .filter(Boolean)
        .join(' '),
      x: sBars(f.week.map((h, i) => [DN[i], h, one(h) + ' h', i == top ? '#ffcf7a' : '#ffffff80'])),
    });
  }
  if (f.cats.length)
    o.push({
      c: [238, 120, 130],
      t: 'Money spent',
      b: cash(f.out),
      p: `Most of it went to ${f.cats[0].c.n}.${f.inn > f.out ? ` You kept ${cash(f.inn - f.out)}.` : ''}`,
      x: sBars(f.cats.slice(0, 4).map((q) => [q.c.n, q.a, cash(q.a), q.c.c])),
    });
  const body = [
    f.sleep.length > 2 && [one(mean(f.sleep)), 'hours of sleep a night'],
    f.en.length > 2 && [`${one(mean(f.en))} of 5`, 'energy'],
    f.tow && [one((f.tow * 25) / 60), 'hours of focus'],
  ].filter(Boolean);
  if (body.length) o.push({ c: [120, 130, 240], t: 'How you felt', b: '', p: '', x: sNums(body) });
  if (f.stars.length)
    o.push({
      c: [255, 206, 110],
      t: f.stars.length == 1 ? 'New star' : 'New stars',
      b: f.stars.length == 1 ? f.stars[0].n : f.stars.length,
      p: f.stars.length == 1 ? f.stars[0].how + '.' : '',
      x: `<div class="sstars">${f.stars
        .slice(0, 9)
        .map((q, i) => `<div class="sa" style="--i:${i + 2}">${STAR}<span>${q.n}</span></div>`)
        .join('')}</div>`,
    });
  o.push({
    c: [96, 214, 190],
    t: `${f.name} ${f.y}`,
    b: f.open ? 'Keep going.' : 'Well done.',
    p: 'Keep it as a picture. Money is never on it.',
    x: `${sNums(storyNums(f))}<p class="sa sbtn" style="--i:6"><button class="btn main" data-st="pic">Save as picture</button><button class="btn" data-st="again">Play again</button></p>`,
  });
  return o;
}
const storyNums = (f) =>
  [
    [f.hab, 'habits done'],
    [f.lit, 'days with light'],
    f.full && [f.full, f.full == 1 ? 'full sky' : 'full skies'],
    f.work && [Math.round(f.work), 'hours worked'],
    f.plans && [f.plans, 'plans finished'],
    f.tow && [one((f.tow * 25) / 60), 'hours of focus'],
  ]
    .filter(Boolean)
    .slice(0, 4);
const LONG = 7000;
let st = null; // the story while it runs: { f, l, i, t, hold, tint }
function openStory(k = storyPick()) {
  if (k == null) return say('Finish a habit or a plan first. Then your month has a story.');
  const f = monthFacts(k),
    box = $('#story');
  cancelAnimationFrame(st?.raf);
  st = { f, l: slides(f), i: 0, t: 0, hold: false, tint: [96, 214, 190] };
  st.kind = { spring: 'petal', autumn: 'leaf', winter: 'snow', summer: 'fire' }[seasonNow(f.m)];
  st.bits = newBits(st.kind, st.kind == 'snow' ? 60 : 30);
  $('#stm').innerHTML = storyMonths()
    .map(
      (q) => `<option value="${q}" ${q == k ? 'selected' : ''}>${MO[q % 12]} ${Math.floor(q / 12)}</option>`,
    )
    .join('');
  $('#stbars').innerHTML = st.l.map(() => '<i><b></b></i>').join('');
  box.classList.toggle('still', !moves());
  $('#stpause').hidden = !moves();
  if (!box.open) box.showModal();
  slide(0);
  $('#stnext').focus();
  let was = performance.now();
  const step = (now) => {
    if (!st || !box.open) return;
    const dt = Math.min(0.05, (now - was) / 1000);
    was = now;
    const last = st.i == st.l.length - 1;
    if (moves() && !st.hold && !last && (st.t += dt * 1000) > LONG) slide(st.i + 1);
    $$('#stbars b').forEach((b, i) => {
      const w = i < st.i || (i == st.i && (last || !moves())) ? 1 : i == st.i ? st.t / LONG : 0;
      b.style.transform = `scaleX(${w})`;
    });
    paintStory(now / 1000, dt);
    st.raf = requestAnimationFrame(step);
  };
  st.raf = requestAnimationFrame(step);
}
function slide(i) {
  st.i = Math.max(0, Math.min(st.l.length - 1, i));
  st.t = 0;
  const s = st.l[st.i];
  $('#stbody').innerHTML =
    `<p class="sa" style="--i:0">${esc(s.t)}</p>${s.b === '' ? '' : `<h2 class="sa ${String(s.b).length > 9 ? 'less' : ''}" style="--i:1">${esc(s.b)}</h2>`}${s.p ? `<p class="sa" style="--i:2">${esc(s.p)}</p>` : ''}${s.x}`;
  $('#stback').disabled = !st.i;
  $('#stnext').disabled = st.i == st.l.length - 1;
}
function paintStory(t, dt) {
  const c = $('#stsky'),
    W = c.clientWidth,
    H = c.clientHeight;
  if (c.width != W || c.height != H) {
    c.width = W;
    c.height = H;
  }
  const still = !moves();
  st.tint = mix(st.tint, st.l[st.i].c, still ? 1 : Math.min(1, dt * 2.5));
  storySky(c.getContext('2d'), W, H, still ? 0 : t, st.tint);
  if (!still) air(c.getContext('2d'), st.bits, st.kind, W, H, dt, t, 0.55);
}
/* night, stars and three slow lights in the colour of the slide */
function storySky(x, W, H, t, tint) {
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#060b20');
  g.addColorStop(0.6, '#101a44');
  g.addColorStop(1, rgb(mix([16, 26, 68], tint, 0.28)));
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < 3; i++) {
    const X = W * (0.2 + 0.3 * i + 0.08 * Math.sin(t * 0.23 + i * 2)),
      Y = H * (0.1 + 0.05 * Math.sin(t * 0.31 + i)),
      R = Math.max(W, H) * 0.42,
      q = x.createRadialGradient(X, Y, 0, X, Y, R);
    q.addColorStop(0, rgb(mix(tint, HUE[(i * 3) % 8], 0.35), 0.34));
    q.addColorStop(1, rgb(tint, 0));
    x.fillStyle = q;
    x.fillRect(0, 0, W, H);
  }
  const r = rand(21);
  for (let i = 0; i < 120; i++) {
    const X = r() * W,
      Y = r() * H,
      z = (0.5 + r()) * Math.max(1, W / 1400);
    x.fillStyle = `rgba(255,255,255,${0.25 + 0.35 * (1 + Math.sin(t * (0.5 + z) + i))})`;
    x.beginPath();
    x.arc(X, Y, z, 0, 7);
    x.fill();
  }
}
/* the picture: made for a phone screen, with no money on it */
function storyPicture(f) {
  const c = document.createElement('canvas'),
    W = (c.width = 1080),
    H = (c.height = 1350),
    x = c.getContext('2d'),
    text = (t, X, Y, font, col = '#fff') => {
      x.font = `${font} Fig,sans-serif`;
      x.fillStyle = col;
      x.fillText(t, X, Y);
    };
  storySky(x, W, H, 4, [96, 214, 190]);
  text(String(f.y), 90, 150, '500 40px', '#c3cdec');
  text(f.name, 84, 280, `700 ${f.name.length > 8 ? 136 : 150}px`);
  const cell = 104,
    gap = 14,
    X0 = 90,
    Y0 = 350,
    w0 = wd(f.a);
  for (let d = f.a; d <= f.z; d++) {
    const i = d - f.a + w0,
      p = d <= TODAY && S.log[d] && total(d) ? count(d) / total(d) : 0;
    x.fillStyle = p ? `rgba(157,240,208,${0.25 + 0.75 * p})` : 'rgba(255,255,255,.1)';
    x.beginPath();
    x.roundRect(
      X0 + (i % 7) * (cell + gap + 14),
      Y0 + Math.floor(i / 7) * (cell * 0.92 + gap),
      cell + 14,
      cell * 0.92,
      24,
    );
    x.fill();
  }
  storyNums(f).forEach(([n, t], i) => {
    text(typeof n == 'number' ? n.toLocaleString('en-AU') : n, 90 + i * 232, 1130, '700 76px');
    text(t, 90 + i * 232, 1176, '500 27px', '#c3cdec');
  });
  text('Aurora', 90, 1278, '600 34px', '#9df0d0');
  return c;
}
async function savePicture() {
  const f = st.f,
    b = await new Promise((ok) => storyPicture(f).toBlob(ok, 'image/png')),
    file = new File([b], `Aurora ${f.name} ${f.y}.png`, { type: 'image/png' });
  if (phone() && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] });
    } catch (e) {
      if (e.name == 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const holdStory = (on) => {
  st.hold = on;
  $('#stpause').textContent = on ? 'Play' : 'Pause';
};
$('#splay').onclick = () => openStory();
$('#stm').onchange = (e) => (holdStory(false), openStory(+e.target.value));
$('#stpause').onclick = () => holdStory(!st.hold);
$('#stback').onclick = () => slide(st.i - 1);
$('#stnext').onclick = () => slide(st.i + 1);
$('#stclose').onclick = () => $('#story').close();
$('#story').addEventListener('close', () => {
  cancelAnimationFrame(st?.raf);
  st = null;
  $('#stpause').textContent = 'Pause';
});
$('#stbody').onclick = (e) => {
  const b = e.target.closest('[data-st]');
  if (!b) return slide(st.i + (e.clientX < innerWidth / 3 ? -1 : 1));
  b.dataset.st == 'pic' ? savePicture() : slide(0);
};
$('#story').onkeydown = (e) => {
  e.stopPropagation();
  if (e.target.tagName == 'SELECT') return;
  if (e.key == 'ArrowRight') slide(st.i + 1);
  if (e.key == 'ArrowLeft') slide(st.i - 1);
};
function drawStoryButton() {
  const k = storyPick(),
    b = $('#splay');
  b.hidden = k == null;
  if (k != null) b.textContent = `Play your ${MO[k % 12]}`;
}
