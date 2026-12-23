/* ---------- what is left this month, one tap for things you buy often, and a paper receipt ---------- */
/* money in less money spent. With no money in yet, the budget is used in its place */
function leftIn(y, m) {
  const [a, b] = span2(y, m),
    got = inFor(a, b),
    plan = S.cats.reduce((s, c) => s + (+c.b || 0), 0),
    out = spentIn(a, b);
  return { a, b, pot: got || plan, budget: !got && plan > 0, out, left: (got || plan) - out };
}
/* bills that still have to be paid before day b, repeats included */
const billsBy = (b) =>
  S.bills.reduce((s, x) => {
    for (let n = x.next, q = { ...x }; n <= b; n = q.next = billAfter(q)) s += x.a;
    return s;
  }, 0);
/* what you bought most in the last 90 days, with the last price */
function usuals() {
  const l = new Map(),
    own = new Set(S.bills.map((b) => b.t.toLowerCase()));
  for (const x of S.spend) {
    const k = x.t.toLowerCase();
    if (x.day < TODAY - 90 || x.day > TODAY || own.has(k) || k == 'expense') continue;
    const o = l.get(k) || { n: 0, x };
    o.n++;
    if (x.day >= o.x.day) o.x = x;
    l.set(k, o);
  }
  return [...l.values()]
    .sort((p, q) => q.n - p.n || q.x.day - p.x.day)
    .slice(0, 6)
    .map((o) => o.x);
}
let paper = null; // the newest line on the receipt, so a new one can print
function drawLeft() {
  const t = date(TODAY),
    now = my == t.getFullYear() && mm == t.getMonth(),
    q = leftIn(my, mm),
    due = now ? billsBy(q.b) : 0,
    days = q.b - TODAY + 1,
    free = q.left - due,
    use = usuals(),
    calm = [...Array(Math.max(0, Math.min(q.b, TODAY) - q.a + 1))].filter(
      (_, i) => S.log[q.a + i]?.ns && !spentIn(q.a + i, q.a + i),
    ).length,
    quiet = L().ns && !spentIn(TODAY, TODAY);
  $('#lbig').textContent = (q.left < 0 ? '-' : '') + cash(q.left);
  $('#lsay').textContent = !q.pot
    ? 'Add your pay or set a budget, and this shows what you can still spend.'
    : !now
      ? q.left < 0
        ? `more than you had in ${mName(my, mm)}.`
        : `left at the end of ${mName(my, mm)}.`
      : `${q.budget ? 'left of your budget this month' : 'left this month'}. ${
          due ? `${cash(due)} of it is for bills. ` : ''
        }${free > 0 ? `${due ? 'The rest' : 'That'} is about ${cash(free / days)} a day${days > 1 ? ` for ${days} days` : ''}.` : 'Try to spend nothing more, if you can.'}`;
  const part = q.pot ? Math.max(0, Math.min(1, q.left / q.pot)) : 0;
  $('#lbar').innerHTML = `<i style="width:${part * 100}%"></i>`;
  $('#lbar').classList.toggle('low', part < 0.15);
  $('#lchips').hidden = !now;
  put(
    '#lchips',
    use
      .map(
        (x) =>
          `<button data-k="u${x.id}" data-u="${x.id}" aria-label="Add ${esc(x.t)}, ${cents(x.a)}">${esc(x.t)} <b class="num">${cents(x.a).replace('.00', '')}</b></button>`,
      )
      .join('') +
      `<button data-k="ns" data-ns aria-pressed="${!!quiet}" ${spentIn(TODAY, TODAY) ? 'disabled' : ''}>Nothing today</button>`,
  );
  $('#lnote').textContent = !now
    ? ''
    : (use.length ? 'Tap to add it again today.' : 'Things you buy often show here, one tap to add.') +
      (calm ? ` ${many(calm, 'day')} with no spending this month.` : '');
  /* the receipt */
  const l = S.spend.filter((x) => x.day >= q.a && x.day <= q.b).sort((x, y) => y.day - x.day || y.id - x.id),
    top = l[0]?.id,
    isNew = paper != null && top > paper;
  $('#receipt').innerHTML = l.length
    ? `${l
        .slice(0, 5)
        .map(
          (x, i) =>
            `<button data-id="${x.id}" class="${i || !isNew ? '' : 'print'}" aria-label="Edit ${esc(x.t)}, ${cents(x.a)}"><i style="background:${esc(catOf(x.cat).c)}">${esc(x.t[0].toUpperCase())}</i><span class="cutt">${esc(x.t)}</span><b class="num">${cents(x.a)}</b></button>`,
        )
        .join(
          '',
        )}<p><span>${l.length > 5 ? `${many(l.length, 'expense')}` : 'Total'}</span><b class="num">${cents(q.out)}</b></p>`
    : `<p class="none">Nothing spent in ${mName(my, mm)} yet.</p>`;
  paper = Math.max(0, ...S.spend.map((x) => x.id));
}
$('#lchips').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if ('ns' in b.dataset) {
    W().ns = L().ns ? 0 : 1;
    return all();
  }
  const x = S.spend.find((x) => x.id == b.dataset.u),
    n = { id: nid(), a: x.a, t: x.t, day: TODAY, cat: x.cat };
  S.spend.push(n);
  all();
  toast(`${x.t}, ${cents(x.a)} added.`, () => (S.spend = S.spend.filter((q) => q !== n)));
};
$('#receipt').onclick = (e) => {
  const b = e.target.closest('[data-id]');
  if (b) editSpend(S.spend.find((x) => x.id == b.dataset.id));
};
