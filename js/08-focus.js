/* ---------- focus tower ---------- */
let fs = 1500,
  ft = null,
  fend = 0;
$('#tw').innerHTML =
  '<path d="M2 226H102" stroke="var(--ink)" stroke-width="3"/>' +
  [...Array(25)]
    .map((_, i) => {
      const w = i < 9 ? 84 : i < 18 ? 64 : i < 24 ? 44 : 20,
        y = 217 - i * 8.4;
      return `<g class="fl no"><rect x="${52 - w / 2}" y="${y}" width="${w}" height="7.6" rx="1.5" fill="var(--gold)"/>${[...Array(Math.floor(w / 11))].map((_, j) => `<rect x="${52 - w / 2 + 5 + j * 11}" y="${y + 2}" width="5" height="3.4" fill="var(--ground)" opacity=".6"/>`).join('')}</g>`;
    })
    .join('');
function drawF() {
  const n = Math.min(25, Math.floor((1500 - fs) / 60)),
    b = L().tow || 0;
  $('#ftime').textContent =
    `${String(Math.floor(fs / 60)).padStart(2, '0')}:${String(fs % 60).padStart(2, '0')}`;
  $$('#tw .fl').forEach((f, i) => f.classList.toggle('no', i >= n));
  $('#fnote').textContent = !fs
    ? 'Tower finished. Take a 5 minute break.'
    : `Floor ${n} of 25. ${b} ${b == 1 ? 'tower' : 'towers'} finished today.`;
  $('#fgo').textContent = ft ? 'Pause' : fs < 1500 && fs ? 'Continue' : 'Start focus';
  document.title = ft ? $('#ftime').textContent + ' focus' : 'Aurora';
}
const stopF = () => {
  clearInterval(ft);
  ft = null;
};
$('#fgo').onclick = () => {
  if (ft) stopF();
  else {
    if (!fs) fs = 1500;
    fend = Date.now() + fs * 1000;
    ft = setInterval(() => {
      fs = Math.max(0, Math.round((fend - Date.now()) / 1000));
      if (!fs) {
        stopF();
        W().tow = (L().tow || 0) + 1;
        save();
      }
      drawF();
    }, 500);
  }
  drawF();
};
$('#freset').onclick = () => {
  stopF();
  fs = 1500;
  drawF();
};
