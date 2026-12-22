/* ---------- year ---------- */
let yr = date(TODAY).getFullYear();
const RAMP = ['var(--r0)', 'var(--r1)', 'var(--r2)', 'var(--r3)', 'var(--r4)'],
  MO = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
function drawYear() {
  $('#yname').textContent = 'Every day of ' + yr;
  let o = '';
  MO.forEach((m, i) => {
    const n = new Date(yr, i + 1, 0).getDate();
    o += `<span>${m.slice(0, 3)}</span>`;
    for (let d = 1; d <= 31; d++) {
      if (d > n) {
        o += '<b></b>';
        continue;
      }
      const x = idx(yr, i, d),
        c = x <= TODAY ? count(x) : 0;
      o += `<i class="${x == TODAY ? 'today' : ''}" data-n="${c}" data-x="${x}" data-m="${i}" data-tip="${d} ${m.slice(0, 3)}${sick(x) ? ': sick day' : x <= TODAY ? `: ${c} of ${total(x)} habits` : ''}" ${c ? `style="background:${RAMP[Math.min(4, Math.floor((c / total(x)) * 4))]}"` : ''}></i>`;
    }
  });
  $('#yeargrid').innerHTML = o;
  const [a, z] = [idx(yr, 0, 1), Math.min(TODAY, idx(yr, 11, 31))];
  let bright = 0,
    sum = 0;
  for (let d = a; d <= z; d++) {
    const c = S.log[d] ? count(d) : 0;
    bright += !!c;
    sum += c;
  }
  title(
    '#ytitle',
    bright ? `${many(bright, 'bright day')} in ${yr}.` : `${yr}, ready to light up.`,
    sum ? `${many(sum, 'habit')} done.` : '',
  );
}
$('#scale').innerHTML =
  'Fewer habits ' + RAMP.map((c) => `<i style="background:${c}"></i>`).join('') + ' More habits';
$('#yprev').onclick = () => {
  yr--;
  drawYear();
};
$('#ynext').onclick = () => {
  yr++;
  drawYear();
};
$('#yeargrid').addEventListener('pointermove', (e) => {
  const t = e.target.dataset.tip,
    b = $('#tip');
  b.hidden = !t;
  if (t) {
    b.textContent = t;
    b.style.left = Math.min(e.clientX + 12, innerWidth - 170) + 'px';
    b.style.top = e.clientY - 38 + 'px';
  }
});
$('#yeargrid').addEventListener('pointerleave', () => ($('#tip').hidden = true));
let rp = null;
$('#replay').onclick = () => {
  const cells = $$('#yeargrid > *').filter((x) => x.tagName != 'SPAN');
  $('#pg').innerHTML = cells.map((x) => (x.tagName == 'B' ? '<b></b>' : '<i></i>')).join('');
  const g = [...$('#pg').children],
    a = cells.map((c, i) => [c, i]).filter(([c]) => c.dataset.x != null && +c.dataset.x <= TODAY),
    f = a.findIndex(([c]) => +c.dataset.n),
    q = f < 0 ? [] : a.slice(f);
  let n = 0,
    sum = 0;
  $('#play').hidden = false;
  $('#pclose').focus();
  clearInterval(rp);
  if (!q.length) {
    $('#pm').textContent = yr;
    $('#ps').textContent = 'No habits logged in this year yet. Finish one and it will light up here.';
    return;
  }
  rp = setInterval(() => {
    if (n >= q.length) {
      clearInterval(rp);
      $('#pm').textContent = yr;
      $('#ps').textContent = `${n} ${n == 1 ? 'day' : 'days'}, ${sum} habits done.`;
      return;
    }
    const [c, i] = q[n++];
    g[i].style.background = c.style.background;
    sum += +c.dataset.n;
    $('#pm').textContent = MO[c.dataset.m];
    $('#ps').textContent = `${n} ${n == 1 ? 'day' : 'days'}, ${sum} habits`;
  }, 75);
};
const pc = () => {
  clearInterval(rp);
  $('#play').hidden = true;
  $('#replay').focus();
};
$('#pclose').onclick = pc;
addEventListener('keydown', (e) => {
  if (e.key == 'Escape' && !$('#play').hidden) pc();
});
