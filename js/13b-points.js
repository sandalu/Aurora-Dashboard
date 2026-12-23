/* ---------- points check: one set of answers, scored with today's test and with the test from 1 July 2027 ----------
   New table: Migration Amendment (Points Test Reform) Regulations 2026, F2026L01742, read in December 2026.
   Not published yet: the new pass mark, the state groups, and the priority skills list. */
const NEWTEST = fromIso('2027-07-01'),
  PASS = 65;
/* key, question, a note, and the answers: [value, words, points today, points from July 2027]. null means that test does not count it */
const PQ = [
  [
    'age',
    'Age when invited',
    '',
    [
      ['', 'Choose', 0, 0],
      ['18', '18 to 20', 25, 35],
      ['21', '21 to 24', 25, 40],
      ['25', '25 to 29', 30, 40],
      ['30', '30 to 32', 30, 32],
      ['33', '33', 25, 32],
      ['34', '34 to 36', 25, 24],
      ['37', '37 to 39', 25, 16],
      ['40', '40 to 41', 15, 8],
      ['42', '42 to 43', 15, 4],
      ['44', '44', 15, 0],
    ],
  ],
  [
    'eng',
    'Your English',
    '',
    [
      ['', 'Not tested yet', 0, 0],
      ['c', 'Competent', 0, 0],
      ['p', 'Proficient', 10, 20],
      ['s', 'Superior', 20, 40],
    ],
  ],
  [
    'edu',
    'Highest qualification',
    '',
    [
      ['', 'Choose', 0, 0],
      ['phd', 'PhD', 20, 50],
      ['b', 'Bachelor or Master', 15, 20],
      ['d', 'Australian diploma or trade', 10, 10],
      ['o', 'Other, accepted by the assessing body', 10, 10],
    ],
  ],
  [
    'au',
    'Skilled work in Australia, last 10 years',
    '',
    [
      ['', 'Under 1 year', 0, null],
      ['1', '1 to 2 years', 5, null],
      ['3', '3 to 4 years', 10, null],
      ['5', '5 to 7 years', 15, null],
      ['8', '8 years or more', 20, null],
    ],
  ],
  [
    'os',
    'Skilled work overseas, last 10 years',
    '',
    [
      ['', 'Under 3 years', 0, null],
      ['3', '3 to 4 years', 5, null],
      ['5', '5 to 7 years', 10, null],
      ['8', '8 years or more', 15, null],
    ],
  ],
  [
    'work',
    'All skilled work together, last 10 years',
    '',
    [
      ['', 'Under 24 months', null, 0],
      ['1', '24 months, skill level 1 job', null, 20],
      ['2', '24 months, skill level 2 job', null, 10],
      ['3', '24 months, skill level 3 to 5 job', null, 0],
    ],
  ],
  [
    'study',
    'Australian study rule',
    '',
    [
      ['', 'Not met', 0, 0],
      ['y', 'Met', 5, 5],
    ],
  ],
  [
    'reg',
    'Studied and lived in a regional area',
    'The new test counts this for the 190 and 491 only.',
    [
      ['', 'No, or not sure', 0, 0],
      ['y', 'Yes', 5, 5],
    ],
  ],
  [
    'lang',
    'Community language test',
    '',
    [
      ['', 'No', 0, 0],
      ['y', 'Yes', 5, 5],
    ],
  ],
  [
    'stem',
    'Research degree in STEM',
    '',
    [
      ['', 'No', 0, null],
      ['y', 'Yes', 10, null],
    ],
  ],
  [
    'py',
    'Professional year',
    '',
    [
      ['', 'No', 0, null],
      ['y', 'Yes', 5, null],
    ],
  ],
  [
    'prio',
    'Priority skills job',
    'The list is not published yet. It takes the place of your qualification points.',
    [
      ['', 'No, or not known yet', null, 0],
      ['y', 'Yes', null, 50],
    ],
  ],
  [
    'par',
    'Partner',
    '',
    [
      ['', 'Choose', 0, 0],
      ['no', 'Single, or partner is citizen or PR', 10, 20],
      ['y', 'Applying with me, under 45', 0, 0],
      ['o', 'Applying with me, 45 or older', 0, 0],
      ['x', 'Partner is not applying', 0, 0],
    ],
  ],
  [
    'pe',
    "Partner's English",
    '',
    [
      ['', 'Not tested, or lower', 0, 0],
      ['c', 'Competent', 0, 0],
      ['p', 'Proficient', 0, 5],
      ['s', 'Superior', 0, 10],
    ],
  ],
  [
    'pq',
    "Partner's qualification",
    '',
    [
      ['', 'None of these', null, 0],
      ['b', 'Bachelor or Master', null, 5],
      ['phd', 'PhD', null, 10],
    ],
  ],
  [
    'ps',
    'Partner has a skills assessment',
    '',
    [
      ['', 'No', 0, null],
      ['y', 'Yes', 10, null],
    ],
  ],
];
/* base points for the 189, then what the 190 and 491 can add */
function score(a) {
  const row = (k) => PQ.find((q) => q[0] == k)[3].find((o) => o[0] == (a[k] || '')) || [0, 0, 0, 0],
    now = (k) => row(k)[2] || 0,
    then = (k) => row(k)[3] || 0,
    with45 = a.par == 'y',
    joins = with45 || a.par == 'o',
    english = joins && !!a.pe,
    n = {
      age: now('age'),
      eng: now('eng'),
      edu: now('edu'),
      work: Math.min(20, now('au') + now('os')),
      more: now('study') + now('reg') + now('lang') + now('stem') + now('py'),
      par: a.par == 'no' ? 10 : english ? (with45 && a.ps == 'y' ? 10 : 5) : 0,
    },
    t = {
      age: then('age'),
      eng: then('eng'),
      edu: Math.max(then('edu'), then('prio')),
      work: then('work'),
      more: then('study') + then('lang'),
      par: a.par == 'no' ? 20 : with45 ? then('pe') + then('pq') : 0,
    },
    sum = (o) => Object.values(o).reduce((x, y) => x + y, 0);
  return { n, t, now: sum(n), then: sum(t), reg: then('reg') };
}
const PROWS = [
  ['age', 'Age'],
  ['eng', 'English'],
  ['edu', 'Qualification'],
  ['work', 'Skilled work'],
  ['more', 'Study, language and other'],
  ['par', 'Partner'],
];
$('#ptf').innerHTML = PQ.map(
  ([k, t, note, l]) =>
    `<label data-q="${k}">${t}<select data-p="${k}">${l.map((o) => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select><span class="sm" data-w></span>${note ? `<span class="sm">${note}</span>` : ''}</label>`,
).join('');
function drawPoints() {
  const a = S.pt,
    r = score(a),
    live = TODAY >= NEWTEST,
    joins = a.par == 'y' || a.par == 'o',
    todo = [!a.age && 'your age', !a.edu && 'your qualification', !a.par && 'the partner question'].filter(
      Boolean,
    );
  for (const [k, , , l] of PQ) {
    const s = $(`#ptf [data-p=${k}]`),
      o = l.find((o) => o[0] == (a[k] || '')) || l[0],
      partner = ['pe', 'pq', 'ps'].includes(k);
    s.value = o[0];
    s.parentNode.hidden = partner && !(k == 'pe' ? joins : a.par == 'y');
    s.parentNode.querySelector('[data-w]').textContent =
      k == 'par' && joins
        ? 'Answer the partner questions too'
        : partner
          ? k == 'pq'
            ? 'New test only'
            : k == 'ps'
              ? 'Today only'
              : ''
          : o[2] == null
            ? `New test only: ${o[3]}`
            : o[3] == null
              ? `Today: ${o[2]}. Not in the new test`
              : `Today: ${o[2]}. New test: ${o[3]}`;
  }
  const card = (on, title, when, base, v, extra, note) =>
    `<div class="ptc ${on ? 'on' : ''}"><h3>${title}</h3><p class="soft sm">${when}</p><b class="ptn num">${base}</b><p class="soft sm">points for the 189 visa</p><dl>${PROWS.map(([k, t]) => `<div><dt>${t}</dt><dd>${v[k]}</dd></div>`).join('')}</dl><dl class="ptx">${extra.map(([t, p]) => `<div><dt>${t}</dt><dd>${p}</dd></div>`).join('')}</dl><p class="sm">${note}</p></div>`;
  $('#ptt').innerHTML =
    card(
      !live,
      live ? 'Old test' : 'Test in use today',
      'For applications made by 30 June 2027',
      r.now,
      r.n,
      [
        ['190 with state nomination', r.now + 5],
        ['491 with nomination or family', r.now + 15],
      ],
      r.now >= PASS
        ? `You are at the ${PASS} minimum or above. Real invitations often need more.`
        : `${PASS - r.now} more to reach the ${PASS} minimum for the 189.`,
    ) +
    card(
      live,
      live ? 'Test in use today' : 'New test',
      'For applications made from 1 July 2027',
      r.then,
      r.t,
      [
        ['190 with state nomination', `${r.then + r.reg + 5} to ${r.then + r.reg + 25}`],
        ['491 with nomination or family', `${r.then + r.reg + 5} to ${r.then + r.reg + 25}`],
      ],
      'Do not compare this with 65. The points are different, and no new pass mark was announced by December 2026. The state decides if nomination gives 5, 10, 15, 20 or 25, and the state groups are not published yet.',
    );
  $('#pttodo').hidden = !todo.length;
  $('#pttodo').textContent = todo.length
    ? `Still to answer: ${todo.length > 1 ? todo.slice(0, -1).join(', ') + ' and ' + todo.at(-1) : todo[0]}.`
    : '';
}
$('#ptf').onchange = (e) => {
  const k = e.target.dataset.p;
  if (!k) return;
  if (e.target.value) S.pt[k] = e.target.value;
  else delete S.pt[k];
  save();
  drawPoints();
};
