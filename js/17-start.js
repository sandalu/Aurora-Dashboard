/* ---------- navigation ---------- */
const ic = (p) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const SC = [
  [
    'today',
    'Today',
    '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  ],
  [
    'overview',
    'Overview',
    '<rect x="4" y="4" width="7" height="9" rx="2"/><rect x="13" y="4" width="7" height="5" rx="2"/><rect x="13" y="11" width="7" height="9" rx="2"/><rect x="4" y="15" width="7" height="5" rx="2"/>',
  ],
  ['week', 'Week', '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>'],
  [
    'goals',
    'Goals',
    '<circle cx="12" cy="12" r="3.5"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="17" cy="19" r="2"/><path d="M6.5 6.5l3 3M17.3 7.2l-2.6 2.4M16 17.3l-2.2-2.6"/>',
  ],
  ['money', 'Money', '<rect x="3.5" y="6" width="17" height="13" rx="3"/><path d="M3.5 10h17M15 14.5h2"/>'],
  ['roads', 'Roads', '<path d="M8 21L10.5 3M16 21L13.5 3M12 5v2M12 11v2M12 17v2"/>'],
  [
    'year',
    'Year',
    '<path d="M5 5h3v3H5zM10.5 5h3v3h-3zM16 5h3v3h-3zM5 10.5h3v3H5zM10.5 10.5h3v3h-3zM16 10.5h3v3h-3zM5 16h3v3H5zM10.5 16h3v3h-3z"/>',
  ],
];
$('.nav').innerHTML =
  `<span class="logo">${MARK}</span><span class="navhi" aria-hidden="true"></span>` +
  SC.map((s) => `<button data-go="${s[0]}">${ic(s[2])}${s[1]}</button>`).join('') +
  `<button id="set">${ic('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>')}Settings</button>`;
$('#set').onclick = settings;
function go(s) {
  if (em) mode(false);
  if (s == 'overview') drawOverview();
  drawTitles();
  SC.forEach((x) => ($('#' + x[0]).hidden = x[0] != s));
  $$('.nav [data-go]').forEach((b) =>
    b.dataset.go == s ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'),
  );
  if (s == 'year') runTree();
  scrollTo(0, 0);
  slideNav();
  if (!$('#open')) arrive();
}
/* the light behind the open screen's button slides to it */
function slideNav() {
  const b = $('.nav [aria-current]'),
    h = $('.navhi');
  if (!b) return;
  h.style.cssText = `width:${b.offsetWidth}px;height:${b.offsetHeight}px;transform:translate(${b.offsetLeft}px,${b.offsetTop}px)`;
}
addEventListener('resize', slideNav);
addEventListener('scroll', () => document.body.style.setProperty('--sc', Math.min(1, scrollY / 1600)), {
  passive: true,
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]');
  b && go(b.dataset.go);
});
function drawNav() {
  for (const k in S.show) $(`.nav [data-go=${k}]`).hidden = !S.show[k];
}
function all() {
  save();
  syncTypes();
  drawNav();
  drawHabits();
  drawCards();
  drawToday();
  drawTodo();
  drawWater();
  drawSleep();
  drawGym();
  drawMood();
  drawDue();
  drawLines();
  drawSince();
  drawFocusLine();
  drawBreathe();
  drawWeek();
  drawGoals();
  drawMoney();
  drawYear();
  drawTree();
  drawRoads();
  drawOverview();
  drawVision();
  drawBack();
  drawTitles();
}
wear(S.theme);
art();
drawLand();
all();
drawGrades();
drawRoads();
drawF();
drawSky();
getWx();
go('today');
setInterval(getWx, 1800000);
startVision();
if (gLive()) gSync(true);
opening(() => {
  slideNav();
  if (!raw) welcome();
});
const tickOver = () => {
  if (today() != TODAY) {
    if (!ft && !$('#dlg').open) location.reload();
  } else {
    if (S.theme == 'auto' && document.body.dataset.theme != CLOCK[partName(sceneNow())]) wear('auto');
    drawToday();
    if (!dg) drawWeek();
  }
};
setInterval(tickOver, 60000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) tickOver();
});

matchMedia('(max-width: 760px)').addEventListener('change', () => {
  drawWeek();
  drawMap();
});
