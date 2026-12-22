/* ---------- motion: the opening, cards arriving, rolling numbers and sparks ---------- */
const moves = () => motion() != 'off' && !document.hidden,
  EASE = 'cubic-bezier(.2,.8,.2,1)';
const MARK =
  '<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="mk" x1="0" x2="1"><stop stop-color="#9df0d0"/><stop offset=".5" stop-color="#8fd0ff"/><stop offset="1" stop-color="#c5a8ff"/></linearGradient></defs><g fill="url(#mk)"><rect x="7" y="19" width="7" height="22" rx="3.5"/><rect x="17" y="7" width="7" height="34" rx="3.5"/><rect x="27" y="14" width="7" height="27" rx="3.5"/><rect x="37" y="24" width="5" height="17" rx="2.5"/></g></svg>';
/* the mark flies to its corner, then the app opens as a growing circle from there */
function opening(then) {
  const o = $('#open');
  if (!moves()) {
    o.remove();
    then();
    return;
  }
  o.firstElementChild.innerHTML = MARK;
  const m = o.firstElementChild,
    to = $('.logo svg').getBoundingClientRect(),
    seen = to.width > 0,
    x = seen ? to.left + to.width / 2 : innerWidth / 2,
    y = seen ? to.top + to.height / 2 : innerHeight - 30,
    k = seen ? to.width / 84 : 0.3,
    far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40;
  o.style.setProperty('--x', x + 'px');
  o.style.setProperty('--y', y + 'px');
  m.querySelectorAll('rect').forEach((r, i) =>
    r.animate(
      [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.12)', offset: 0.7 }, { transform: 'none' }],
      {
        duration: 520,
        delay: i * 70,
        easing: EASE,
        fill: 'backwards',
      },
    ),
  );
  const steps = [];
  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    removeEventListener('pointerdown', skip);
    removeEventListener('keydown', skip);
    o.remove();
    then();
  };
  const skip = () => {
    steps.forEach((a) => a.cancel());
    end();
  };
  addEventListener('pointerdown', skip);
  addEventListener('keydown', skip);
  steps.push(
    o
      .querySelector('b')
      .animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none', offset: 0.3 },
          { opacity: 1, offset: 0.8 },
          { opacity: 0 },
        ],
        {
          duration: 1000,
          delay: 250,
          fill: 'both',
        },
      ),
    m.animate(
      [
        { transform: 'translate(-50%,-50%)' },
        {
          transform: `translate(calc(${x - innerWidth / 2}px - 50%), calc(${y - innerHeight / 2}px - 50%)) scale(${k})`,
        },
      ],
      { duration: 520, delay: 1150, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' },
    ),
  );
  const hole = o.animate([{ '--r': '0px' }, { '--r': far + 'px' }], {
    duration: 850,
    delay: 1600,
    easing: 'cubic-bezier(.5,0,.2,1)',
    fill: 'forwards',
  });
  steps.push(hole);
  setTimeout(() => {
    if (ended) return;
    lvl.fill(0);
    arrive();
  }, 1700);
  hole.finished.then(end, () => {});
  setTimeout(end, 3500);
}
/* big numbers turn like a counter */
function slots(el, delay) {
  const t = el.textContent,
    box = document.createElement('span');
  box.className = 'slots';
  box.setAttribute('aria-label', t);
  let i = 0;
  for (const ch of t) {
    if (!/\d/.test(ch)) {
      box.append(ch);
      continue;
    }
    const s = document.createElement('span'),
      col = document.createElement('i'),
      n = +ch + (i ? 10 : 0);
    col.innerHTML = [...Array(n + 1)].map((_, k) => `<u>${k % 10}</u>`).join('');
    s.append(col);
    box.append(s);
    col.animate([{ transform: 'none' }, { transform: `translateY(${-n * 1.2}em)` }], {
      duration: 900 + i * 110,
      delay,
      easing: 'cubic-bezier(.2,.75,.15,1)',
      fill: 'both',
    });
    i++;
  }
  el.replaceChildren(box);
  /* if the app wrote a newer number meanwhile, leave that one alone */
  setTimeout(() => box.parentNode == el && (el.textContent = t), delay + 950 + i * 110);
}
/* everything on a screen comes in, one card after another */
function arrive() {
  if (!moves()) return;
  const scr = $('main > .screen:not([hidden])');
  if (!scr) return;
  const head = scr.querySelector('.pagehead');
  head &&
    head.animate([{ opacity: 0, transform: 'translateY(14px)' }, {}], {
      duration: 450,
      easing: EASE,
      fill: 'backwards',
    });
  [...scr.querySelectorAll('.c:not([hidden])')].forEach((c, i) => {
    const d = Math.min(i, 12) * 55;
    c.animate([{ opacity: 0, transform: 'translateY(26px) scale(.975)' }, {}], {
      duration: 620,
      delay: d,
      easing: EASE,
      fill: 'backwards',
    });
    c.querySelectorAll('.bar i, [data-grow]').forEach((b, j) =>
      b.animate([{ [b.dataset.grow == 'y' ? 'height' : 'width']: 0 }, {}], {
        duration: 900,
        delay: d + 180 + Math.min(j, 14) * 35,
        easing: EASE,
        fill: 'backwards',
      }),
    );
    c.querySelectorAll('circle[stroke-dasharray][transform], [data-draw]').forEach((r) => {
      const L = r.getTotalLength(),
        dash = r.getAttribute('stroke-dasharray');
      r.animate(
        [
          { strokeDasharray: `0 ${L}` },
          { strokeDasharray: dash ? dash.replace(' ', 'px ') + 'px' : `${L}px ${L}px` },
        ],
        {
          duration: 1200,
          delay: d + 200,
          easing: EASE,
          fill: 'backwards',
        },
      );
    });
    c.querySelectorAll('.num, .stat3 b').forEach((n) => {
      if (n.closest('svg') || n.children.length || !/^[^\d:]*\d[\d,.]*[^\d:]*$/.test(n.textContent)) return;
      if (parseFloat(getComputedStyle(n).fontSize) >= 22) slots(n, d + 150);
    });
  });
}
/* a finished thing turns into sparks that fly up into the sky */
let sparks = [],
  sparkOn = false;
function burst(r, col, text, font) {
  if (!moves()) return;
  const c = $('#sparks'),
    add = (x, y) =>
      sparks.push({
        x,
        y,
        vx: 14 + Math.random() * 40,
        vy: -10 - Math.random() * 45,
        w: ((x - r.left) / Math.max(1, r.width)) * 0.35 + Math.random() * 0.2,
        l: 1.1 + Math.random() * 0.7,
        t: 0,
        s: 0.8 + Math.random() * 1.5,
        c: Math.random() < 0.3 ? '#ffffff' : col,
      });
  if (text) {
    /* draw the words once, then make one spark from every few dots of ink */
    const q = document.createElement('canvas'),
      w = (q.width = Math.ceil(Math.min(r.width, 420))),
      h = (q.height = Math.ceil(r.height)),
      x = q.getContext('2d', { willReadFrequently: true });
    x.font = font;
    x.textBaseline = 'top';
    x.fillText(text, 0, 2, w);
    const d = x.getImageData(0, 0, w, h).data;
    for (let j = 0; j < h; j += 2)
      for (let i = 0; i < w; i += 2)
        if (d[(j * w + i) * 4 + 3] > 110 && sparks.length < 900) add(r.left + i, r.top + j);
  } else for (let i = 0; i < 70; i++) add(r.left + Math.random() * r.width, r.top + Math.random() * r.height);
  if (sparkOn) return;
  sparkOn = true;
  c.width = innerWidth;
  c.height = innerHeight;
  const x = c.getContext('2d');
  let was = performance.now();
  const step = (now) => {
    const dt = Math.min(0.04, (now - was) / 1000);
    was = now;
    x.clearRect(0, 0, c.width, c.height);
    sparks = sparks.filter((p) => (p.t += dt) < p.l + p.w);
    for (const p of sparks) {
      const a = p.t - p.w;
      if (a > 0) {
        p.vy -= 330 * dt;
        p.vx += Math.sin(a * 7 + p.y * 0.02) * 60 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      x.globalAlpha = a < 0 ? 0.9 : Math.max(0, 1 - a / p.l);
      x.fillStyle = p.c;
      x.beginPath();
      x.arc(p.x, p.y, p.s, 0, 7);
      x.fill();
    }
    if (sparks.length) requestAnimationFrame(step);
    else {
      sparkOn = false;
      x.clearRect(0, 0, c.width, c.height);
    }
  };
  requestAnimationFrame(step);
}
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest('[role=checkbox][data-k]');
    if (!b || b.getAttribute('aria-checked') == 'true') return;
    const k = b.dataset.k,
      home = b.closest('[id]:not([data-k])').id,
      t = b.querySelector('.t'),
      r = (t || b).getBoundingClientRect(),
      font = t && getComputedStyle(t).font,
      col = b.style.getPropertyValue('--h') || '#9df0d0';
    setTimeout(() => {
      const now = $(`#${home} [data-k="${CSS.escape(k)}"]`);
      if (!now || now.getAttribute('aria-checked') == 'true') burst(r, col, t && t.textContent, font);
    });
  },
  true,
);
