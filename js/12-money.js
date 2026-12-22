/* ---------- money: what comes in, what goes out, and pay ---------- */
let my = date(TODAY).getFullYear(),
  mm = date(TODAY).getMonth(),
  pwk = wkOf(TODAY),
  qcat = '';
const span2 = (y, m) => [idx(y, m, 1), idx(y, m + 1, 1) - 1],
  mName = (y, m, o = { month: 'long' }) => new Date(y, m, 1).toLocaleDateString('en-AU', o),
  cash = (x) => '$' + Math.round(Math.abs(x)).toLocaleString('en-AU'),
  cents = (x) => (Math.abs(x % 1) < 0.005 ? cash(x) : money(x)),
  catOf = (id) => S.cats.find((c) => c.id == id) || S.cats.at(-1),
  spentIn = (a, b, cat) =>
    S.spend
      .filter((x) => x.day >= a && x.day <= b && (!cat || catOf(x.cat).id == cat))
      .reduce((s, x) => s + x.a, 0);
/* one pay run of a job: the full weeks that end on the Sunday before pay day n */
function payRun(j, n) {
  const every = +j.every || 14,
    to = n - 1 - wd(n),
    from = to - every + 1,
    sum = S.events
      .filter((e) => e.kind == 'shift' && e.day >= from && e.day <= to && jobOf(e) == j)
      .map(payFor)
      .reduce((s, p) => ({ h: s.h + p.h, m: s.m + p.m }), { h: 0, m: 0 }),
    key = j.id + ':' + n;
  return { j, n, from, to, key, ...sum, got: S.paid[key] };
}
const nextPay = (j) => {
  const every = +j.every || 14;
  let n = fromIso(j.next);
  while (n < TODAY) n += every;
  while (n - every >= TODAY) n -= every;
  return n;
};
/* pay days of every job between two days. The amount is what you typed in, or the estimate until then */
function payDays(a, b) {
  const out = [];
  for (const j of S.jobs) {
    if (!j.next || !(+j.a > 0)) continue;
    const every = +j.every || 14;
    let n = fromIso(j.next);
    n -= Math.ceil((n - a) / every) * every;
    for (; n <= b; n += every) {
      if (n < a) continue;
      const r = payRun(j, n);
      if (r.m > 0 || r.got != null) out.push({ ...r, a: r.got ?? r.m });
    }
  }
  return out.sort((x, y) => x.n - y.n);
}
const inFor = (a, b) =>
  payDays(a, b).reduce((s, r) => s + r.a, 0) +
  S.income.filter((x) => x.day >= a && x.day <= b).reduce((s, x) => s + x.a, 0);
/* '$12.50 lunch', 'groceries $80 yesterday': any line with a dollar sign is an expense */
function parseSpend(line) {
  const m = line.match(/\$\s?(\d[\d,]*(?:\.\d{1,2})?)/);
  if (!m) return null;
  const a = +m[1].replaceAll(',', '');
  if (!(a > 0)) return null;
  let rest = line.replace(m[0], ' '),
    day = null;
  if (/\byesterday\b/i.test(rest)) {
    day = TODAY - 1;
    rest = rest.replace(/\byesterday\b/i, ' ');
  }
  const p = parse(rest);
  day ??= p.day == null ? TODAY : p.day > TODAY ? p.day - 7 : p.day;
  const t =
    p.t == 'Untitled'
      ? 'Expense'
      : p.t.replace(/^(on|for|spent)\s+/i, '').replace(/^./, (c) => c.toUpperCase());
  return { a, t, day, cat: guessCat(t) };
}
const WORDS = {
  food: /grocer|coffee|lunch|dinner|breakfast|food|coles|woolworths|aldi|pizza|burger|cafe|restaurant|snack|takeaway/i,
  home: /rent|power|electric|gas|water|internet|phone|insurance|mortgage/i,
  move: /bus|train|fuel|petrol|uber|taxi|parking|rego|car|flight|light rail/i,
  fun: /movie|game|netflix|spotify|concert|party|drinks|bar|gift/i,
  health: /gym|doctor|dentist|pharmacy|chemist|protein|physio/i,
  study: /book|course|uni|tuition|textbook|laptop/i,
};
/* the same name as last time wins, then the words */
function guessCat(t) {
  const same = S.spend.findLast((x) => x.t.toLowerCase() == t.toLowerCase());
  if (same) return catOf(same.cat).id;
  const own = S.cats.find((c) => t.toLowerCase().includes(c.n.toLowerCase())),
    w = Object.keys(WORDS).find((k) => WORDS[k].test(t) && S.cats.some((c) => c.id == k));
  return own ? own.id : w || S.cats.at(-1).id;
}
const EVERY = { w: 'Every week', f: 'Every 2 weeks', m: 'Every month', y: 'Every year' };
function billAfter(b) {
  if (b.every == 'w') return b.next + 7;
  if (b.every == 'f') return b.next + 14;
  const d = date(b.next),
    y = d.getFullYear() + (b.every == 'y'),
    m = d.getMonth() + (b.every == 'm'),
    last = new Date(y, m + 1, 0).getDate();
  return idx(y, m, Math.min(b.d || d.getDate(), last));
}
const inDays = (n) =>
  n < 0 ? `${-n} ${n == -1 ? 'day' : 'days'} late` : n == 0 ? 'today' : n == 1 ? 'tomorrow' : `in ${n} days`;

function drawMoney() {
  const [a, b] = span2(my, mm),
    pays = payDays(a, b),
    extra = S.income.filter((x) => x.day >= a && x.day <= b),
    got = inFor(a, b),
    out = spentIn(a, b),
    left = got - out,
    plan = S.cats.reduce((s, c) => s + (+c.b || 0), 0),
    toCome = pays.filter((r) => r.got == null).reduce((s, r) => s + r.a, 0),
    next = jobs()
      .filter((j) => j.next && +j.a)
      .map((j) => payRun(j, nextPay(j)))
      .sort((x, y) => x.n - y.n)[0],
    name = mName(my, mm),
    pd = next && next.n - TODAY;
  $('#mtitle').innerHTML =
    (got || out
      ? `${cash(left)} ${left < 0 ? 'over' : 'left'} in ${name}.`
      : `Nothing added for ${name} yet.`) +
    (next ? ` <span class="soft">Pay day ${pd == 0 ? 'is ' : ''}${inDays(pd)}.</span>` : '');
  $('#mnow').hidden = my == date(TODAY).getFullYear() && mm == date(TODAY).getMonth();
  $('#mtiles').innerHTML = [
    [
      'Money in',
      cash(got),
      toCome
        ? `${cash(toCome)} is an estimate, before tax`
        : got
          ? 'All confirmed by you'
          : 'From your shifts and other income',
      'var(--in)',
    ],
    ['Spent', cash(out), plan ? `of ${cash(plan)} planned` : 'Set a budget to compare', 'var(--out)'],
    [
      'Left',
      (left < 0 ? '-' : '') + cash(left),
      left < 0 ? 'More went out than came in' : 'Money in, less what you spent',
      '',
    ],
    [
      'Next pay',
      next ? cash(next.m) : '$0',
      next
        ? `${next.j.n}, ${fmt(next.n, { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')}`
        : 'Add your pay day in the pay tracker',
      '',
    ],
  ]
    .map(
      (t) =>
        `<section class="c tile"><span class="soft">${t[3] ? `<i class="dot" style="background:${t[3]};margin-right:8px"></i>` : ''}${t[0]}</span><b class="num big1">${t[1]}</b><span class="soft sm">${esc(t[2])}</span></section>`,
    )
    .join('');
  /* where it goes */
  const C = 2 * Math.PI * 70,
    by = S.cats.map((c) => ({ c, x: spentIn(a, b, c.id) })),
    big = by.filter((q) => q.x > 0).sort((p, q) => q.x - p.x);
  let at = 0;
  $('#mdonut').innerHTML =
    `<svg viewBox="0 0 180 180" role="img" aria-label="Spending by category"><circle cx="90" cy="90" r="70" fill="none" stroke="var(--track)" stroke-width="20"/>${big
      .map((q) => {
        const w = (q.x / out) * C,
          o = `<circle cx="90" cy="90" r="70" fill="none" stroke="${esc(q.c.c)}" stroke-width="20" stroke-dasharray="${Math.max(1.5, w - (big.length > 1 ? 3 : 0))} ${C}" transform="rotate(${(at / C) * 360 - 90} 90 90)"><title>${esc(q.c.n)}: ${cents(q.x)}</title></circle>`;
        at += w;
        return o;
      })
      .join('')}</svg><div><b class="num">${cash(out)}</b><span class="soft sm">spent</span></div>`;
  $('#mcats').innerHTML =
    by
      .filter((q) => q.x || +q.c.b)
      .sort((p, q) => q.x - p.x)
      .map(({ c, x }) => {
        const lim = +c.b || 0,
          over = lim && x > lim;
        return `<div class="mcat"><i class="dot" style="background:${esc(c.c)}"></i><span class="cutt">${esc(c.n)}</span><span class="num sm">${cents(x)}${lim ? `<span class="soft"> of ${cash(lim)}</span>` : ''}</span><div class="bar"><i style="width:${lim ? Math.min(100, (x / lim) * 100) : out ? (x / out) * 100 : 0}%;background:${esc(c.c)}"></i></div>${over ? `<span class="over sm">${cents(x - lim)} over</span>` : ''}</div>`;
      })
      .join('') || '<p class="empty">Add an expense, or set a budget for each category.</p>';
  /* add and list */
  if (!S.cats.some((c) => c.id == qcat)) qcat = S.cats[0].id;
  $('#mchips').innerHTML = S.cats
    .map(
      (c) =>
        `<button type="button" data-c="${c.id}" aria-pressed="${c.id == qcat}"><i class="dot" style="background:${esc(c.c)};margin-right:6px"></i>${esc(c.n)}</button>`,
    )
    .join('');
  const list = S.spend.filter((x) => x.day >= a && x.day <= b).sort((x, y) => y.day - x.day || y.id - x.id);
  let was = null;
  $('#mlist').innerHTML =
    list
      .map((x) => {
        const head =
          x.day == was
            ? ''
            : `<h3 class="mday"><span>${x.day == TODAY ? 'Today' : x.day == TODAY - 1 ? 'Yesterday' : fmt(x.day, { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')}</span><span class="soft num">${cents(spentIn(x.day, x.day))}</span></h3>`;
        was = x.day;
        return `${head}<button class="mrow" data-id="${x.id}" aria-label="Edit ${esc(x.t)}"><i class="dot" style="background:${esc(catOf(x.cat).c)}"></i><span><span>${esc(x.t)}</span><br><span class="soft sm">${esc(catOf(x.cat).n)}</span></span><b class="num">${cents(x.a)}</b></button>`;
      })
      .join('') ||
    `<p class="empty">No expenses in ${name}. Add one above, or type “$12 lunch” in Clear your head.</p>`;
  $('#mcount').textContent = list.length ? `${list.length} in ${name}` : '';
  /* bills */
  $('#mbills').innerHTML =
    [...S.bills]
      .sort((x, y) => x.next - y.next)
      .map((x) => {
        const n = x.next - TODAY;
        return `<div class="mbill"><span class="d sm ${n <= 3 ? 'soon' : ''}"><b>${date(x.next).getDate()}</b>${fmt(x.next, { month: 'short' })}</span><span><b>${esc(x.t)}</b><br><span class="soft sm">${cents(x.a)}, ${EVERY[x.every].toLowerCase()}. Due ${inDays(n)}</span></span><span class="row" style="gap:6px"><button class="btn" data-pay="${x.id}">Paid</button><button class="lnk" data-id="${x.id}">Edit</button></span></div>`;
      })
      .join('') || '<p class="empty">Add rent, phone or subscriptions, and see them before they are due.</p>';
  /* six months */
  const six = [...Array(6)].map((_, i) => {
      const d = new Date(my, mm - 5 + i, 1),
        [p, q] = span2(d.getFullYear(), d.getMonth());
      return { l: d.toLocaleDateString('en-AU', { month: 'short' }), i: inFor(p, q), o: spentIn(p, q) };
    }),
    top = Math.max(1, ...six.flatMap((s) => [s.i, s.o]));
  $('#msix').innerHTML = `<div class="six">${six
    .map(
      (s) =>
        `<div title="${s.l}: ${cash(s.i)} in, ${cash(s.o)} spent" role="img" aria-label="${s.l}: ${cash(s.i)} in, ${cash(s.o)} spent"><span class="pairb"><i data-grow="y" style="height:${(s.i / top) * 100}%;background:var(--in)"></i><i data-grow="y" style="height:${(s.o / top) * 100}%;background:var(--out)"></i></span><b class="sm">${s.l}</b><span class="soft sm num">${s.i || s.o ? (s.i - s.o < 0 ? '-' : '+') + cash(s.i - s.o) : ''}</span></div>`,
    )
    .join('')}</div>`;
  /* money in */
  $('#min').innerHTML =
    pays
      .map(
        (r) =>
          `<div class="two"><span>${esc(r.j.n)}<br><span class="soft sm">${fmt(r.n, { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')}, ${r.got != null ? 'confirmed' : `estimate from ${n1(r.h)} paid hours`}</span></span><span class="row"><b class="num">${cents(r.a)}</b><button class="lnk" data-key="${r.key}">${r.got != null ? 'Edit' : r.n <= TODAY ? 'What did you get?' : 'Change'}</button></span></div>`,
      )
      .join('') +
      extra
        .map(
          (x) =>
            `<div class="two"><span>${esc(x.t)}<br><span class="soft sm">${fmt(x.day, { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')}</span></span><span class="row"><b class="num">${cents(x.a)}</b><button class="lnk" data-id="${x.id}">Edit</button></span></div>`,
        )
        .join('') ||
    '<p class="empty">Pay from your shifts shows here by itself. Add anything else, like a refund.</p>';
  drawPay();
}
const amount = (v) => Math.round((+v || 0) * 100) / 100;
function editSpend(x) {
  ask(
    'Edit expense',
    [
      {
        pair: [
          { k: 'a', l: 'Amount', type: 'number', v: x.a, a: 'step="0.01" min="0.01" required' },
          { k: 'd', l: 'Date', type: 'date', v: iso(x.day), a: 'required' },
        ],
      },
      { k: 't', l: 'What was it?', v: x.t, a: 'maxlength="50"' },
      { k: 'c', l: 'Category', type: 'select', v: catOf(x.cat).id, o: S.cats.map((c) => [c.id, c.n]) },
    ],
    (v) => {
      if (!(amount(v.a) > 0) || !v.d) return 'Add an amount and a date.';
      Object.assign(x, { a: amount(v.a), t: v.t || catOf(v.c).n, cat: v.c, day: fromIso(v.d) });
      all();
    },
    [['Delete', () => drop('spend', (q) => q === x)]],
  );
}
function editIncome(x) {
  ask(
    x ? 'Edit money in' : 'Add money in',
    [
      {
        k: 't',
        l: 'What is it?',
        v: x?.t || '',
        a: 'required maxlength="40" placeholder="Like Refund or Gift"',
      },
      {
        pair: [
          { k: 'a', l: 'Amount', type: 'number', v: x?.a || '', a: 'step="0.01" min="0.01" required' },
          { k: 'd', l: 'Date', type: 'date', v: iso(x ? x.day : TODAY), a: 'required' },
        ],
      },
    ],
    (v) => {
      if (!v.t || !(amount(v.a) > 0) || !v.d) return 'Add a name, an amount and a date.';
      const o = { t: v.t, a: amount(v.a), day: fromIso(v.d) };
      x ? Object.assign(x, o) : S.income.push({ id: nid(), ...o });
      all();
    },
    x ? [['Delete', () => drop('income', (q) => q === x)]] : [],
  );
}
function editPaid(key) {
  const [jid, n] = key.split(':'),
    j = S.jobs.find((x) => x.id == jid),
    r = payRun(j, +n);
  ask(
    `Pay from ${j.n}`,
    [
      {
        html: `<p class="soft sm" style="margin-bottom:12px">The estimate is ${money(r.m)} before tax. Type what arrived in your bank, and Money uses that.</p>`,
      },
      { k: 'a', l: 'What you got', type: 'number', v: r.got ?? '', a: 'step="0.01" min="0"' },
    ],
    (v) => {
      if (v.a === '') delete S.paid[key];
      else S.paid[key] = amount(v.a);
      all();
    },
  );
}
function editBill(x) {
  ask(
    x ? 'Edit bill' : 'Add a bill or subscription',
    [
      { k: 't', l: 'Name', v: x?.t || '', a: 'required maxlength="40" placeholder="Like Rent or Spotify"' },
      {
        pair: [
          { k: 'a', l: 'Amount', type: 'number', v: x?.a || '', a: 'step="0.01" min="0.01" required' },
          { k: 'e', l: 'How often', type: 'select', v: x?.every || 'm', o: Object.entries(EVERY) },
        ],
      },
      {
        pair: [
          { k: 'd', l: 'Next due date', type: 'date', v: iso(x ? x.next : TODAY), a: 'required' },
          {
            k: 'c',
            l: 'Category',
            type: 'select',
            v: x?.cat || (S.cats.some((c) => c.id == 'home') ? 'home' : S.cats[0].id),
            o: S.cats.map((c) => [c.id, c.n]),
          },
        ],
      },
    ],
    (v) => {
      if (!v.t || !(amount(v.a) > 0) || !v.d) return 'Add a name, an amount and a date.';
      const o = { t: v.t, a: amount(v.a), every: v.e, cat: v.c, next: fromIso(v.d), d: +v.d.slice(-2) };
      x ? Object.assign(x, o) : S.bills.push({ id: nid(), ...o });
      all();
    },
    x ? [['Delete', () => drop('bills', (q) => q === x)]] : [],
  );
}
const CATC = [
  '#338ced',
  '#e76624',
  '#00a888',
  '#d28e05',
  '#e24d8b',
  '#0aac23',
  '#9887ef',
  '#eb6263',
  '#7f8aa8',
  '#5bb7c9',
];
function editBudget() {
  const rows = S.cats.map((c) => ({ ...c }));
  ask(
    'Budget for each month',
    [
      {
        html: '<p class="soft sm" style="margin-bottom:12px">Choose a colour, a name and how much you want to spend in a month. Leave the amount empty for no limit.</p><div id="bg2"></div><button type="button" class="lnk" id="bga" style="margin:4px 0 16px">Add a category</button>',
      },
    ],
    () => {
      if (rows.some((c) => !c.n.trim())) return 'Every category needs a name.';
      if (new Set(rows.map((c) => c.n.trim().toLowerCase())).size < rows.length)
        return 'Give each category a different name.';
      S.cats = rows.map((c) => ({
        id: c.id || 'c' + nid(),
        n: c.n.trim(),
        c: c.c,
        b: Math.max(0, amount(c.b)) || '',
      }));
      const last = S.cats.at(-1).id;
      for (const x of [...S.spend, ...S.bills]) if (!S.cats.some((c) => c.id == x.cat)) x.cat = last;
      all();
    },
  );
  const draw = () => {
    $('#bg2').innerHTML = rows
      .map(
        (c, i) =>
          `<div class="tyr" data-i="${i}" style="grid-template-columns:44px 1fr 96px 34px"><input type="color" data-f="c" value="${esc(c.c)}" aria-label="Colour of category ${i + 1}"><input type="text" data-f="n" value="${esc(c.n)}" maxlength="20" placeholder="Name" aria-label="Name of category ${i + 1}"><input type="number" data-f="b" value="${c.b}" min="0" step="1" placeholder="$" aria-label="Monthly budget for category ${i + 1}">${i == rows.length - 1 ? '<span></span>' : `<button type="button" class="x" aria-label="Remove category ${i + 1}">&times;</button>`}</div>`,
      )
      .join('');
    $('#bga').hidden = rows.length >= 10;
  };
  draw();
  $('#bg2').oninput = (e) => (rows[e.target.closest('.tyr').dataset.i][e.target.dataset.f] = e.target.value);
  $('#bg2').onclick = (e) => {
    const b = e.target.closest('.x');
    if (!b) return;
    const [c] = rows.splice(+b.closest('.tyr').dataset.i, 1);
    draw();
    if (S.spend.some((x) => x.cat == c.id))
      $('#de').textContent = `When you save, ${c.n} expenses move to ${rows.at(-1).n}.`;
  };
  $('#bga').onclick = () => {
    rows.splice(-1, 0, { id: '', n: '', c: CATC.find((c) => !rows.some((r) => r.c == c)) || CATC[0], b: '' });
    draw();
    $(`#bg2 [data-i="${rows.length - 2}"] [data-f=n]`).focus();
  };
}
const byId = (l, id) => S[l].find((x) => x.id == id);
$('#madd').onsubmit = (e) => {
  e.preventDefault();
  const f = e.target.elements,
    a = amount(f.a.value),
    t = f.t.value.trim();
  if (!(a > 0)) return f.a.focus();
  S.spend.push({
    id: nid(),
    a,
    t: t || catOf(qcat).n,
    cat: qcat,
    day: f.d.value ? fromIso(f.d.value) : TODAY,
  });
  f.a.value = f.t.value = '';
  all();
  f.a.focus();
};
/* the category follows the words until you choose one yourself */
$('#madd').elements.t.oninput = (e) => {
  const t = e.target.value.trim(),
    g = t && guessCat(t);
  if (g && g != S.cats.at(-1).id && g != qcat) {
    qcat = g;
    $$('#mchips button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.c == g));
  }
};
$('#madd').elements.d.value = iso(TODAY);
$('#mchips').onclick = (e) => {
  const b = e.target.closest('[data-c]');
  if (!b) return;
  qcat = b.dataset.c;
  $$('#mchips button').forEach((x) => x.setAttribute('aria-pressed', x == b));
};
$('#mlist').onclick = (e) => {
  const b = e.target.closest('[data-id]');
  if (b) editSpend(byId('spend', b.dataset.id));
};
$('#mbudget').onclick = editBudget;
$('#mbilladd').onclick = () => editBill();
$('#mbills').onclick = (e) => {
  const p = e.target.closest('[data-pay]'),
    b = e.target.closest('[data-id]');
  if (b) editBill(byId('bills', b.dataset.id));
  if (!p) return;
  const x = byId('bills', p.dataset.pay),
    was = x.next,
    s = { id: nid(), a: x.a, t: x.t, cat: x.cat, day: TODAY };
  burst(p.getBoundingClientRect(), '#9df0d0');
  S.spend.push(s);
  x.next = billAfter(x);
  all();
  toast(`${x.t} paid. ${cents(x.a)} added to your expenses.`, () => {
    S.spend = S.spend.filter((q) => q !== s);
    x.next = was;
  });
};
$('#minadd').onclick = () => editIncome();
$('#min').onclick = (e) => {
  const k = e.target.closest('[data-key]'),
    b = e.target.closest('[data-id]');
  if (k) editPaid(k.dataset.key);
  else if (b) editIncome(byId('income', b.dataset.id));
};
const month = (n) => {
  const d = new Date(my, mm + n, 1);
  my = d.getFullYear();
  mm = d.getMonth();
  drawMoney();
  arrive();
};
$('#mprev').onclick = () => month(-1);
$('#mnext').onclick = () => month(1);
$('#mnow').onclick = () => {
  my = date(TODAY).getFullYear();
  mm = date(TODAY).getMonth();
  month(0);
};
