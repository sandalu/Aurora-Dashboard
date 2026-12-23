/* ---------- overview: the whole life on one screen ---------- */
const title = (el, a, b = '') =>
    ($(el).innerHTML = `${esc(a)}${b ? ` <span class="soft">${esc(b)}</span>` : ''}`),
  many = (n, one, more = one + 's') => `${n.toLocaleString('en-AU')} ${n == 1 ? one : more}`;
/* how each part of life compares with its weekly target, over the last 4 weeks at most */
function balance() {
  const first = Math.min(TODAY, ...S.events.map((e) => e.day)),
    wks = Math.max(1, Math.min(4, Math.ceil((TODAY - first + 1) / 7)));
  return S.types.map((t) => ({
    t,
    p: t.h ? Math.round((hrs(TODAY - wks * 7 + 1, TODAY, t.id) / wks / t.h) * 100) : 0,
  }));
}
function drawOverview() {
  drawMedals();
  drawStoryButton();
  const y = date(TODAY).getFullYear(),
    a = idx(y, 0, 1),
    z = idx(y, 11, 31),
    gym = S.habits.find((h) => h.a == 'gym'),
    today = S.events.filter((e) => e.day == TODAY && live(e)),
    did = count(TODAY) + today.filter((e) => e.done).length,
    all = total(TODAY) + today.length,
    due = S.due.filter((d) => d.day >= TODAY).sort((p, q) => p.day - q.day)[0],
    pay = jobs()
      .filter((j) => j.next && +j.a)
      .map(nextPay)
      .sort((p, q) => p - q)[0];
  title(
    '#otitle',
    did == all ? 'Today is complete.' : `${did} of ${all} done today.`,
    due
      ? `${due.t} is due ${inDays(due.day - TODAY)}.`
      : pay != null
        ? `Pay day ${pay == TODAY ? 'is ' : ''}${inDays(pay - TODAY)}.`
        : '',
  );
  /* the year in numbers */
  let hab = 0,
    foc = 0,
    gy = 0,
    wat = 0,
    slp = 0,
    lit = 0;
  for (let d = a; d <= TODAY; d++) {
    if (!S.log[d]) continue;
    const c = count(d);
    hab += c;
    lit += !!c;
    foc += (S.log[d].tow || 0) * 25;
    gy += gym ? done(gym, d) : 0;
    wat += ml(d);
    slp += (S.log[d].s || 0) >= 7;
  }
  const ev = S.events.filter((e) => e.day >= a && e.day <= TODAY && live(e));
  $('#onum').innerHTML = [
    [hab, 'habits done'],
    [Math.round(ev.filter((e) => e.kind == 'shift').reduce((s, e) => s + e.dur, 0)), 'hours worked'],
    [ev.filter((e) => e.done).length + S.todos.filter((t) => t.done).length, 'plans finished'],
    [gy, 'gym days'],
    [foc, 'focus minutes'],
    [slp, 'nights of 7 hours'],
    [Math.round(wat / 1000), 'litres of water'],
    [nfin(S.goals.flatMap((g) => g.s)), 'sub goals reached'],
  ]
    .map(
      (x) =>
        `<div><b class="num">${x[0].toLocaleString('en-AU')}</b><span class="soft sm">${x[1]}</span></div>`,
    )
    .join('');
  $('#onumt').textContent = `${y} in numbers`;
  /* what comes next */
  const soon = [
    ...S.events
      .filter(
        (e) =>
          live(e) &&
          !e.done &&
          (e.day > TODAY || (e.day == TODAY && endOf(e) > nowH())) &&
          e.day <= TODAY + 14,
      )
      .map((e) => ({ d: e.day, s: e.start, t: e.title, n: clock(e.start), c: `var(--${e.kind})` })),
    ...gShow(TODAY, TODAY + 14)
      .filter((p) => p.day > TODAY || p.all || endOf(p) > nowH())
      .map((p) => ({ d: p.day, s: p.start, t: p.title, n: p.all ? 'All day' : clock(p.start), c: gCol(p) })),
    ...S.due.filter((u) => u.day >= TODAY).map((u) => ({ d: u.day, s: 0, t: u.t, n: 'Due', c: '#ffcf7a' })),
    ...S.bills
      .filter((b) => b.next <= TODAY + 14)
      .map((b) => ({ d: b.next, s: 0, t: b.t, n: cash(b.a), c: 'var(--out)' })),
    ...(pay != null ? [{ d: pay, s: 0, t: 'Pay day', n: 'Pay', c: 'var(--in)' }] : []),
  ]
    .sort((p, q) => p.d - q.d || p.s - q.s)
    .slice(0, 6);
  $('#onext').innerHTML =
    soon
      .map(
        (s) =>
          `<div class="onx"><i class="dot" style="background:${s.c}"></i><span class="cutt">${esc(s.t)}</span><span class="soft sm">${s.d < TODAY ? 'Late' : s.d == TODAY ? 'Today' : s.d == TODAY + 1 ? 'Tomorrow' : fmt(s.d, { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')}</span><b class="sm num">${s.n}</b></div>`,
      )
      .join('') || '<p class="empty">Nothing coming up in the next two weeks.</p>';
  /* balance: one petal for each type, longer when you are closer to your target */
  const B = balance(),
    step = (2 * Math.PI) / B.length,
    at = (r, t) => `${(100 + r * Math.sin(t)).toFixed(1)} ${(100 - r * Math.cos(t)).toFixed(1)}`,
    petal = (r, i, g = 0.035) => {
      const p = i * step + g,
        q = (i + 1) * step - g;
      return `M${at(20, p)}L${at(r, p)}A${r} ${r} 0 ${q - p > Math.PI ? 1 : 0} 1 ${at(r, q)}L${at(20, q)}A20 20 0 ${q - p > Math.PI ? 1 : 0} 0 ${at(20, p)}Z`;
    };
  $('#balance').innerHTML = `<svg viewBox="0 0 200 200" role="img" aria-label="Life balance">${B.map(
    ({ t, p }, i) =>
      `<path d="${petal(92, i)}" fill="var(--track)"/>${p ? `<path class="petal" d="${petal(20 + 72 * Math.min(1, p / 100), i)}" fill="var(--${t.id})" style="animation-delay:${i * 90}ms"><title>${esc(t.n)}: ${p}% of target</title></path>` : ''}`,
  ).join(
    '',
  )}</svg><div>${B.map(({ t, p }) => `<div class="obl"><i class="dot" style="background:var(--${t.id})"></i><span class="cutt">${esc(t.n)}</span><b class="num">${p}%</b></div>`).join('')}</div>`;
  /* habits this week */
  const m = wkOf(TODAY) * 7,
    ds = [...Array(7)].map((_, i) => m + i);
  $('#ohab').innerHTML =
    `<div class="ohr sm soft"><span></span>${ds.map((d, i) => `<span>${DN[i][0]}</span>`).join('')}<span></span></div>` +
    S.habits
      .map((h) => {
        const n = ds.filter((d) => d <= TODAY && done(h, d)).length;
        return `<div class="ohr" aria-label="${esc(h.n)}: ${n} of 7 days"><span class="cutt">${esc(h.n)}</span>${ds
          .map(
            (d) =>
              `<i class="${d > TODAY ? 'fut' : ''}" style="${d <= TODAY && done(h, d) ? `background:${esc(h.c)}` : ''}"></i>`,
          )
          .join('')}<b class="num sm">${n}</b></div>`;
      })
      .join('');
  /* energy, last 7 days */
  const en = [...Array(7)].map((_, i) => [TODAY - 6 + i, L(TODAY - 6 + i).e]),
    have = en.filter((x) => x[1] != null);
  $('#oenn').textContent = have.length
    ? Math.round((have.reduce((s, x) => s + x[1] + 1, 0) / have.length / 5) * 100) + '%'
    : '';
  $('#oen').innerHTML = have.length
    ? `<div class="oeb">${en.map(([d, e]) => `<div><span><i data-grow="y" style="height:${e == null ? 3 : (e + 1) * 20}%;${e == null ? 'background:var(--track)' : ''}" title="${e == null ? 'Not logged' : e + 1 + ' of 5'}"></i></span><b class="sm soft">${DN[wd(d)][0]}</b></div>`).join('')}</div>`
    : '<p class="empty">Log your energy in Check in on Today, and the week shows here.</p>';
  /* every week of the year */
  let w = '';
  for (let d = m - Math.floor((m - (a - wd(a))) / 7) * 7; d <= z; d += 7) {
    let c = 0,
      t = 0;
    for (let q = Math.max(d, a); q < d + 7 && q <= Math.min(TODAY, z); q++) {
      c += count(q);
      t += total(q);
    }
    w += `<i class="${d == m ? 'today' : ''}" title="Week of ${fmt(d, { day: 'numeric', month: 'short' })}${t ? ': ' + Math.round((c / t) * 100) + '% of habits' : ''}" ${c ? `style="background:${RAMP[Math.min(4, Math.floor((c / t) * 5))]}"` : ''}></i>`;
  }
  $('#oweeks').innerHTML = w;
  const dl = z - TODAY;
  $('#yl').textContent = many(dl, 'day');
  $('#yln').textContent = `left in ${y}. ${many(lit, 'day')} with lights so far.`;
  $('#ylb').style.width = ((z - a - dl + 1) / (z - a + 1)) * 100 + '%';
  /* money this month */
  const [p, q] = span2(y, date(TODAY).getMonth()),
    inn = inFor(p, q),
    out = spentIn(p, q),
    plan = S.cats.reduce((s, c) => s + (+c.b || 0), 0),
    lim = plan || inn;
  $('#omoney').innerHTML = `<div class="stat3" style="grid-template-columns:repeat(3,1fr)">${[
    [cash(inn), 'money in'],
    [cash(out), 'spent'],
    [(inn < out ? '-' : '') + cash(inn - out), 'left'],
  ]
    .map((x) => `<span><b class="num">${x[0]}</b><span class="soft sm">${x[1]}</span></span>`)
    .join(
      '',
    )}</div><div class="bar"><i style="width:${lim ? Math.min(100, (out / lim) * 100) : 0}%;background:var(--out)"></i></div><p class="soft sm" style="margin-top:8px">${lim ? `${Math.round((out / lim) * 100)}% of ${plan ? 'your budget' : 'money in'} is spent` : 'Add an expense or your pay to begin'}</p>`;
}
/* the titles on each screen say something true about your data */
function drawTitles() {
  const g = S.goals.flatMap((x) => x.s),
    near = S.goals.filter((x) => pct(x) < 100 && x.s.length).sort((p, q) => pct(q) - pct(p))[0];
  title(
    '#gtitle',
    g.length ? `${nfin(g)} of ${many(g.length, 'sub goal')} reached.` : 'Your goals, mapped out.',
    near && pct(near) ? `${near.t} is closest, at ${pct(near)}%.` : '',
  );
  const r = S.roads.find((x) => x.s.some((s) => !s.d));
  title(
    '#rtitle',
    r ? `Next stop: ${r.s.find((s) => !s.d).t}.` : S.roads.length ? 'You reached every stop.' : 'Your roads.',
    r ? r.t : '',
  );
}
