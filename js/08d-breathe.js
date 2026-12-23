/* ---------- breathe for a minute: 4 seconds in, 6 seconds out, 6 times ---------- */
const BIN = 4,
  BOUT = 6,
  BTIMES = 6;
let br = null; // while it runs: when it started, and its timer
$('#flower').innerHTML = [...Array(9)]
  .map(
    (_, i) =>
      `<g transform="rotate(${i * 40} 100 100)"><circle class="pt" cx="100" cy="100" r="34" fill="${['#7ff0cf', '#8fc8ff', '#b9a2ff'][i % 3]}"/></g>`,
  )
  .join('');
function drawBreathe() {
  const n = L().br || 0;
  $('#brn').textContent = n ? many(n, 'minute') + ' today' : '';
  if (br) return;
  $('#breathe').classList.remove('in');
  $('#brword').textContent = 'Start';
  $('#brgo').setAttribute('aria-label', 'Start one minute of breathing');
  $('#brnote').textContent = n ? 'Again, whenever you like.' : 'In for 4 seconds, out for 6.';
  $('#brdots').innerHTML = '<i></i>'.repeat(BTIMES);
}
function stopBreathe(finished) {
  clearInterval(br.timer);
  br = null;
  if (finished) {
    W().br = (L().br || 0) + 1;
    all();
    $('#brnote').textContent = 'That was one minute. Carry on gently.';
  } else drawBreathe();
}
function breath() {
  const s = (Date.now() - br.at) / 1000,
    k = Math.floor(s / (BIN + BOUT)),
    inn = s % (BIN + BOUT) < BIN;
  if (k >= BTIMES) return stopBreathe(true);
  $('#breathe').classList.toggle('in', inn);
  const w = inn ? 'Breathe in' : 'Breathe out';
  if ($('#brword').textContent != w) $('#brword').textContent = w;
  $$('#brdots i').forEach((d, i) => d.classList.toggle('on', i <= k));
}
$('#brgo').onclick = () => {
  if (br) return stopBreathe();
  br = { at: Date.now(), timer: setInterval(breath, 100) };
  $('#brgo').setAttribute('aria-label', 'Stop');
  $('#brnote').textContent = 'Tap the flower to stop.';
  breath();
};
