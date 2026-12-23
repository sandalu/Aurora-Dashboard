/* ---------- medals: each one is a star. Earned stars shine on Overview and in the night sky on Today ---------- */
/* everything the medals need to know, counted once */
function facts() {
  const f = { hab: 0, sky: 0, sleep: 0, tow: 0, words: 0, run: 0 },
    hs = [...S.habits, ...S.oldh],
    run = hs.map(() => 0),
    days = Object.keys(S.log).map(Number),
    from = Math.min(TODAY, ...days);
  for (let d = from; d <= TODAY; d++) {
    const l = L(d),
      c = S.log[d] ? count(d) : 0;
    f.hab += c;
    f.sky += c > 0 && c == total(d);
    f.sleep += (l.s || 0) >= 7;
    f.tow += l.tow || 0;
    f.words += !!l.line;
    hs.forEach((h, i) => {
      if (S.log[d] && done(h, d)) f.run = Math.max(f.run, ++run[i]);
      else if (!sick(d) && d < TODAY) run[i] = 0;
    });
  }
  f.plans = S.events.filter((e) => e.done && live(e)).length + S.todos.filter((t) => t.done).length;
  f.sub = nfin(S.goals.flatMap((g) => g.s));
  f.top =
    S.goals.filter((g) => pct(g) == 100).length +
    S.roads.filter((r) => r.s.length && r.s.every((s) => s.d)).length;
  f.away = Math.max(0, ...S.since.map(sinceBest));
  const plan = S.cats.reduce((s, c) => s + (+c.b || 0), 0),
    t = date(TODAY),
    out = spentIn(...span2(t.getFullYear(), t.getMonth() - 1));
  f.budget = +(plan > 0 && out > 0 && out <= plan);
  return f;
}
/* id, name, how to earn it, how many are needed, the fact that counts, and its place in the sky in percent */
const MEDALS = [
  ['light', 'First light', 'Finish your first habit', 1, 'hab', 5, 66],
  ['week', 'Week of light', 'Keep one habit for 7 days in a row', 7, 'run', 11, 40],
  ['sky', 'Full sky', 'Finish every habit in one day', 1, 'sky', 18, 20],
  ['sub', 'First step', 'Reach your first sub goal', 1, 'sub', 25, 44],
  ['words', 'Storyteller', 'Write one line on 14 days', 14, 'words', 31, 70],
  ['sleep', 'Well rested', 'Sleep 7 hours or more on 14 nights', 14, 'sleep', 38, 48],
  ['hundred', 'Hundred lights', 'Finish 100 habits', 100, 'hab', 44, 24],
  ['focus', 'Deep focus', 'Finish 24 focus blocks, which is 10 hours', 24, 'tow', 51, 14],
  ['month', 'Month of light', 'Keep one habit for 30 days in a row', 30, 'run', 57, 38],
  ['board', 'Dreamer', 'Put something on your vision board', 1, 'board', 62, 66],
  ['plans', 'True to your word', 'Finish 50 plans and to dos', 50, 'plans', 69, 80],
  ['budget', 'Steady hand', 'Finish a month inside your budget', 1, 'budget', 75, 56],
  ['skies', 'Ten full skies', 'Finish every habit on 10 days', 10, 'sky', 79, 30],
  ['away', 'Fresh air', 'Go 30 days without something in Days since', 30, 'away', 85, 12],
  ['top', 'Summit', 'Complete a whole goal or road', 1, 'top', 90, 42],
  ['sun', 'Hundred days', 'Keep one habit for 100 days in a row', 100, 'run', 95, 68],
].map(([id, n, how, need, f, x, y]) => ({ id, n, how, need, f, x, y }));
const STAR =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.5c1 6.6 3.9 9.5 10.5 10.5C15.900 13 13 15.900 12 22.500 11 15.900 8.100 13 1.500 12 8.100 11 11 8.100 12 1.500z"/></svg>';
let mPick = '',
  mTimer = null,
  mShow = null;
/* called after every save, once the person has stopped for a moment */
const checkMedals = () => {
  clearTimeout(mTimer);
  mTimer = setTimeout(award, 350);
};
function award() {
  if (!S.name || $('#dlg').open || $('#story').open || gs) return checkMedals();
  const f = facts(),
    won = [];
  let gone = false;
  f.board = V.length;
  for (const m of MEDALS) {
    if (m.id == 'board' && !vdb) continue;
    const ok = f[m.f] >= m.need;
    if (ok && S.medals[m.id] == null) {
      S.medals[m.id] = TODAY;
      won.push(m);
    } else if (!ok && S.medals[m.id] == TODAY) {
      /* undone on the same day: it was a wrong tap */
      delete S.medals[m.id];
      gone = true;
    }
  }
  drawMedals(f);
  if (!won.length && !gone) return;
  save();
  if (won.length > 2) cheer('Medals', `You already have ${won.length} stars`, 'See them on Overview');
  else if (won.length) cheer('New star', won.map((m) => m.n).join(' and '), won[0].how);
}
function cheer(a, b, c) {
  const el = $('#cheer');
  el.innerHTML = `${STAR}<span><span class="soft sm">${a}</span><b>${esc(b)}</b><span class="soft sm">${esc(c)}</span></span>`;
  el.hidden = false;
  clearTimeout(mShow);
  mShow = setTimeout(() => (el.hidden = true), 5500);
  if (moves()) {
    el.animate(
      [
        { transform: 'translate(-50%,-140%)', opacity: 0 },
        { transform: 'translate(-50%,0)', opacity: 1 },
      ],
      { duration: 600, easing: 'cubic-bezier(.2,1.3,.4,1)' },
    );
    burst(el.getBoundingClientRect(), '#ffd98a');
  }
}
function drawMedals(f = { ...facts(), board: V.length }) {
  const got = (m) => S.medals[m.id] != null,
    part = (m) => Math.min(1, f[m.f] / m.need),
    n = MEDALS.filter(got).length,
    next = MEDALS.filter((m) => !got(m)).sort((a, b) => part(b) - part(a))[0],
    m = MEDALS.find((m) => m.id == mPick) || next || MEDALS[0];
  $('#mcount').textContent = `${n} of ${MEDALS.length} stars`;
  put(
    '#medals',
    `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${MEDALS.slice(1)
      .map((b, i) => {
        const a = MEDALS[i];
        return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${got(a) && got(b) ? 'on' : ''}"/>`;
      })
      .join('')}</svg>${MEDALS.map(
      (q) =>
        `<button class="ms ${got(q) ? 'on' : ''}" data-k="m${q.id}" data-m="${q.id}" aria-pressed="${q == m}" aria-label="${q.n}, ${got(q) ? 'earned' : 'not earned yet'}" style="left:${q.x}%;top:${q.y}%">${STAR}<span>${q.n}</span></button>`,
    ).join('')}`,
  );
  $('#minfo').innerHTML =
    `<div class="grow"><b>${m == next && !mPick ? 'Next star: ' : ''}${m.n}</b><p class="soft sm">${m.how}. ${got(m) ? `Earned ${dayName(S.medals[m.id]) == 'today' ? 'today' : 'on ' + long(S.medals[m.id])}.` : ''}</p></div>` +
    (got(m)
      ? ''
      : `<b class="num sm">${Math.min(m.need, f[m.f]).toLocaleString('en-AU')} of ${m.need}</b><div class="bar"><i style="width:${part(m) * 100}%"></i></div>`);
}
$('#medals').onclick = (e) => {
  const b = e.target.closest('[data-m]');
  if (!b) return;
  mPick = b.dataset.m;
  drawMedals();
};
/* the earned stars, in the night sky of the picture */
function skyMedals(x, W, H, t, a) {
  const at = (m) =>
      W < 600
        ? [W * (0.04 + m.x * 0.0092), H * (0.3 + m.y * 0.0019)]
        : [W * (0.36 + m.x * 0.0046), H * (0.05 + m.y * 0.0042)],
    got = (m) => S.medals[m.id] != null;
  x.lineWidth = 1;
  MEDALS.forEach((m, i) => {
    if (!got(m)) return;
    const [X, Y] = at(m),
      q = MEDALS[i + 1];
    if (q && got(q)) {
      x.strokeStyle = `rgba(255,226,160,${0.4 * a})`;
      x.beginPath();
      x.moveTo(X, Y);
      x.lineTo(...at(q));
      x.stroke();
    }
    const s = 5.5 + 0.8 * Math.sin(t * 1.3 + i * 2);
    x.fillStyle = `rgba(255,214,130,${0.1 * a})`;
    x.beginPath();
    x.arc(X, Y, s * 1.9, 0, 7);
    x.fill();
    x.fillStyle = `rgba(255,240,205,${a})`;
    x.beginPath();
    x.moveTo(X, Y - s);
    x.quadraticCurveTo(X, Y, X + s, Y);
    x.quadraticCurveTo(X, Y, X, Y + s);
    x.quadraticCurveTo(X, Y, X - s, Y);
    x.quadraticCurveTo(X, Y, X, Y - s);
    x.fill();
  });
}
