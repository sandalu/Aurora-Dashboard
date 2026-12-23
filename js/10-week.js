/* ---------- week ---------- */
let wk = wkOf(TODAY),
  vd = wd(TODAY); // the day a phone shows. Wide screens show all 7
const span = () => (phone() ? 1 : 7),
  day0 = () => wk * 7 + (phone() ? vd : 0);
const hrs = (a, b, k) =>
    S.events.filter((e) => live(e) && e.day >= a && e.day <= b && e.kind == k).reduce((s, e) => s + e.dur, 0),
  n1 = (x) => +x.toFixed(2);
let vm = 'week';
/* month view shows the month that holds the middle of the week you are on */
function drawMonth() {
  const mid = date(wk * 7 + 3),
    y = mid.getFullYear(),
    m = mid.getMonth(),
    [a, b] = span2(y, m),
    pays = new Set(payDays(a - 7, b + 7).map((p) => p.n));
  $('#weekname').textContent = mName(y, m, { month: 'long', year: 'numeric' });
  const ev = S.events.filter((e) => live(e) && e.day >= a && e.day <= b),
    due = S.due.filter((d) => d.day >= a && d.day <= b).length;
  title(
    '#wtitle',
    ev.length ? `${many(ev.length, 'plan')} in ${mName(y, m)}.` : `${mName(y, m)} is open.`,
    due ? `${many(due, 'deadline')}.` : '',
  );
  $('#wnow').hidden = TODAY >= a && TODAY <= b;
  let o = DN.map((d) => `<span class="sm soft">${d}</span>`).join('');
  for (let d = a - wd(a); d <= b || wd(d); d++) {
    const l = [
      ...S.due.filter((u) => u.day == d).map((u) => [u.t, '#ffcf7a']),
      ...(pays.has(d) ? [['Pay day', 'var(--in)']] : []),
      ...S.events
        .filter((e) => e.day == d && live(e))
        .sort((p, q) => p.start - q.start)
        .map((e) => [e.title, `var(--${e.kind})`]),
      ...gShow(d).map((p) => [p.title, gCol(p)]),
    ];
    o += `<button class="${d == TODAY ? 'now' : ''} ${d < a || d > b ? 'out' : ''}" data-d="${d}" aria-label="${long(d)}, ${many(l.length, 'thing')}"><b>${date(d).getDate()}</b>${l
      .slice(0, 3)
      .map((x) => `<span class="mev" style="--k:${x[1]}">${esc(x[0])}</span>`)
      .join('')}${l.length > 3 ? `<span class="soft sm">${l.length - 3} more</span>` : ''}</button>`;
  }
  $('#month').innerHTML = o;
}
function drawWeek() {
  const mon = vm == 'month';
  $('#month').hidden = !mon;
  $('.calwrap').hidden = mon;
  $('#mhint').hidden = !mon;
  $('#wcopy').hidden = mon;
  $$('.weekonly').forEach((x) => (x.hidden = mon));
  $$('#wview button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v == vm));
  const ds = [...Array(7)].map((_, i) => wk * 7 + i),
    a = date(ds[0]),
    z = date(ds[6]),
    mo = (d) => d.toLocaleDateString('en-AU', { month: 'long' }),
    cs = phone() ? [ds[vd]] : ds,
    w = 100 / cs.length,
    HH = H1 - H0;
  $('#weekname').textContent =
    a.getMonth() == z.getMonth()
      ? `${a.getDate()} to ${z.getDate()} ${mo(z)}`
      : `${a.getDate()} ${mo(a)} to ${z.getDate()} ${mo(z)}`;
  $('#wnow').hidden = wk == wkOf(TODAY) && (!phone() || vd == wd(TODAY));
  $('#wnow').textContent = phone() ? 'Today' : 'This week';
  $('#days').innerHTML = ds
    .map(
      (d, i) =>
        `<span class="sm ${d == TODAY ? 'now' : ''}" ${phone() ? `role="button" tabindex="0" data-d="${i}" aria-pressed="${i == vd}"` : ''}>${DN[i]}<b>${date(d).getDate()}</b>${sick(d) ? '<em>Sick day</em>' : ''}${S.due
          .filter((u) => u.day == d)
          .map((u) => `<em class="dd" title="${esc(u.t)}">Due: ${esc(u.t)}</em>`)
          .join('')}${gShow(d)
          .filter((p) => p.all || endOf(p) <= H0)
          .map(
            (p) =>
              `<button class="gall" data-ge="${esc(p.id)}" data-gd="${d}" style="--k:${gCol(p)}" title="${esc(p.title)}">${esc(p.title)}</button>`,
          )
          .join('')}</span>`,
    )
    .join('');
  $('#hours').innerHTML = [...Array(HH)]
    .map((_, i) => (i ? `<span style="top:${i * PX}px">${clock(H0 + i)}</span>` : ''))
    .join('');
  $('#cal').style.height = HH * PX + 'px';
  const gv = gTimed(cs[0], cs.at(-1))
      .filter((p) => endOf(p) > H0)
      .map((p) => ({ ...p, gp: p, start: Math.max(H0, p.start), dur: endOf(p) - Math.max(H0, p.start) })),
    vis = [...S.events.filter((e) => e.day >= cs[0] && e.day <= cs.at(-1)), ...gv].sort(
      (x, y) => x.start - y.start,
    ),
    pos = new Map(
      vis.map((e) => {
        const o = vis.filter((x) => x.day == e.day && x.start < e.start + e.dur && e.start < x.start + x.dur);
        return [e, [o.indexOf(e), o.length]];
      }),
    );
  put(
    '#cal',
    cs
      .map((d, i) => `<div class="col ${d == TODAY ? 'now' : ''}" style="left:${i * w}%;width:${w}%"></div>`)
      .join('') +
      vis
        .map((e) => {
          const [i, n] = pos.get(e);
          if (e.gp)
            return `<button class="gev" data-ge="${esc(e.id)}" data-gd="${e.day}" data-k="g${esc(e.id)}_${e.day}" title="${esc(e.title)}, from Google Calendar" style="--k:${gCol(e)};left:calc(${(e.day - cs[0] + i / n) * w}% + 3px);width:calc(${w / n}% - 6px);top:${(e.start - H0) * PX + 1}px;height:${Math.max(e.dur * PX - 2, 20)}px;${e.dur < 1.25 ? 'padding-block:1px' : ''}"><b>${esc(e.title)}</b>${e.dur >= 1 ? clock(e.gp.start) + ' to ' + clock(endOf(e.gp)) : ''}</button>`;
          return `<div class="ev ${e.x ? 'offe' : e.done ? 'done' : ''}" tabindex="0" role="button" data-k="v${e.id}" aria-label="${esc(e.title)}, ${DN[wd(e.day)]} ${clock(e.start)}. Press Enter to edit, arrow keys to move." title="${esc(e.title)}, ${clock(e.start)} to ${clock(e.start + e.dur)}" style="--k:var(--${e.kind});left:calc(${(e.day - cs[0] + i / n) * w}% + 3px);width:calc(${w / n}% - 6px);top:${(e.start - H0) * PX + 1}px;height:${Math.max(e.dur * PX - 2, 20)}px;${e.dur < 1.25 ? 'padding-block:1px' : ''}"><b>${esc(e.title)}</b>${e.x ? WHY[e.x] || 'Cancelled' : e.dur >= 1 ? clock(e.start) + ' to ' + clock(endOf(e)) : ''}<span class="rz"></span></div>`;
        })
        .join('') +
      (cs.includes(TODAY) && nowH() >= H0
        ? `<div class="nowline" style="top:${(nowH() - H0) * PX}px;left:${cs.indexOf(TODAY) * w}%;width:${w}%"></div>`
        : ''),
  );
  $('#legend').innerHTML = S.types
    .map((t) => `<span><i class="dot" style="background:var(--${t.id})"></i>${esc(t.n)}</span>`)
    .join('');
  const T = Object.keys(KIND).map((k) => [k, hrs(ds[0], ds[6], k)]),
    mx = Math.max(1, ...T.map((t) => Math.max(t[1], hoursFor(t[0]))));
  $('#htotal').textContent = n1(T.reduce((s, t) => s + t[1], 0)) + ' hours planned';
  $('#hbars').innerHTML = T.map(
    ([k, h]) =>
      `<div class="hrow" style="grid-template-columns:80px 1fr 120px"><span class="cutt">${esc(KIND[k])}</span><div class="bar"><i style="width:${(h / mx) * 100}%;background:var(--${k})"></i></div><span class="num sm">${n1(h)} of ${hoursFor(k)} h</span></div>`,
  ).join('');
  const sum = S.events
    .filter((e) => e.kind == 'shift' && e.day >= ds[0] && e.day <= ds[6])
    .reduce((t, e) => t + payFor(e).m, 0);
  $('#wpay').hidden = !sum;
  $('#wpay').textContent = `${money(sum)} pay this week`;
  drawReview();
  const work = hrs(ds[0], ds[6], 'shift'),
    plans =
      S.events.filter((e) => live(e) && e.day >= ds[0] && e.day <= ds[6]).length +
      gTimed(ds[0], ds[6]).length,
    dues = S.due.filter((u) => u.day >= ds[0] && u.day <= ds[6]).length;
  title(
    '#wtitle',
    work
      ? `${many(n1(work), 'hour')} of work.`
      : plans
        ? `${many(plans, 'plan')} this week.`
        : 'An open week.',
    dues ? `${many(dues, 'deadline')}.` : work && plans ? `${many(plans, 'plan')} in all.` : '',
  );
  if (mon) drawMonth();
  drawG();
}
const shift = (n) => {
  if (vm == 'month') {
    const d = date(wk * 7 + 3);
    wk = wkOf(idx(d.getFullYear(), d.getMonth() + n, 15));
  } else wk += n;
  drawWeek();
};
$('#wprev').onclick = () => shift(-1);
$('#wnext2').onclick = () => shift(1);
$('#wview').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  vm = b.dataset.v;
  drawWeek();
};
$('#month').onclick = (e) => {
  const b = e.target.closest('[data-d]');
  if (!b) return;
  wk = wkOf(+b.dataset.d);
  vd = wd(+b.dataset.d);
  vm = 'week';
  drawWeek();
};
$('#days').onclick = (e) => {
  const b = !e.target.closest('[data-ge]') && e.target.closest('[data-d]');
  if (b) {
    vd = +b.dataset.d;
    drawWeek();
    $(`#days [data-d="${vd}"]`).focus();
  }
};
$('#days').onkeydown = (e) => {
  if (e.key == 'Enter' || e.key == ' ') {
    e.preventDefault();
    e.target.click();
  }
};
$('#wnow').onclick = () => {
  vd = wd(TODAY);
  wk = wkOf(TODAY);
  drawWeek();
};
$('#evadd').onclick = () =>
  editEvent(
    null,
    phone() ? day0() : wk == wkOf(TODAY) ? TODAY : wk * 7,
    Math.min(22, Math.max(H0, Math.ceil(nowH()))),
  );
$('#wcopy').onclick = () => {
  const a = wk * 7,
    l = S.events
      .filter(
        (e) =>
          e.day >= a - 7 &&
          e.day < a &&
          live(e) &&
          !S.events.some((x) => x.day == e.day + 7 && x.start == e.start && x.title == e.title),
      )
      .sort((x, y) => x.day - y.day || x.start - y.start);
  ask(
    'Copy last week',
    [
      {
        html: l.length
          ? `<p class="soft sm" style="margin-bottom:10px">Untick anything that is different this time. You can change times after.</p>${l.map((e) => `<label style="margin-bottom:8px;color:var(--ink)"><input type="checkbox" name="e${e.id}" checked>${esc(e.title)}<span class="soft">, ${DN[wd(e.day)]} ${clock(e.start)} to ${clock(e.start + (e.pd ?? e.dur))}</span></label>`).join('')}`
          : '<p>There is nothing new to copy from the week before.</p>',
      },
    ],
    (v) => {
      l.forEach((e) => {
        if (v['e' + e.id])
          S.events.push({
            id: nid(),
            day: e.day + 7,
            start: e.start,
            dur: e.pd ?? e.dur,
            title: e.title,
            kind: e.kind,
            done: false,
            sid: 0,
            ...(e.job ? { job: e.job } : {}),
          });
      });
      all();
    },
    [],
    l.length ? 'Copy them' : 'Okay',
  );
};
$('#sickb').onclick = sickDay;
$('#tedit').onclick = editTypes;
/* event types: rename, recolour, set weekly hours, add and remove. Work and the last type always stay */
function editTypes() {
  const rows = S.types.map((t) => ({ ...t })),
    fixed = (t) => t.id == 'shift' || t.id == 'life';
  ask(
    'Event types',
    [
      {
        html: '<p class="soft sm" style="margin-bottom:12px">Choose a colour, a name and how many hours a week you aim for. Work is linked to your pay.</p><div id="ty"></div><button type="button" class="lnk" id="tyadd" style="margin:4px 0 16px">Add a type</button>',
      },
    ],
    () => {
      if (rows.some((t) => !t.n.trim())) return 'Every type needs a name.';
      const names = rows.map((t) => t.n.trim().toLowerCase());
      if (new Set(names).size < names.length) return 'Give each type a different name.';
      for (const t of rows) if (!t.id) t.id = 't' + nid();
      S.types = rows.map((t) => ({ id: t.id, n: t.n.trim(), c: t.c, h: Math.max(0, +t.h || 0) }));
      S.events.forEach((e) => S.types.some((t) => t.id == e.kind) || (e.kind = 'life'));
      all();
    },
  );
  const draw = (focus) => {
    $('#ty').innerHTML = rows
      .map(
        (t, i) =>
          `<div class="tyr" data-i="${i}"><input type="color" data-f="c" value="${t.c}" aria-label="Colour of ${esc(t.n) || 'new type'}"><input type="text" data-f="n" value="${esc(t.n)}" maxlength="20" placeholder="Name" aria-label="Name of type ${i + 1}"><input type="number" data-f="h" value="${t.h}" min="0" max="100" step="0.5" aria-label="Hours a week for ${esc(t.n) || 'new type'}"><span class="soft sm">h</span>${fixed(t) ? '<span></span>' : `<button type="button" class="x" aria-label="Remove ${esc(t.n) || 'new type'}">&times;</button>`}</div>`,
      )
      .join('');
    $('#tyadd').hidden = rows.length >= 8;
    if (focus) $('#ty .tyr:last-child [data-f=n]').focus();
  };
  draw();
  $('#ty').oninput = (e) => (rows[e.target.closest('.tyr').dataset.i][e.target.dataset.f] = e.target.value);
  $('#ty').onclick = (e) => {
    const b = e.target.closest('.x');
    if (!b) return;
    const t = rows.splice(+b.closest('.tyr').dataset.i, 1)[0],
      n = t.id ? S.events.filter((e) => e.kind == t.id).length : 0;
    draw();
    $('#de').textContent = n
      ? `When you save, ${n} ${t.n} ${n == 1 ? 'event moves' : 'events move'} to ${rows.find((t) => t.id == 'life').n}.`
      : '';
  };
  $('#tyadd').onclick = () => {
    const c = ['#9a7be6', '#d65f94', '#3fa7b5', '#8a9a3b', '#c98a2b', '#4a8fe0', '#d9694a', '#1fa27c'];
    rows.splice(rows.length, 0, {
      id: '',
      n: '',
      c: c.find((x) => !rows.some((t) => t.c == x)) || '#8791ad',
      h: 4,
    });
    draw(true);
  };
}
let dg = null;
const cal = $('#cal'),
  fix = (e) => {
    e.day = Math.max(wk * 7, Math.min(wk * 7 + 6, e.day));
    e.start = Math.max(H0, Math.min(H1 - e.dur, e.start));
  };
cal.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.ev');
  if (!el || e.button) return;
  const v = evBy(el.dataset.k.slice(1));
  dg = {
    el,
    v,
    x: e.clientX,
    y: e.clientY,
    d: v.day,
    s: v.start,
    u: v.dur,
    z: !!e.target.closest('.rz'),
    m: false,
  };
  el.setPointerCapture(e.pointerId);
});
cal.addEventListener('pointermove', (e) => {
  if (!dg || (!dg.m && Math.hypot(e.clientX - dg.x, e.clientY - dg.y) < 5)) return;
  dg.m = true;
  dg.el.classList.add('drag');
  if (dg.z) {
    dg.v.dur = Math.max(
      0.25,
      Math.min(H1 - dg.v.start, dg.u + Math.round(((e.clientY - dg.y) / PX) * 4) / 4),
    );
    dg.el.style.height = dg.v.dur * PX - 2 + 'px';
    return;
  }
  if (!phone()) dg.v.day = dg.d + Math.round((e.clientX - dg.x) / (cal.clientWidth / 7));
  dg.v.start = dg.s + Math.round(((e.clientY - dg.y) / PX) * 4) / 4;
  fix(dg.v);
  dg.el.style.left = `calc(${((dg.v.day - day0()) * 100) / span()}% + 3px)`;
  dg.el.style.top = (dg.v.start - H0) * PX + 1 + 'px';
});
cal.addEventListener('pointerup', () => {
  if (!dg) return;
  const d = dg;
  dg = null;
  if (d.m && d.z) {
    const b = endOf(d.v);
    d.v.dur = d.u;
    if (d.v.day <= TODAY) realEnd(d.v, b);
    else {
      d.v.dur = b - d.v.start;
      delete d.v.pd;
    }
    all();
    clash(d.v);
  } else d.m ? all() : editEvent(d.v);
});
cal.addEventListener('pointercancel', () => {
  if (dg) {
    dg.v.day = dg.d;
    dg.v.start = dg.s;
    dg.v.dur = dg.u;
    dg = null;
    drawWeek();
  }
});
cal.addEventListener('click', (e) => {
  if (e.target.closest('.ev, .gev')) return;
  const b = cal.getBoundingClientRect();
  editEvent(
    null,
    day0() + Math.min(span() - 1, Math.floor(((e.clientX - b.left) / b.width) * span())),
    Math.min(23, H0 + Math.floor(((e.clientY - b.top) / PX) * 2) / 2),
  );
});
cal.addEventListener('keydown', (e) => {
  const el = e.target.closest('.ev');
  if (!el) return;
  const v = evBy(el.dataset.k.slice(1)),
    m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -0.25], ArrowDown: [0, 0.25] }[e.key];
  if (e.key == 'Enter') {
    e.preventDefault();
    editEvent(v);
  } else if (m) {
    e.preventDefault();
    v.day += m[0];
    v.start += m[1];
    fix(v);
    all();
  }
});
function payFor(e) {
  if (e.x) return { h: e.ph || 0, m: (e.ph || 0) * jobOf(e).a };
  const j = jobOf(e),
    p = { ...j, b: +j.b || j.a },
    d = wd(e.day);
  let lo = e.dur,
    hi = 0,
    su = 0;
  if (d == 6 && +p.sun) {
    su = e.dur;
    lo = 0;
  } else if (d >= 5) {
    hi = e.dur;
    lo = 0;
  } else {
    hi = Math.max(0, Math.min(e.dur, e.start + e.dur - p.from));
    lo = e.dur - hi;
  }
  let b = e.brk != null ? e.brk / 60 : e.dur >= 5 ? p.brk / 60 : 0;
  const c = Math.min(b, lo);
  lo -= c;
  b -= c;
  const h = Math.min(b, hi);
  hi -= h;
  su -= Math.min(b - h, su);
  return { h: lo + hi + su, m: lo * p.a + hi * p.b + su * p.sun };
}
const money = (x) => '$' + x.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function drawPay() {
  const sh = (a, b) =>
      S.events
        .filter((e) => e.kind == 'shift' && e.day >= a && e.day <= b)
        .sort((x, y) => x.day - y.day || x.start - y.start),
    sum = (l) =>
      l.reduce(
        (s, e) => {
          const p = payFor(e);
          return [s[0] + p.h, s[1] + p.m];
        },
        [0, 0],
      ),
    w = sh(pwk * 7, pwk * 7 + 6),
    t = sum(w),
    many = S.jobs.length > 1,
    sd = (d) => fmt(d, { day: 'numeric', month: 'short' });
  const o =
      jobs()
        .map((j) => {
          const top = `<div class="row" style="justify-content:space-between"><b>${esc(j.n)}</b><button class="lnk" data-job="${j.id}">Edit</button></div>`;
          if (!+j.a)
            return `<div class="job">${top}<p class="empty">Tap Edit to add your hourly rate.</p></div>`;
          if (!j.next)
            return `<div class="job">${top}<p class="empty">Tap Edit and choose your next pay day to start the countdown.</p></div>`;
          const ev = +j.every || 14,
            n = nextPay(j),
            r = payRun(j, n),
            left = n - TODAY;
          return `<div class="job">${top}<div class="big1 num" style="margin-top:4px">${money(r.m)}</div><p style="margin:8px 0 10px">expected on ${long(n)}, from ${n1(r.h)} paid hours between ${sd(r.from)} and ${sd(r.to)}</p><b>${left == 0 ? 'Pay day is today' : left == 1 ? '1 day to pay day' : left + ' days to pay day'}</b><div class="bar" style="margin-top:8px"><i style="width:${((ev - Math.min(ev, left)) / ev) * 100}%"></i></div></div>`;
        })
        .join('') || '<p class="empty">Add a job to track its pay.</p>',
    past = S.jobs.filter((j) => j.off);
  $('#pay').innerHTML =
    o +
    `<div class="two"><span class="row" style="gap:4px"><button class="x" data-pw="-1" aria-label="Previous week">&lsaquo;</button><b>${pwk == wkOf(TODAY) ? 'This week' : `Week of ${sd(pwk * 7)}`}, ${n1(t[0])} paid hours</b><button class="x" data-pw="1" aria-label="Next week">&rsaquo;</button></span><b class="num">${money(t[1])}</b></div>` +
    (w
      .map(
        (e) =>
          `<div class="two"><span>${DN[wd(e.day)]}, ${clock(e.start)} to ${clock(e.start + e.dur)}${many ? `<br><span class="soft sm">${esc(jobOf(e).n)}</span>` : ''}${e.x ? `<br><span class="soft sm">${WHY[e.x] || 'Cancelled'}${e.ph ? ', ' + len(e.ph) + ' still paid' : ''}</span>` : hasPlan(e) ? `<br><span class="soft sm">${extra(e)}</span>` : ''}</span><span class="soft num">${money(payFor(e).m)}</span></div>`,
      )
      .join('') ||
      '<p class="empty">No shifts in this week. Add them to the calendar with the type Work.</p>') +
    '<p class="soft sm" style="margin-top:8px">Before tax, as an estimate.</p>' +
    (past.length
      ? `<div class="chips mt"><span class="soft sm" style="align-self:center">Past jobs:</span>${past.map((j) => `<button data-job="${j.id}">${esc(j.n)}</button>`).join('')}</div>`
      : '');
}
function editJob(j) {
  const n = !j,
    p = j || newJob('');
  ask(
    n ? 'Add a job' : 'Edit ' + p.n,
    [
      { k: 'n', l: 'Job name', v: p.n, a: 'required maxlength="24"' },
      {
        pair: [
          { k: 'next', l: 'Next pay day', type: 'date', v: p.next },
          {
            k: 'every',
            l: 'You are paid',
            type: 'select',
            v: +p.every || 14,
            o: [
              [7, 'Every week'],
              [14, 'Every 2 weeks'],
              [28, 'Every 4 weeks'],
            ],
          },
        ],
      },
      {
        pair: [
          { k: 'a', l: 'Normal rate per hour', type: 'number', v: p.a || '', a: 'step="0.01" min="0"' },
          {
            k: 'b',
            l: 'Evening and Saturday, if different',
            type: 'number',
            v: p.b,
            a: 'step="0.01" min="0"',
          },
        ],
      },
      {
        pair: [
          {
            k: 'from',
            l: 'Evening rate starts',
            type: 'select',
            v: +p.from,
            o: [
              [18, '6pm'],
              [19, '7pm'],
              [20, '8pm'],
              [24, 'No evening rate'],
            ],
          },
          { k: 'sun', l: 'Sunday rate, if different', type: 'number', v: p.sun, a: 'step="0.01" min="0"' },
        ],
      },
      {
        k: 'brk',
        l: 'Unpaid break in minutes, for shifts of 5 hours or more',
        type: 'number',
        v: p.brk,
        a: 'min="0" max="120"',
      },
      {
        html: '<p class="soft sm">Pay is counted for full weeks that end on the Sunday before pay day. Check this against a payslip.</p>',
      },
    ],
    (v) => {
      if (!v.n) return 'Give the job a name.';
      if (S.jobs.some((x) => x !== j && x.n.toLowerCase() == v.n.toLowerCase()))
        return 'You already have a job with that name.';
      Object.assign(p, {
        n: v.n,
        next: v.next,
        every: +v.every,
        a: +v.a || 0,
        b: +v.b || '',
        sun: +v.sun || '',
        from: +v.from,
        brk: Math.max(0, +v.brk || 0),
      });
      if (n) S.jobs.push(p);
      all();
    },
    n
      ? []
      : [
          p.off
            ? [
                'I work here again',
                () => {
                  delete p.off;
                  all();
                },
              ]
            : [
                'I left this job',
                () => {
                  p.off = 1;
                  all();
                },
              ],
        ],
  );
}
$('#pedit').onclick = () => editJob();
$('#pay').onclick = (e) => {
  const w = e.target.closest('[data-pw]');
  if (w) {
    pwk += +w.dataset.pw;
    return drawPay();
  }
  const b = e.target.closest('[data-job]');
  b && editJob(S.jobs.find((j) => j.id == b.dataset.job));
};
function drawReview() {
  const a = wk * 7;
  let hb = 0,
    dd = 0,
    ft = 0;
  for (let d = a; d < a + 7; d++) {
    if (d <= TODAY && S.log[d]) {
      hb += count(d);
      dd += total(d);
    }
    ft += (S.log[d] && S.log[d].tow) || 0;
  }
  const gy = S.habits.find((h) => h.a == 'gym');
  let g = 0;
  for (let d = a; d < a + 7; d++) g += gy ? done(gy, d) : 0;
  $('#rvw').textContent = 'For the week on screen';
  $('#rvs').innerHTML = [
    [n1(Object.keys(KIND).reduce((s, k) => s + hrs(a, a + 6, k), 0)), 'hours planned'],
    ...(gy ? [[g, 'gym days']] : []),
    [ft, 'focus towers'],
    [dd ? Math.round((hb / dd) * 100) + '%' : '0%', 'habits done'],
  ]
    .map((x) => `<span><b class="num">${x[0]}</b><span class="soft sm">${x[1]}</span></span>`)
    .join('');
  const r = S.review[wk] || [];
  $$('#rvf textarea').forEach((t, i) => {
    if (document.activeElement != t) t.value = r[i] || '';
  });
}
$('#rvf').oninput = (e) => {
  const r = S.review[wk] || (S.review[wk] = ['', '', '']);
  r[+e.target.dataset.r] = e.target.value;
  save();
};
$('#rvn').onclick = () => {
  wk = wkOf(TODAY) + 1;
  drawWeek();
  scrollTo({ top: 0, behavior: 'smooth' });
};
