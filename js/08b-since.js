/* ---------- days since: things a person wants to stop. A slip starts a new count, and the best one is kept ---------- */
const MARKS = [1, 3, 7, 14, 30, 60, 90, 180, 365],
  sinceDays = (x) => Math.max(0, TODAY - x.from),
  sinceBest = (x) => Math.max(x.best || 0, sinceDays(x));
function drawSince() {
  $('#since').innerHTML =
    S.since
      .map((x) => {
        const n = sinceDays(x),
          b = sinceBest(x),
          g = MARKS.find((m) => m > n) || (Math.floor(n / 365) + 1) * 365,
          C = 2 * Math.PI * 50;
        return `<div class="sn"><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="none" stroke="var(--track)" stroke-width="9"/>${n ? `<circle cx="60" cy="60" r="50" fill="none" stroke="var(--gold)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(C * n) / g} ${C}" transform="rotate(-90 60 60)"/>` : ''}</svg><div><b class="num">${n}</b><span class="soft sm">${n == 1 ? 'day' : 'days'}</span></div></div><div><b>${esc(x.t)}</b><p class="soft sm">${n ? `${many(g - n, 'day')} to reach ${g}` : 'Day one starts now'}</p><p class="soft sm">${b > n ? `Your best is ${many(b, 'day')}` : n > 1 ? 'This is your best so far' : ''}</p><span class="row"><button class="btn" data-slip="${x.id}" aria-label="I slipped on ${esc(x.t)}">I slipped</button><button class="lnk" data-id="${x.id}" aria-label="Edit ${esc(x.t)}">Edit</button></span></div></div>`;
      })
      .join('') ||
    '<p class="empty">Something you want to do less, like fast food or late scrolling? Add it, and watch the days grow.</p>';
}
function editSince(x) {
  ask(
    x ? 'Edit' : 'What do you want to stop?',
    [
      { k: 't', l: 'Name', v: x?.t || '', a: 'maxlength="30" placeholder="Like Fast food"' },
      {
        k: 'd',
        l: 'The last time it happened',
        type: 'date',
        v: iso(x ? x.from : TODAY),
        a: `max="${iso(TODAY)}" required`,
      },
    ],
    (v) => {
      if (!v.t) return 'Give it a name.';
      if (!v.d || fromIso(v.d) > TODAY) return 'Choose today or a day before it.';
      const o = { t: v.t, from: fromIso(v.d) };
      if (x) Object.assign(x, o);
      else S.since.push({ id: nid(), ...o, best: 0, slips: 0 });
      all();
    },
    x ? [['Delete', () => drop('since', (q) => q === x)]] : [],
  );
}
$('#sinceadd').onclick = () => editSince();
$('#since').onclick = (e) => {
  const s = e.target.closest('[data-slip]'),
    b = e.target.closest('[data-id]');
  if (b) editSince(S.since.find((x) => x.id == b.dataset.id));
  if (!s) return;
  const x = S.since.find((x) => x.id == s.dataset.slip),
    was = { ...x },
    n = sinceDays(x);
  Object.assign(x, { best: sinceBest(x), from: TODAY, slips: (x.slips || 0) + 1 });
  all();
  toast(
    n > 1
      ? `You still did ${n} days, and they count. A new count starts today.`
      : 'That is okay. A new count starts today.',
    () => Object.assign(x, was),
  );
};
