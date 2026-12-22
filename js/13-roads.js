/* ---------- roads ---------- */
const roadFrom = (k, done = []) => {
  const r = ROADS[k];
  return { t: r.t, c: r.c, x: r.x || '', s: r.s.map(([t, n], i) => ({ t, n, d: !!done[i] })) };
};
/* the road is a wave with one stop on every top and bottom, so labels always have room */
function drawRoad(r, ri) {
  const n = r.s.length,
    w = Math.max(1120, n * 140),
    col = PAL[r.c % PAL.length],
    a = n > 1 ? 86 : w / 2,
    gap = n > 1 ? (w - 172) / (n - 1) : 1,
    y = (x) => (n > 1 ? 170 + 46 * Math.cos((Math.PI * (x - a)) / gap) : 170),
    line = (x1, x2) => {
      let p = '';
      for (let x = x1; x < x2; x += 6) p += `${p ? 'L' : 'M'}${x.toFixed(1)} ${y(x).toFixed(1)}`;
      return p + `L${x2} ${y(x2).toFixed(1)}`;
    },
    nx = r.s.findIndex((s) => !s.d),
    k = nx < 0 ? n : nx,
    full = line(30, w - 30),
    px = k >= n ? w - 40 : Math.max(38, a + gap * k - Math.min(52, gap * 0.4));
  const stops = r.s
    .map((s, i) => {
      const x = a + gap * i,
        cy = y(x),
        up = i % 2 == 1,
        l = wrap(s.t, 16),
        ty = up ? cy - 40 - (l.length - 1) * 18 : cy + 46;
      return `<g class="rs" tabindex="0" role="checkbox" aria-checked="${!!s.d}" aria-label="${esc(s.t)}" data-k="${ri}_${i}"><title>${esc(s.t)}</title><rect x="${x - 64}" y="${up ? ty - 14 : cy - 20}" width="128" height="${64 + l.length * 18}" fill="transparent"/><circle cx="${x}" cy="${cy}" r="17" fill="${s.d ? col : 'var(--node)'}" stroke="${col}" stroke-width="4"/>${s.d ? `<path d="M${x - 7} ${cy}l5 6 9 -11" fill="none" stroke="#0a1024" stroke-width="3.5"/>` : `<text x="${x}" y="${cy + 5}" style="font-weight:700">${i + 1}</text>`}${l.map((t, j) => `<text x="${x}" y="${ty + j * 18}">${esc(t)}</text>`).join('')}</g>`;
    })
    .join('');
  return `<section class="c big" style="grid-column:1/-1"><header><h2>${esc(r.t)}</h2><span class="row"><span class="soft sm">${n ? `${r.s.filter((s) => s.d).length} of ${n} done` : ''}</span><button class="btn" data-road="${ri}" aria-label="Edit ${esc(r.t)}">Edit</button></span></header>${
    n
      ? `<div class="nextup">${k >= n ? '<b>Road complete. Well done!</b>' : `<b>Next: ${esc(r.s[k].t)}</b><span class="soft">${esc(r.s[k].n)}</span>`}</div><div class="roadw"><svg viewBox="0 28 ${w} 284" style="min-width:${Math.round(w * 0.8)}px"><path d="${full}" fill="none" stroke="var(--track)" stroke-width="42" stroke-linecap="round"/>${k ? `<path d="${line(30, a + gap * (k - 1) + 0.1)}" fill="none" stroke="${col}" stroke-width="42" stroke-linecap="round" opacity=".5"/>` : ''}<path d="${full}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-dasharray="14 14" opacity=".55"/>${stops}<g transform="translate(${px} ${y(px)})" pointer-events="none"><path d="M0 -4C-16 -22 -11 -38 0 -38S16 -22 0 -4Z" fill="var(--ink)"/><circle cy="-25" r="5" fill="var(--ground)"/></g></svg></div>`
      : '<p class="empty">This road has no stops yet. Press Edit to add some.</p>'
  }</section>`;
}
function drawRoads() {
  const at = $$('#roadlist .roadw').map((e) => e.scrollLeft);
  put(
    '#roadlist',
    S.roads.map(drawRoad).join('') ||
      `<section class="c big" style="grid-column:1/-1"><h2 style="margin-bottom:6px">Where do you want to go?</h2><p class="soft" style="margin-bottom:14px">A road is a big goal with stops you reach in order. Start from one of these and change anything you like.</p><div class="chips">${startChips()}</div></section>`,
  );
  $$('#roadlist .roadw').forEach((e, i) => (e.scrollLeft = at[i] || 0));
  $$('#roads [data-x]').forEach((c) => (c.hidden = !S.roads.some((r) => r.x == c.dataset.x)));
  $$('#ptf select').forEach((s, i) => (s.value = S.pts[i] || 0));
  pts();
  if (document.activeElement != $('#prop')) $('#prop').value = S.prop;
  words();
  drawUnis();
}
const startChips = () =>
  Object.entries(ROADS)
    .map(([k, r]) => `<button type="button" data-start="${k}">${r.name}</button>`)
    .join('') + '<button type="button" data-start="">Blank road</button>';
function flipStop(k) {
  const [ri, i] = k.split('_'),
    r = S.roads[ri],
    s = r.s[i];
  s.d = !s.d;
  save();
  drawRoads();
  toast(
    !s.d
      ? `${s.t} is not done now.`
      : r.s.every((x) => x.d)
        ? `${r.t} is complete. Well done!`
        : `${s.t} is done.`,
    () => {
      s.d = !s.d;
      drawRoads();
    },
  );
}
function roadForm(r, from) {
  const n = !r,
    base =
      r ||
      (from
        ? roadFrom(from)
        : { t: '', c: S.roads.length, x: '', s: ['', '', ''].map((t) => ({ t, n: '' })) });
  rowsForm(
    n ? 'New road' : 'Edit road',
    {
      name: base.t,
      label: 'Name of the road',
      ph: 'Like Road to my first marathon',
      head: 'Stops, in order. The note shows when that stop is next.',
      word: 'stop',
      note: true,
      eg: ['First stop', 'Second stop', 'Third stop'],
      rows: base.s.map((s) => ({ t: s.t, n: s.n || '', ...(n ? {} : { s }) })),
      col: base.c % PAL.length,
    },
    (v, s, col) => {
      if (!v.t) return 'Give your road a name.';
      if (!s.length) return 'Add at least one stop.';
      if (n) S.roads.push({ t: v.t, c: col, x: base.x, s });
      else Object.assign(r, { t: v.t, c: col, s });
      save();
      drawRoads();
    },
    n
      ? []
      : [
          twice('road', () => {
            S.roads.splice(S.roads.indexOf(r), 1);
            save();
            drawRoads();
          }),
        ],
    n ? 'Add road' : 'Update',
  );
}
$('#roadadd').onclick = () => {
  ask(
    'New road',
    [
      {
        html: `<p class="soft" style="margin-bottom:12px">Start from a ready made road, or a blank one.</p><div class="chips" id="rst" style="margin-bottom:14px">${startChips()}</div>`,
      },
    ],
    () => {},
    [],
    'Close',
  );
  $('#da [data-x=c]').hidden = true;
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-start]');
  if (!b) return;
  if ($('#dlg').open) $('#dlg').close();
  roadForm(null, b.dataset.start);
});
$('#roadlist').onclick = (e) => {
  const b = e.target.closest('[data-road]'),
    g = e.target.closest('.rs');
  if (b) roadForm(S.roads[b.dataset.road]);
  else if (g) flipStop(g.dataset.k);
};
$('#roadlist').onkeydown = (e) => {
  const g = e.target.closest('.rs');
  if (g && (e.key == 'Enter' || e.key == ' ')) {
    e.preventDefault();
    flipStop(g.dataset.k);
  }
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
