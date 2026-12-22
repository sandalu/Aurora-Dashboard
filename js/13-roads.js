/* ---------- roads ---------- */
const ROAD = {
  pr: [
    ['Finish', 'your degree'],
    ['English', 'test'],
    ['Graduate visa', '(485)'],
    ['Skills', 'assessment'],
    ['Skilled job', 'in Australia'],
    ['Points and', 'EOI'],
    ['State nomination', 'invite'],
    ['PR', 'granted'],
  ],
  phd: [
    ['Pick your', 'field'],
    ['Read 10', 'papers'],
    ['Research', 'experience'],
    ['Email', 'supervisors'],
    ['Two page', 'proposal'],
    ['Two', 'referees'],
    ['Apply with', 'scholarship'],
    ['Start', 'your PhD'],
  ],
};
const TIP = {
  pr: [
    'Your degree is the base for the graduate visa and your points.',
    'A higher English score is the quickest way to add points, up to 20.',
    'Apply within 6 months of finishing your course.',
    'The assessing body depends on the occupation you choose.',
    'Some states look at how long you have lived and worked there.',
    '65 points is the minimum. Real invitations often need more.',
    'Each state and territory has its own rules and invites.',
    'You made it.',
  ],
  phd: [
    'Choose something you would enjoy reading about for years.',
    'Look for the question nobody has answered yet.',
    'Ask about a research project unit. Scholarships favour research experience.',
    'Contact them well before the closing date.',
    'Ask the supervisor what length and format they want.',
    'Ask lecturers who know your work.',
    'Check the closing date on the university site.',
    'Your PhD begins here.',
  ],
};
const RP = 'M34 235C170 235 180 95 310 95S440 250 565 250S695 95 820 95S960 235 1086 235';
function road(k) {
  const c = k == 'pr' ? 'var(--gold)' : 'var(--teal)',
    id = '#road_' + k,
    p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', RP);
  const L = p.getTotalLength(),
    at = (i) => p.getPointAtLength(L * (0.05 + (i * 0.9) / 7)),
    nx = S.roads[k].findIndex((x) => !x),
    n = nx < 0 ? 8 : nx,
    pt = p.getPointAtLength(L * (n > 7 ? 0.98 : Math.max(0.008, 0.05 + (n * 0.9) / 7 - 0.062)));
  put(
    id,
    `<path d="${RP}" fill="none" stroke="var(--track)" stroke-width="42" stroke-linecap="round"/>${n ? `<path d="${RP}" fill="none" stroke="${c}" stroke-width="42" stroke-linecap="round" stroke-dasharray="${L * (0.05 + ((n - 1) * 0.9) / 7)} ${L}" opacity=".55"/>` : ''}<path d="${RP}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-dasharray="14 14" opacity=".55"/>` +
      ROAD[k]
        .map((s, i) => {
          const q = at(i),
            up = q.y < 172,
            y = up ? q.y - 60 : q.y + 52;
          return `<g class="rs" tabindex="0" role="checkbox" aria-checked="${!!S.roads[k][i]}" aria-label="${s.join(' ')}" data-k="${k}${i}"><rect x="${q.x - 62}" y="${up ? q.y - 76 : q.y - 20}" width="124" height="100" fill="transparent"/><circle cx="${q.x}" cy="${q.y}" r="17" fill="${S.roads[k][i] ? c : 'var(--node)'}" stroke="${c}" stroke-width="4"/>${S.roads[k][i] ? `<path d="M${q.x - 7} ${q.y}l5 6 9 -11" fill="none" stroke="var(--ongold)" stroke-width="3.5"/>` : `<text x="${q.x}" y="${q.y + 5}" style="font-weight:700">${i + 1}</text>`}<text x="${q.x}" y="${y}">${s[0]}</text><text x="${q.x}" y="${y + 18}">${s[1]}</text></g>`;
        })
        .join('') +
      `<g transform="translate(${pt.x} ${pt.y})"><path d="M0 -4C-16 -22 -11 -38 0 -38S16 -22 0 -4Z" fill="var(--ink)"/><circle cy="-25" r="5" fill="var(--ground)"/></g>`,
  );
  $('#next_' + k).innerHTML =
    n > 7
      ? '<b>Road complete</b>'
      : `<b>Next: ${ROAD[k][n].join(' ')}</b><span class="soft">${TIP[k][n]}</span>`;
  $('#cnt_' + k).textContent = `${S.roads[k].filter(Boolean).length} of 8 done`;
}
['pr', 'phd'].forEach((k) => {
  const f = (e) => {
      const g = e.target.closest('.rs');
      if (g) {
        const i = +g.dataset.k.slice(-1);
        S.roads[k][i] ^= 1;
        save();
        road(k);
      }
    },
    s = $('#road_' + k);
  s.onclick = f;
  s.onkeydown = (e) => {
    if (e.key == 'Enter' || e.key == ' ') {
      e.preventDefault();
      f(e);
    }
  };
});
const drawRoads = () => {
  road('pr');
  road('phd');
  $$('#ptf select').forEach((s, i) => (s.value = S.pts[i] || 0));
  pts();
  $('#prop').value = S.prop;
  words();
};
const PT = [
  [
    'Age when invited',
    [
      ['25 to 32', 30],
      ['18 to 24', 25],
      ['33 to 39', 25],
      ['40 to 44', 15],
    ],
  ],
  [
    'English',
    [
      ['Not tested yet', 0],
      ['Competent', 0],
      ['Proficient', 10],
      ['Superior', 20],
    ],
  ],
  [
    'Highest degree',
    [
      ['Bachelor or Master', 15],
      ['PhD', 20],
      ['Diploma or trade', 10],
    ],
  ],
  [
    'Skilled work in Australia',
    [
      ['Under 1 year', 0],
      ['1 to 2 years', 5],
      ['3 to 4 years', 10],
      ['5 to 7 years', 15],
      ['8 or more', 20],
    ],
  ],
  [
    'Skilled work overseas',
    [
      ['Under 3 years', 0],
      ['3 to 4 years', 5],
      ['5 to 7 years', 10],
      ['8 or more', 15],
    ],
  ],
  [
    'Australian study rule',
    [
      ['Met', 5],
      ['Not met', 0],
    ],
  ],
  [
    'Regional study',
    [
      ['Not sure yet', 0],
      ['Yes', 5],
      ['No', 0],
    ],
  ],
  [
    'Research degree in STEM',
    [
      ['No', 0],
      ['Yes', 10],
    ],
  ],
  [
    'Professional year',
    [
      ['No', 0],
      ['Yes', 5],
    ],
  ],
  [
    'Community language test',
    [
      ['No', 0],
      ['Yes', 5],
    ],
  ],
  [
    'Partner',
    [
      ['Not answered', 0],
      ['Single, or partner is citizen or PR', 10],
      ['Skilled partner applying', 10],
      ['Partner with competent English', 5],
      ['Partner, none of these', 0],
    ],
  ],
];
$('#ptf').innerHTML = PT.map(
  (p, i) =>
    `<label>${p[0]}<select data-i="${i}">${p[1].map((o, j) => `<option value="${j}">${o[0]} (${o[1]})</option>`).join('')}</select></label>`,
).join('');
const pts = () => {
  const v = $$('#ptf select').map((s, i) => PT[i][1][s.value][1]),
    work = Math.min(20, v[3] + v[4]),
    t = v.reduce((a, b) => a + b, 0) - v[3] - v[4] + work;
  $('#ptt').textContent = t;
  $('#ptb').style.width = Math.min(100, (t / 65) * 100) + '%';
  $('#ptn').textContent =
    (t >= 65 ? 'You are at the 65 minimum or above.' : `${65 - t} more to reach the 65 minimum.`) +
    ` With nomination: ${t + 5} for the 190 visa, ${t + 15} for the 491.`;
};
$('#ptf').onchange = () => {
  S.pts = $$('#ptf select').map((s) => +s.value);
  save();
  pts();
};
const US = ['To contact', 'Emailed', 'Meeting booked', 'Applying', 'Offer'];
const drawUnis = () =>
  put(
    '#unis',
    S.unis
      .map(
        (u, i) =>
          `<div class="ex"><span>${esc(u.n)}<br><span class="soft sm">${esc(u.note)}</span></span><span class="row" style="gap:6px"><button class="btn" data-k="u${i}">${US[u.s] || US[0]}</button><button class="lnk" data-ed="${i}">Edit</button></span></div>`,
      )
      .join('') || '<p class="empty">Add a university or a supervisor.</p>',
  );
const editUni = (u) =>
  ask(
    u ? 'Edit' : 'Add university or supervisor',
    [
      { k: 'n', l: 'Name', v: u?.n || '', a: 'required maxlength="60"' },
      { k: 'note', l: 'Note, like a supervisor or closing date', v: u?.note || '', a: 'maxlength="90"' },
    ],
    (v) => {
      if (!v.n) return 'Add a name.';
      u ? Object.assign(u, v) : S.unis.push({ ...v, s: 0 });
      save();
      drawUnis();
    },
    u
      ? [
          [
            'Delete',
            () => {
              S.unis = S.unis.filter((x) => x !== u);
              save();
              drawUnis();
            },
          ],
        ]
      : [],
  );
$('#uadd').onclick = () => editUni();
$('#unis').onclick = (e) => {
  const d = e.target.closest('[data-ed]'),
    b = e.target.closest('[data-k]');
  if (d) editUni(S.unis[d.dataset.ed]);
  else if (b) {
    const u = S.unis[+b.dataset.k.slice(1)];
    u.s = (u.s + 1) % 5;
    save();
    drawUnis();
  }
};
const words = () => {
  const n = $('#prop').value.trim().split(/\s+/).filter(Boolean).length;
  $('#propn').textContent = `${n} of about 1,000 words`;
  $('#propb').style.width = Math.min(100, n / 10) + '%';
};
$('#prop').oninput = () => {
  S.prop = $('#prop').value;
  save();
  words();
};
