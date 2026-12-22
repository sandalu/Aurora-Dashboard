/* ---------- days are counted from Monday 21 December 2026 ---------- */
const idx = (y, m, d) => Math.round((Date.UTC(y, m, d) - Date.UTC(2026, 11, 21)) / 864e5),
  date = (i) => new Date(2026, 11, 21 + i);
const iso = (i) => {
    const d = date(i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },
  fromIso = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return idx(y, m - 1, d);
  };
const today = () => {
  const n = new Date();
  return idx(n.getFullYear(), n.getMonth(), n.getDate());
};
const TODAY = today(),
  DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  wd = (i) => ((i % 7) + 7) % 7,
  wkOf = (i) => Math.floor(i / 7),
  nowH = () => {
    const n = new Date();
    return n.getHours() + n.getMinutes() / 60;
  };
const fmt = (i, o) => date(i).toLocaleDateString('en-AU', o),
  long = (i) => fmt(i, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
const clock = (h) => {
  const m = Math.round(h * 60),
    H = Math.floor(m / 60),
    M = m % 60;
  return (H % 12 || 12) + (M ? ':' + String(M).padStart(2, '0') : '') + (H % 24 < 12 ? 'am' : 'pm');
};
const hhmm = (h) =>
    `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`,
  unhm = (s) => {
    const [a, b] = s.split(':').map(Number);
    return a + b / 60;
  };
const len = (d) => {
  const m0 = Math.round(d * 60),
    h = Math.floor(m0 / 60),
    m = m0 % 60;
  return [h ? h + (h > 1 ? ' hours' : ' hour') : '', m ? m + ' min' : ''].filter(Boolean).join(' ');
};
