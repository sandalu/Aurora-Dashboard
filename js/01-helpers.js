const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function put(sel, html) {
  const el = $(sel),
    a = document.activeElement,
    k = a && el.contains(a) && a.dataset.k;
  el.innerHTML = html;
  if (k) {
    const n = el.querySelector(`[data-k="${CSS.escape(k)}"]`);
    n && n.focus({ preventScroll: true });
  }
}
const phone = () => matchMedia('(max-width: 760px)').matches;
const rand = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
