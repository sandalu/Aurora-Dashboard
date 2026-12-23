/* ---------- first visit: a short setup, then a tour with Next and Back ---------- */
const STARTERS = [
  ['Finish my degree', ['First Year', 'Second Year', 'Graduate']],
  ['Get fit', ['Join a gym', 'Train 3 days a week', 'Run 5 km']],
  ['Save money', ['Set a budget', 'Emergency fund', 'Book a trip']],
  ['Get a new job', ['Update my resume', 'Apply to 10 jobs', 'First interview']],
  ['Learn a skill', ['Choose a course', 'Practise every week', 'Make something real']],
  ['Travel somewhere new', ['Pick a place', 'Save for it', 'Book it']],
  ['Read more books', ['Read the first one', 'Finish 5 books', 'Finish 12 books']],
  ['Start a side project', ['Choose one idea', 'Make a small version', 'Show it to 5 people']],
];
const starterGoal = (t) => ({
  t,
  s: (STARTERS.find((g) => g[0] == t)?.[1] || []).map((x) => ({ t: x, d: false })),
});
const MORE_HABITS = [
  ['Walk outside', '20 minutes', '#5cc49a', 13],
  ['Meditate', '5 minutes', '#a98cf0', 9],
  ['Write a page', '', '#e0a63f', 10],
  ['Tidy up', '10 minutes', '#5aa9e0', 14],
];
const chipRow = (id, l, on) =>
  `<div class="chips pick" id="${id}">${l.map((t) => `<button type="button" aria-pressed="${on.includes(t)}">${esc(t)}</button>`).join('')}</div>`;
const picked = (id) => $$(`#${id} [aria-pressed=true]`).map((b) => b.textContent);
/* chips you can turn on and off, and a box to add your own */
function chipForm(id) {
  $('#' + id).onclick = (e) => {
    const b = e.target.closest('button');
    if (b) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') != 'true');
  };
  const i = $(`#${id}own`),
    add = () => {
      const t = i.value.trim();
      i.value = '';
      if (!t) return;
      const same = $$(`#${id} button`).find((b) => b.textContent.toLowerCase() == t.toLowerCase()),
        b = same || document.createElement('button');
      b.type = 'button';
      if (!same) b.textContent = t;
      b.setAttribute('aria-pressed', true);
      $('#' + id).append(b);
    };
  i.onkeydown = (e) => {
    if (e.key == 'Enter' && i.value.trim()) {
      e.preventDefault();
      add();
    }
  };
  $(`#${id}add`).onclick = add;
  return add;
}
const ownBox = (id, ph) =>
  `<div class="own"><input type="text" id="${id}own" maxlength="40" placeholder="${ph}" aria-label="${ph}"><button type="button" class="btn" id="${id}add">Add</button></div>`;
const stepNo = (n) =>
  `<div class="steps" role="img" aria-label="Step ${n} of 3">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
function welcome() {
  ask(
    'Welcome to Aurora',
    [
      {
        html: `${stepNo(1)}<p class="soft" style="margin-bottom:14px">This is your own planner. Everything you type stays in this browser. There is no account.</p>`,
      },
      { k: 'name', l: 'What should it call you?', v: S.name, a: 'maxlength="24"' },
      { k: 'city', l: 'Your city, for the weather', v: S.city?.n || '', a: 'maxlength="40"' },
    ],
    (v) => {
      S.name = v.name;
      all();
      if (v.city && v.city != S.city?.n) setCity(v.city);
      setTimeout(setupGoals);
    },
    [],
    'Next',
  );
  $('#da [data-x=c]').textContent = 'Skip setup';
}
function setupGoals() {
  const names = [...new Set([...STARTERS.map((g) => g[0]), ...S.goals.map((g) => g.t)])];
  let add;
  ask(
    'What do you want to reach?',
    [
      {
        html: `${stepNo(2)}<p class="soft" style="margin-bottom:12px">Choose one to three, or write your own. These are only examples, and you can change every word later.</p>${chipRow(
          'sg',
          names,
          S.goals.map((g) => g.t),
        )}${ownBox('sg', 'My own goal')}`,
      },
    ],
    () => {
      add();
      S.goals = picked('sg').map((t) => S.goals.find((g) => g.t == t) || starterGoal(t));
      all();
      setTimeout(setupHabits);
    },
    [['Back', () => setTimeout(welcome)]],
    'Next',
  );
  $('#da [data-x=c]').hidden = true;
  add = chipForm('sg');
}
function setupHabits() {
  const pool = [
    ...fresh().habits,
    ...MORE_HABITS.map((h) => ({ n: h[0], sub: h[1], c: h[2], i: h[3], a: '' })),
  ];
  let add;
  ask(
    'What do you want to do most days?',
    [
      {
        html: `${stepNo(3)}<p class="soft" style="margin-bottom:12px">Start small. Three or four is plenty. Each habit is one lantern on your lake.</p>${chipRow(
          'sh',
          pool.map((h) => h.n),
          ['Drink water', 'Sleep well', 'Read'],
        )}${ownBox('sh', 'My own habit')}`,
      },
    ],
    () => {
      add();
      const p = picked('sh');
      if (!p.length) return 'Choose at least one habit.';
      if (p.length > 12) return 'Choose 12 or fewer. You can change them any time.';
      S.habits = p.map((n, id) => ({
        ...(pool.find((h) => h.n == n) || { n, sub: '', c: pool[id % 8].c, i: 4, a: '' }),
        id,
      }));
      S.hid = p.length;
      all();
      setTimeout(guide, 200);
    },
    [['Back', () => setTimeout(setupGoals)]],
    'Finish',
  );
  $('#da [data-x=c]').hidden = true;
  add = chipForm('sh');
}
/* the goal screen before there is a goal */
function drawNoGoals() {
  const no = !S.goals.length && !em;
  $('.mapwrap').hidden = no;
  $('#medit').hidden = em || no;
  $('#mapnone').hidden = !no;
  if (no)
    $('#mapnone').innerHTML =
      `<b>What do you want to reach?</b><p>A goal grows branches, and each branch is a smaller step. Start from an example and change it, or write your own.</p><div class="chips">${STARTERS.map((g) => `<button type="button" data-sg="${g[0]}">${g[0]}</button>`).join('')}</div><button class="btn main" data-sg="">Write my own goal</button>`;
}
$('#mapnone').onclick = (e) => {
  const b = e.target.closest('[data-sg]');
  if (!b) return;
  if (!b.dataset.sg) return goalForm();
  S.goals.push(starterGoal(b.dataset.sg));
  all();
  say('Here is your example. Press Edit to change it to your own.');
};

/* ---------- the tour ---------- */
const STOPS = [
  [
    'today',
    '.c.scene',
    'This is your sky',
    'It follows the clock, the season and your weather. Each habit you finish lights one lantern on the lake.',
  ],
  [
    'today',
    '[data-card=habits]',
    'Tick your habits here',
    'Tap one when it is done, and watch the picture. Press Edit to change them.',
  ],
  [
    'today',
    '[data-card=plan]',
    'Plan your day',
    'Type it the way you would say it, like “Dentist 4pm”, and press Enter.',
  ],
  [
    'today',
    '[data-card=dump]',
    'Too much in your head?',
    'Write one thing on each line. Times go to your calendar, lines with a $ go to Money, and the rest to your list.',
  ],
  [
    'week',
    '.calwrap',
    'Your week',
    'Click an empty time to add something. Drag a block to move it. You can connect Google Calendar just above.',
  ],
  [
    'goals',
    '#mapcard',
    'Your goals',
    'Each goal has smaller steps around it. Tap a step when you reach it. Press Edit to add your own steps and goals.',
  ],
  ['money', '#madd', 'Your money', 'Add what you spend here. Pay from your work shifts is added for you.'],
  [
    'overview',
    '#vcard',
    'Your vision board',
    'Add photos of what you are working for. They can also be your background.',
  ],
  [
    'today',
    '#qadd',
    'Add from anywhere',
    'Press this button, or / on a keyboard, on any screen. It adds things for you, and it finds them again.',
  ],
  [
    'today',
    '#set',
    'Make it yours',
    'Colours, backups and this tour are in Settings. Save a backup now and then, because your data lives only in this browser.',
  ],
];
let gs = null; // the tour while it runs: { i, frame }
function guide() {
  if (gs) return;
  gs = { i: -1, l: STOPS.filter((s) => !$(s[1]).closest('[data-card][hidden]')) };
  $('#guide').hidden = false;
  stop(0);
  follow();
}
function stop(i) {
  const s = gs.l[i],
    n = gs.l.length;
  gs.i = i;
  if ($('#' + s[0]).hidden) go(s[0]);
  const t = $(s[1]),
    tall = t.getBoundingClientRect().height > innerHeight * 0.55;
  if (!/^#(set|qadd)$/.test(s[1])) {
    t.style.scrollMarginTop = '24px';
    t.scrollIntoView({ block: tall ? 'start' : 'center' });
  }
  $('#gtip').innerHTML =
    `<h2 id="gtt">${s[2]}</h2><p>${s[3]}</p><div class="row"><span class="soft sm grow">${i + 1} of ${n}</span>${i ? '<button class="btn" data-g="back">Back</button>' : '<button class="btn" data-g="end">Skip</button>'}<button class="btn main" data-g="next">${i == n - 1 ? 'Start planning' : 'Next'}</button></div>${i ? '<button class="x" data-g="end" aria-label="End the tour">&times;</button>' : ''}`;
  $('#gtip .main').focus({ preventScroll: true });
}
/* the light stays on its card while the page scrolls or cards move */
function follow() {
  if (!gs) return;
  const r = $(gs.l[gs.i][1]).getBoundingClientRect(),
    h = $('#ghole'),
    tip = $('#gtip'),
    x = Math.max(6, r.left - 8),
    y = Math.max(6, r.top - 8),
    x2 = Math.min(innerWidth - 6, r.right + 8),
    y2 = Math.min(innerHeight - 6, r.bottom + 8),
    w = tip.offsetWidth,
    t = tip.offsetHeight;
  h.style.cssText = `left:${x}px;top:${y}px;width:${Math.max(0, x2 - x)}px;height:${Math.max(0, y2 - y)}px`;
  const low = innerHeight - 16 - t,
    side = r.right < 140, // a menu button: sit beside it
    ty = side ? y2 - t : y2 + 14 <= low ? y2 + 14 : y - t - 14 >= 8 ? y - t - 14 : low;
  tip.style.left = Math.max(12, Math.min(innerWidth - w - 12, side ? x2 + 16 : (x + x2 - w) / 2)) + 'px';
  tip.style.top = Math.max(12, Math.min(low, ty)) + 'px';
  requestAnimationFrame(follow);
}
function endGuide() {
  gs = null;
  $('#guide').hidden = true;
  go('today');
}
$('#guide').onclick = (e) => {
  const k = e.target.closest('[data-g]')?.dataset.g;
  if (k == 'end' || (k == 'next' && gs.i == gs.l.length - 1)) endGuide();
  else if (k) stop(gs.i + (k == 'next' ? 1 : -1));
};
addEventListener('keydown', (e) => {
  if (!gs) return;
  if (e.key == 'Escape') endGuide();
  else if (e.key == 'ArrowRight' && gs.i < gs.l.length - 1) stop(gs.i + 1);
  else if (e.key == 'ArrowLeft' && gs.i) stop(gs.i - 1);
  else if (e.key == 'Tab') {
    /* keep the keyboard inside the tour */
    const b = $$('#gtip button'),
      n = b.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
    e.preventDefault();
    b[(n + b.length) % b.length].focus();
  }
});
