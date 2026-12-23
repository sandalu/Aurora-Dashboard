/* ---------- goals and grades ---------- */
const PAL = ['#9df0d0', '#8fd0ff', '#c5a8ff', '#ffb3c7', '#ffcf7a', '#ff9f85', '#a9e27b', '#f0a5f5'];
/* a sub goal can fill by itself from a habit: l = { h: habit id, n: times, w: weeks or 0 for a total, from: day } */
function fill({ h, n, w, from }) {
  const hab = [...S.habits, ...S.oldh].find((x) => x.id == h);
  let v = 0;
  if (hab && w)
    for (let k = wkOf(from); k <= wkOf(TODAY); k++) {
      let c = 0;
      for (let d = k * 7; d < k * 7 + 7 && d <= TODAY; d++) c += done(hab, d);
      v += c >= n;
    }
  else if (hab) for (let d = from; d <= TODAY; d++) v += done(hab, d);
  const top = w || n;
  return {
    p: Math.min(1, v / top),
    t: `${Math.min(v, top)} of ${top}${w ? (w == 1 ? ' week' : ' weeks') : ''}`,
    hab,
  };
}
const has = (s) => !!(s.s && s.s.length),
  fin = (s) => (has(s) ? s.s.every((x) => x.d) : s.l ? fill(s.l).p == 1 : !!s.d),
  part = (s) => (has(s) ? s.s.filter((x) => x.d).length / s.s.length : s.l ? fill(s.l).p : +!!s.d),
  nfin = (l) => l.filter(fin).length;
let em = false,
  before = '',
  gBefore = '[]',
  gSig = '';
const pct = (g) =>
  !g.s.length
    ? g.d
      ? 100
      : 0
    : g.s.every(fin)
      ? 100
      : Math.min(99, Math.round((g.s.reduce((a, s) => a + part(s), 0) / g.s.length) * 100));
const mctx = document.createElement('canvas').getContext('2d'),
  wide = (t) => {
    mctx.font = '500 14px Fig,sans-serif';
    return mctx.measureText(t).width;
  };
const cut = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
function wrap(t, max) {
  const o = [''];
  for (const w of t.split(' ')) {
    const l = o.length - 1;
    if (!o[l] || (o[l] + ' ' + w).length <= max) o[l] = (o[l] + ' ' + w).trim();
    else o.push(w);
  }
  return o.slice(0, 3).map((x) => cut(x, max + 3));
}
/* first goal sits on top, the rest fill the right and left sides, and every branch gets the room it needs */
const mapName = () => S.mapn || 'My goals ' + date(TODAY + 31).getFullYear();
function layout() {
  const tall = phone();
  const G = S.goals.map((g, i) => ({
      g,
      i,
      col: PAL[(g.col ?? i) % PAL.length],
      n: em ? g.s.length + 1 : g.c ? 0 : g.s.length,
    })),
    need = (o) => Math.max(150, o.n * 44 + 26),
    side = [G.filter((o) => o.i && o.i % 2), G.filter((o) => o.i && o.i % 2 == 0)];
  let hi = -70,
    lo = 0;
  side.forEach((l, k) => {
    const H = l.reduce((a, o) => a + need(o), 0),
      mid = 50,
      R = Math.max(230, H / 2 + 70);
    let y = mid - H / 2;
    hi = Math.min(hi, y);
    lo = Math.max(lo, y + H);
    for (const o of l) {
      const h = need(o);
      o.y = y + h / 2;
      o.sd = k ? -1 : 1;
      o.x = o.sd * Math.max(150, 275 * Math.sqrt(Math.max(0, 1 - ((o.y - 20) / R) ** 2)));
      y += h;
    }
  });
  if (G[0]) {
    const o = G[0];
    o.x = 0;
    o.sd = 0;
    o.y = Math.min(-215, hi + 60);
  }
  let next = 165,
    from = 0;
  for (const o of G) {
    o.k = [];
    if (tall) {
      Object.assign(o, { x: 0, sd: 0, y: next, from });
      from = next;
      next += 150;
    }
    if (!o.n) continue;
    const it = [
      ...o.g.s.map((s, j) => ({
        s,
        j,
        t: cut(s.t, 30),
        m: has(s) ? s.s.filter((x) => x.d).length + ' of ' + s.s.length : s.l ? fill(s.l).t : '',
      })),
      ...(em ? [{ plus: 1, t: 'Add' }] : []),
    ].map((p) => ({ ...p, w: wide(p.t) + (p.plus ? 48 : 34) + (p.m ? wide(p.m) * 0.86 + 12 : 0) }));
    if (o.sd)
      it.forEach((p, j) => {
        p.x = o.x + o.sd * (120 + p.w / 2);
        p.y = o.y + (j - (it.length - 1) / 2) * 44;
        o.k.push(p);
      });
    else {
      const rows = [[]];
      let w = 0;
      for (const p of it) {
        if (w + p.w > (tall ? 330 : 760) && rows.at(-1).length) {
          rows.push([]);
          w = 0;
        }
        rows.at(-1).push(p);
        w += p.w + 16;
      }
      rows.forEach((r, ri) => {
        let x = -(r.reduce((a, p) => a + p.w + 16, 0) - 16) / 2;
        for (const p of r) {
          p.x = x + p.w / 2;
          p.y = tall ? o.y + 92 + ri * 44 : o.y - 100 - (rows.length - 1 - ri) * 46;
          x += p.w + 16;
          o.k.push(p);
        }
      });
      if (tall) next = o.y + 92 + rows.length * 44 + 66;
    }
  }
  if (tall) return { G, add: next - 10 };
  return { G, add: Math.max(215, Math.min(lo - 20, lo - 60) > 215 ? lo - 20 : 215) };
}
let pop = null;
let inn = null;
function drawMap() {
  drawNoGoals();
  $('#mlink').hidden = !(em && inn && !has(inn));
  if (inn) {
    const g = S.goals.find((g) => g.s.includes(inn));
    if (g) return drawIn(g, inn);
    inn = null;
  }
  $('#mapback').hidden = true;
  const bare = S.goals.find((g) => !g.s.length && !g.d);
  $('#maph').textContent = em
    ? 'Tap + to add. Tap a goal to change it. Tap a sub goal to put steps inside it.'
    : S.goals.length
      ? bare
        ? `Give “${bare.t}” its first steps. Press Edit, then Add.`
        : 'Tap a sub goal to complete it. If it has steps inside, it opens.'
      : '';
  const { G, add } = layout();
  let l = '',
    n = '',
    tall = phone(),
    a = tall ? -182 : -540,
    b = -a,
    c = tall ? -90 : -150,
    d = em ? add + 70 : tall ? 90 : 150;
  const see = (x, y, w, h) => {
    a = Math.min(a, x - w / 2 - 24);
    b = Math.max(b, x + w / 2 + 24);
    c = Math.min(c, y - h / 2 - 24);
    d = Math.max(d, y + h / 2 + 24);
  };
  for (const o of G) {
    const { x, y, col, g } = o,
      p = pct(g),
      C = 2 * Math.PI * 52,
      full = p == 100,
      t = wrap(g.t, 13);
    see(x, y, 130, 130);
    l += `<path d="M0 ${o.from || 0}L${x} ${y}" stroke="${col}" stroke-width="${p ? 3.5 : 2}" ${p ? '' : 'stroke-dasharray="5 7"'} opacity="${p ? 0.75 : 0.5}"/>`;
    for (const q of o.k) {
      const on = q.s && fin(q.s),
        pp = q.s && !on ? part(q.s) : 0,
        k = q.plus ? `a${o.i}` : `s${o.i}_${q.j}`;
      see(q.x, q.y, q.w, 36);
      l += `<path d="M${x} ${y}Q${o.sd ? x + o.sd * 92 : q.x} ${o.sd ? q.y : tall ? y + 62 : y - 58} ${q.x} ${q.y}" fill="none" stroke="${col}" stroke-width="${on ? 3 : 1.6}" opacity="${on ? 0.8 : 0.35}" ${q.plus ? 'stroke-dasharray="3 6"' : ''}/>`;
      n += q.plus
        ? `<g class="n" data-k="${k}" tabindex="0" role="button" aria-label="Add a sub goal to ${esc(g.t)}"><rect class="hit" x="${q.x - q.w / 2}" y="${q.y - 17}" width="${q.w}" height="34" rx="17" fill="var(--node)" stroke="${col}" stroke-dasharray="4 5" stroke-opacity=".8"/><path d="M${q.x - q.w / 2 + 14} ${q.y}h10m-5 -5v10" stroke="${col}" stroke-width="2.2"/><text x="${q.x + 9}" y="${q.y + 1}" font-size="14" style="fill:var(--mapt, ${col})">Add</text></g>`
        : `<g class="n ${pop == k ? 'pop' : ''}" data-k="${k}" tabindex="0" role="button" aria-label="${esc(q.s.t)}${on ? ', complete' : q.m ? ', ' + q.m + ' done' : ', not done'}"><title>${esc(q.s.t)}</title><rect class="hit ${on ? 'lit2' : ''}" x="${q.x - q.w / 2}" y="${q.y - 17}" width="${q.w}" height="34" rx="17" fill="${on ? col : 'var(--node)'}" stroke="${col}" stroke-opacity="${on ? 1 : 0.45}" stroke-width="1.5" style="--g:${col}"/>${pp ? `<rect x="${q.x - q.w / 2 + 3}" y="${q.y - 14}" width="${Math.max(28, (q.w - 6) * pp)}" height="28" rx="14" fill="${col}" opacity=".28" pointer-events="none"/>` : ''}<text x="${q.m ? q.x - q.w / 2 + 17 : q.x}" y="${q.y + 1}" font-size="14" style="${q.m ? 'text-anchor:start;' : ''}${on ? 'fill:#0a1024;font-weight:700' : ''}">${esc(q.t)}</text>${q.m ? `<text x="${q.x + q.w / 2 - 14}" y="${q.y + 1}" font-size="12" style="text-anchor:end;fill:${on ? '#0a1024' : `var(--mapt, ${col})`}">${q.m}</text>` : ''}</g>`;
    }
    n += `<g class="n" data-k="o${o.i}" tabindex="0" role="button" aria-label="${esc(g.t)}, ${p} percent. ${em ? 'Change it' : g.s.length ? 'Open or close' : 'Tap to complete'}"><circle class="hit ${full ? 'lit2' : ''}" cx="${x}" cy="${y}" r="60" fill="${full ? col : 'var(--node2)'}" style="--g:${col}"/><circle cx="${x}" cy="${y}" r="52" fill="none" stroke="${full ? '#0a102433' : 'var(--track)'}" stroke-width="6"/>${p && !full ? `<circle cx="${x}" cy="${y}" r="52" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(C * p) / 100} ${C}" transform="rotate(-90 ${x} ${y})"/>` : ''}${t.map((w, j) => `<text x="${x}" y="${y + (j - (t.length - 1) / 2) * 18 - (g.s.length || full ? 6 : 0)}" font-size="14.5" style="font-weight:600${full ? ';fill:#0a1024' : ''}">${esc(w)}</text>`).join('')}${g.s.length || full ? `<text x="${x}" y="${y + t.length * 9 + 9}" font-size="12" style="fill:${full ? '#0a1024' : `var(--mapt, ${col})`}">${full ? 'Complete' : nfin(g.s) + ' of ' + g.s.length}</text>` : ''}</g>
  ${em ? `<g class="n" data-k="e${o.i}" tabindex="0" role="button" aria-label="Edit ${esc(g.t)}"><circle class="hit" cx="${x + 43}" cy="${y + 43}" r="15" fill="var(--node2)" stroke="${col}" stroke-opacity=".6"/><path d="M${x + 37} ${y + 49}l1.500 -5 8 -8 3.500 3.500 -8 8z" fill="none" stroke="${col}" stroke-width="1.700" stroke-linejoin="round"/></g>` : ''}`;
  }
  const nm = wrap(mapName(), 10);
  if (em)
    l += `<path d="M0 ${tall && G.length ? G.at(-1).y : 0}V${add}" stroke="var(--soft)" stroke-width="2" stroke-dasharray="4 7"/>`;
  if (em)
    n += `<g class="n" data-k="t" tabindex="0" role="button" aria-label="Rename the map"><circle class="hit" cx="52" cy="52" r="15" fill="var(--node2)" stroke="var(--soft)"/><path d="M46 58l1.5 -5 8 -8 3.5 3.5 -8 8z" fill="none" stroke="var(--ink)" stroke-width="1.7" stroke-linejoin="round"/></g><g class="n" data-k="new" tabindex="0" role="button" aria-label="Add a new goal"><circle class="hit" cy="${add}" r="46" fill="var(--node)" stroke="var(--soft)" stroke-width="2" stroke-dasharray="6 7"/><path d="M-10 ${add - 10}h20m-10 -10v20" stroke="var(--ink)" stroke-width="3"/><text y="${add + 20}" font-size="13">New goal</text></g>`;
  const M = $('#map'),
    W = b - a,
    H = d - c;
  M.setAttribute('viewBox', `${a} ${c} ${W} ${H}`);
  M.style.aspectRatio = W + '/' + H;
  put(
    '#map',
    l +
      `<circle r="70" fill="var(--gold)"/>${nm.map((t, j) => `<text y="${(j - (nm.length - 1) / 2) * 24}" font-size="20" style="fill:var(--ongold);font-weight:700">${esc(t)}</text>`).join('')}` +
      n.replaceAll('1.500', '1.5').replaceAll('3.500', '3.5').replaceAll('1.700', '1.7'),
  );
  const all = S.goals.flatMap((g) => g.s),
    dn = nfin(all);
  $('#mapn').textContent = all.length ? `${dn} of ${all.length} sub goals complete` : '';
}
/* inside a sub goal: it sits in the middle and its steps go around it */
function ring(n) {
  const R = [
      [300, 205],
      [455, 335],
      [610, 465],
      [765, 595],
    ],
    out = [];
  let left = n;
  for (const [rx, ry] of R) {
    const P = [];
    let L = 0;
    for (let i = 0; i <= 360; i++) {
      const a = ((i - 90) * Math.PI) / 180,
        p = [rx * Math.cos(a), ry * Math.sin(a)];
      if (i) L += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
      P.push([...p, L]);
    }
    const cap = Math.floor(L / 126),
      m = Math.min(cap, left);
    for (let k = 0; k < m; k++) {
      const p = P.find((p) => p[2] >= (L * k) / m - 0.01);
      out.push([p[0], p[1]]);
    }
    left -= m;
    if (left <= 0) break;
  }
  return out;
}
/* on a phone the steps go in rows of three under it */
const threes = (n) =>
  [...Array(n)].map((_, i) => {
    const row = Math.floor(i / 3),
      k = Math.min(3, n - row * 3);
    return [((i % 3) - (k - 1) / 2) * 118, 175 + row * 118];
  });
function drawIn(g, q) {
  const gi = S.goals.indexOf(g),
    col = PAL[(g.col ?? gi) % PAL.length],
    l = q.s || [],
    on = fin(q),
    p = part(q),
    tall = phone(),
    cells = l.length + (em ? 1 : 0),
    pos = tall ? threes(cells) : ring(cells),
    C = 2 * Math.PI * 84;
  let a = '',
    n = '',
    mx = tall ? 182 : 470,
    my = tall ? 110 : 310;
  $('#mapback').hidden = false;
  $('#maph').textContent = em
    ? 'Tap + to add steps. Tap a step to rename or delete it.'
    : l.some((x) => x.u)
      ? 'A unit completes when you pass it in the Grades tracker below. You can also tap it.'
      : 'Tap a step when you finish it. When all are done, this completes by itself.';
  $('#mapn').textContent = l.length ? `${l.filter((x) => x.d).length} of ${l.length} done` : on ? 'Done' : '';
  pos.forEach(([x, y], i) => {
    const c = l[i];
    if (!tall) mx = Math.max(mx, Math.abs(x) + 85);
    my = Math.max(my, Math.abs(y) + 85);
    a += `<path d="M0 0L${x} ${y}" stroke="${col}" stroke-width="${c && c.d ? 3.5 : 2}" ${c ? '' : 'stroke-dasharray="4 7"'} opacity="${c && c.d ? 0.8 : 0.32}"/>`;
    if (!c) {
      n += `<g class="n" data-k="+" tabindex="0" role="button" aria-label="Add steps inside ${esc(q.t)}"><circle class="hit" cx="${x}" cy="${y}" r="46" fill="var(--node)" stroke="${col}" stroke-width="2" stroke-dasharray="6 7"/><path d="M${x - 9} ${y - 9}h18m-9 -9v18" stroke="${col}" stroke-width="3"/><text x="${x}" y="${y + 20}" font-size="13">Add steps</text></g>`;
      return;
    }
    const t = wrap(c.t, 13),
      gd = c.u && S.grades.find((x) => x.u == c.u),
      mk = gd && gd.m !== '' && +gd.w > 0 ? (+gd.w >= 100 ? +gd.m + '' : +gd.m + ' so far') : '',
      lift = c.d || mk ? 7 : 0;
    n += `<g class="n ${pop == 'u' + i ? 'pop' : ''}" data-k="u${i}" tabindex="0" role="checkbox" aria-checked="${!!c.d}" aria-label="${esc(c.t)}"><title>${esc(c.t)}</title><circle class="hit ${c.d ? 'lit2' : ''}" cx="${x}" cy="${y}" r="54" fill="${c.d ? col : 'var(--node)'}" stroke="${col}" stroke-opacity="${c.d ? 1 : 0.5}" stroke-width="2" style="--g:${col}"/>${t.map((w, j) => `<text x="${x}" y="${y + (j - (t.length - 1) / 2) * 17 - lift}" font-size="13.5" style="font-weight:600${c.d ? ';fill:#0a1024' : ''}">${esc(w)}</text>`).join('')}${c.d ? `<path d="M${x - 8} ${y + t.length * 8.5 + 9}l6 6 11 -12" fill="none" stroke="#0a1024" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" ${mk ? `transform="translate(-14 0)"` : ''}/>` : ''}${mk ? `<text x="${c.d ? x + 13 : x}" y="${y + t.length * 8.5 + 11}" font-size="13" style="font-weight:700;fill:${c.d ? '#0a1024' : `var(--mapt, ${col})`}">${mk}</text>` : ''}</g>`;
  });
  const t = wrap(q.t, 14),
    M = $('#map');
  const top = tall ? 110 : my;
  M.setAttribute('viewBox', `${-mx} ${-top} ${mx * 2} ${top + my}`);
  M.style.aspectRatio = mx * 2 + '/' + (top + my);
  put(
    '#map',
    `${a}<circle class="${on ? 'lit2' : ''}" r="94" fill="${on ? col : 'var(--node2)'}" style="--g:${col}"/><circle r="84" fill="none" stroke="${on ? '#0a102433' : 'var(--track)'}" stroke-width="8"/>${p && !on ? `<circle r="84" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C * p} ${C}" transform="rotate(-90)"/>` : ''}${t.map((w, j) => `<text y="${(j - (t.length - 1) / 2) * 23 - 10}" font-size="19" style="font-weight:700${on ? ';fill:#0a1024' : ''}">${esc(w)}</text>`).join('')}<text y="${t.length * 11.5 + 10}" font-size="14" style="fill:${on ? '#0a1024' : `var(--mapt, ${col})`}">${on ? 'Complete' : l.length ? l.filter((x) => x.d).length + ' of ' + l.length : q.l ? fill(q.l).t : em ? 'No steps yet' : 'Not done yet'}</text>
 ${em ? `<g class="n" data-k="p" tabindex="0" role="button" aria-label="Edit ${esc(q.t)}"><circle class="hit" cx="68" cy="68" r="17" fill="var(--node2)" stroke="${col}" stroke-opacity=".7"/><path d="M61 75l1.5 -5.5 9 -9 4 4 -9 9z" fill="none" stroke="${col}" stroke-width="1.8" stroke-linejoin="round"/></g>` : ''}${n}`,
  );
}
function swing(v) {
  const m = $('#map');
  m.classList.remove('zin', 'zout');
  void m.getBoundingClientRect();
  m.classList.add(v);
}
const enter = (q) => {
    inn = q;
    drawMap();
    swing('zin');
    $('#mapcard').scrollIntoView({ block: 'nearest' });
  },
  leave = () => {
    if (!inn) return;
    inn = null;
    drawMap();
    swing('zout');
  };
$('#mapback').onclick = leave;
addEventListener('keydown', (e) => {
  if (e.key == 'Escape' && inn && !$('#goals').hidden && !$('#dlg').open) leave();
});
/* one window for a goal with its sub goals, or a sub goal with its steps */
function rowsForm(title, o, ok, extra, label) {
  let rows = o.rows,
    col = o.col;
  const w = o.word;
  ask(
    title,
    [
      ...(o.name != null
        ? [{ k: 't', l: o.label, v: o.name, a: `maxlength="40" placeholder="${esc(o.ph || '')}"` }]
        : []),
      {
        html: `<p class="soft sm" style="margin-bottom:6px">${o.head}</p><div id="gr"></div><button type="button" class="lnk" id="gm" style="margin:2px 0 16px">Add another ${w}</button>${col != null ? '<p class="soft sm" style="margin-bottom:7px">Colour</p><div class="sw" id="gcol" style="margin-bottom:14px"></div>' : ''}`,
      },
      ...(o.was != null ? [{ k: 'was', l: 'I already finished these', type: 'checkbox', v: o.was }] : []),
      ...(o.grade != null
        ? [{ k: 'gr', l: 'These are uni units. Add them to my grades tracker', type: 'checkbox', v: o.grade }]
        : []),
    ],
    (v) =>
      ok(
        v,
        rows
          .filter((r) => r.t.trim())
          .map((r) =>
            Object.assign(r.s || { d: !!v.was }, { t: r.t.trim() }, o.note ? { n: (r.n || '').trim() } : {}),
          ),
        col,
      ),
    extra || [],
    label,
  );
  const draw = (f) => {
      $('#gr').innerHTML = rows
        .map(
          (r, j) =>
            `<div class="row grw"><input data-j="${j}" maxlength="60" aria-label="${w} ${j + 1}" placeholder="${esc((o.eg && o.eg[j]) || '')}" value="${esc(r.t)}">${o.note ? `<input data-n="${j}" maxlength="120" aria-label="Note for ${w} ${j + 1}" placeholder="Note" value="${esc(r.n || '')}"><button type="button" class="x" data-u="${j}" aria-label="Move ${w} ${j + 1} up" ${j ? '' : 'disabled'}>&uarr;</button>` : ''}<button type="button" class="x" data-r="${j}" aria-label="Remove ${w} ${j + 1}">&times;</button></div>`,
        )
        .join('');
      if (f != null) $(`#gr [data-j="${f}"]`)?.focus();
    },
    cols = () => {
      if (col != null)
        $('#gcol').innerHTML = PAL.map(
          (c, j) =>
            `<button type="button" data-c="${j}" style="background:${c}" aria-label="Colour ${j + 1}" aria-pressed="${j == col}"></button>`,
        ).join('');
    };
  draw();
  cols();
  $('#gr').oninput = (e) => {
    const { j, n } = e.target.dataset;
    if (j) rows[j].t = e.target.value;
    else rows[n].n = e.target.value;
  };
  $('#gr').onclick = (e) => {
    const b = e.target.closest('[data-r]'),
      u = e.target.closest('[data-u]');
    if (u) {
      const j = +u.dataset.u;
      rows.splice(j - 1, 0, rows.splice(j, 1)[0]);
      draw();
      ($(`#gr [data-u="${j - 1}"]:not(:disabled)`) || $('#gr [data-u="1"]')).focus();
    } else if (b) {
      rows.splice(+b.dataset.r, 1);
      draw();
    }
  };
  $('#gr').onkeydown = (e) => {
    if (e.key == 'Enter' && e.target.dataset.j) {
      e.preventDefault();
      const j = +e.target.dataset.j + 1;
      if (j == rows.length && e.target.value.trim()) rows.push({ t: '' });
      draw(Math.min(j, rows.length - 1));
    }
  };
  $('#gm').onclick = () => {
    rows.push({ t: '' });
    draw(rows.length - 1);
  };
  if (col != null)
    $('#gcol').onclick = (e) => {
      const c = e.target.dataset.c;
      if (c != null) {
        col = +c;
        cols();
      }
    };
  (o.name != null ? $('#db [name=t]') : $('#gr input')).focus();
}
const twice = (what, f) => {
  let sure = 0;
  return [
    'Delete ' + what,
    () => {
      if (!sure++) {
        $('#de').textContent =
          `This deletes the ${what} and everything inside it. Press Delete ${what} again to do it.`;
        return;
      }
      f();
      $('#dlg').close();
    },
    1,
  ];
};
function goalForm(g) {
  const n = !g,
    i = n ? S.goals.length : S.goals.indexOf(g);
  rowsForm(
    n ? 'New goal' : 'Edit goal',
    {
      name: g?.t || '',
      label: 'Goal',
      ph: 'Like Run a half marathon',
      head: 'Sub goals',
      word: 'sub goal',
      eg: ['Sub goal 1', 'Sub goal 2', 'Sub goal 3'],
      rows: n ? [{ t: '' }, { t: '' }, { t: '' }] : g.s.map((s) => ({ t: s.t, s })),
      col: n
        ? [...PAL.keys()].sort(
            (a, b) =>
              S.goals.filter((x, j) => (x.col ?? j) % 8 == a).length -
                S.goals.filter((x, j) => (x.col ?? j) % 8 == b).length || a - b,
          )[0]
        : (g.col ?? i) % 8,
    },
    (v, s, col) => {
      if (!v.t) return 'Give your goal a name.';
      if (n) S.goals.push({ t: v.t, s, col });
      else {
        Object.assign(g, { t: v.t, s, col });
        if (s.length) delete g.d;
      }
      save();
      drawGoals();
    },
    n
      ? []
      : [
          twice('goal', () => {
            S.goals.splice(i, 1);
            save();
            drawGoals();
          }),
        ],
    n ? 'Add goal' : 'Update',
  );
}
function subForm(g, q) {
  rowsForm(
    'Edit sub goal',
    {
      name: q.t,
      label: 'Sub goal',
      head: 'Steps inside',
      word: 'step',
      rows: (q.s || []).map((s) => ({ t: s.t, s })),
    },
    (v, s) => {
      if (!v.t) return 'Give it a name.';
      const lk = (q.s || []).some((x) => x.u);
      q.t = v.t;
      if (s.length) q.s = s;
      else delete q.s;
      if (lk)
        s.forEach((x) => {
          if (!x.u) linkUnit(S, x);
        });
      save();
      drawGoals();
    },
    [
      twice('sub goal', () => {
        g.s.splice(g.s.indexOf(q), 1);
        inn = null;
        save();
        drawGoals();
      }),
    ],
    'Update',
  );
}
function addSteps(g, q) {
  const uni = /year|semester|degree|master/i.test(q.t + ' ' + g.t);
  rowsForm(
    'Steps inside ' + q.t,
    {
      head: uni
        ? 'Type each unit. Press Enter for the next one.'
        : 'Type each step. Press Enter for the next one.',
      word: 'step',
      eg: uni ? ['Unit 1', 'Unit 2', 'Unit 3', 'Unit 4'] : ['Step 1', 'Step 2', 'Step 3'],
      rows: Array.from({ length: uni ? 4 : 3 }, () => ({ t: '' })),
      was: !has(q) && !!q.d,
      grade: has(q) ? q.s.some((x) => x.u) : DEG.test(g.t) || /year|semester|trimester/i.test(q.t),
    },
    (v, s) => {
      if (!s.length) return 'Type at least one step.';
      if (v.gr) s.forEach((x) => linkUnit(S, x));
      q.s = [...(q.s || []), ...s];
      save();
      drawGoals();
      if (v.gr) [...S.grades].forEach((x) => passed(x) && gradeCheck(x));
    },
    [],
    'Add them',
  );
}
const linkFields = (l) => [
  {
    k: 'h',
    l: 'How does it fill up?',
    type: 'select',
    v: l ? l.h : '',
    o: [['', 'I tick it myself'], ...S.habits.map((h) => [h.id, `By itself, from the habit ${h.n}`])],
  },
  {
    pair: [
      { k: 'n', l: 'How many times', type: 'number', v: l ? l.n : 3, a: 'min="1" max="999"' },
      {
        k: 'w',
        l: 'Counted',
        type: 'select',
        v: l ? l.w : 4,
        o: [
          [0, 'In total'],
          [1, 'Every week, for 1 week'],
          [4, 'Every week, for 4 weeks'],
          [8, 'Every week, for 8 weeks'],
          [12, 'Every week, for 12 weeks'],
        ],
      },
    ],
  },
];
/* the times only matter once a habit is chosen */
const linkShow = () => {
  const h = $('#db [name=h]'),
    p = $('#db .pair'),
    f = () => (p.hidden = h.value === '');
  h.onchange = f;
  f();
};
function setLink(q, v) {
  if (v.h === '') {
    if (q.l) q.d = fin(q);
    delete q.l;
    return;
  }
  const n = Math.max(1, Math.round(+v.n) || 1),
    w = +v.w;
  if (w && n > 7) return 'A week has 7 days. Choose 7 or fewer, or count in total.';
  q.l = { h: +v.h, n, w, from: q.l && q.l.h == +v.h ? q.l.from : wkOf(TODAY) * 7 };
}
$('#mlink').onclick = () => {
  const q = inn;
  ask(
    'Link to a habit',
    [
      {
        html: `<p class="soft" style="margin-bottom:12px">${esc(q.t)} can count a habit for you, from this week on.</p>`,
      },
      ...linkFields(q.l),
    ],
    (v) => {
      const er = setLink(q, v);
      if (er) return er;
      save();
      drawGoals();
    },
  );
  linkShow();
};
const addSub = (g) => {
  ask(
    'New sub goal',
    [
      { html: `<p class="soft" style="margin-bottom:12px">For ${esc(g.t)}</p>` },
      { k: 't', l: 'What is the next thing to reach?', v: '', a: 'maxlength="60"' },
      ...linkFields(),
    ],
    (v) => {
      if (!v.t) return 'Type the sub goal first.';
      const q = { t: v.t, d: false },
        er = setLink(q, v);
      if (er) return er;
      g.s.push(q);
      delete g.d;
      save();
      drawGoals();
    },
    [],
    'Add it',
  );
  linkShow();
};
let tt = null;
function say(t) {
  toast(t, () => {});
  $('#toast button').remove();
}
/* delete from a list, with Undo that puts each thing back where it was */
function drop(list, test) {
  const gone = S[list].map((x, i) => [i, x]).filter(([, x]) => test(x));
  S[list] = S[list].filter((x) => !test(x));
  all();
  const x = gone[0][1];
  toast(gone.length > 1 ? `${gone.length} deleted.` : `${x.title || x.t || x.n} deleted.`, () => {
    for (const [i, x] of gone) S[list].splice(i, 0, x);
  });
}
function toast(t, undo) {
  clearTimeout(tt);
  const b = $('#toast');
  b.innerHTML = `<span>${esc(t)}</span><button class="lnk">Undo</button>`;
  b.hidden = false;
  b.lastChild.onclick = () => {
    undo();
    all();
    b.hidden = true;
  };
  tt = setTimeout(() => (b.hidden = true), 6000);
}
function flip(o, g, k) {
  const was = pct(g),
    q = inn,
    qw = q && fin(q);
  o.d = !o.d;
  if (q) q.d = fin(q);
  pop = o.d ? k : null;
  save();
  drawGoals();
  pop = null;
  toast(
    !o.d
      ? o.t + ' is not done now.'
      : pct(g) == 100 && was < 100
        ? g.t + ' is complete. Well done!'
        : q && fin(q) && !qw
          ? q.t + ' is complete!'
          : o.t + ' is done.',
    () => {
      o.d = !o.d;
      if (q) q.d = fin(q);
    },
  );
}
function mode(v, keep = true) {
  if (v) {
    before = JSON.stringify([S.goals, S.mapn || '']);
    gBefore = JSON.stringify(S.grades);
    em = true;
  } else {
    if (!keep) {
      const o = JSON.parse(before);
      S.goals = o[0];
      S.grades = JSON.parse(gBefore);
      gSig = '';
      o[1] ? (S.mapn = o[1]) : delete S.mapn;
      inn = null;
    }
    em = false;
    if (inn && !has(inn)) inn = null;
    save();
  }
  $('#toast').hidden = true;
  $('#mapcard').classList.toggle('editing', em);
  $('#medit').hidden = em || !S.goals.length;
  $('#msave').hidden = $('#mcancel').hidden = !em;
  $('#mcancel').textContent = 'Cancel';
  drawGoals();
}
$('#medit').onclick = () => mode(true);
$('#msave').onclick = () => mode(false);
$('#mcancel').onclick = () => {
  const b = $('#mcancel');
  if (JSON.stringify([S.goals, S.mapn || '']) != before && b.textContent == 'Cancel') {
    b.textContent = 'Throw away changes?';
    setTimeout(() => {
      if (em) b.textContent = 'Cancel';
    }, 4000);
  } else mode(false, false);
};
const mapAct = (k) => {
  if (inn) {
    const q = inn,
      g = S.goals.find((g) => g.s.includes(q));
    if (k == '+') addSteps(g, q);
    else if (k == 'p' || em) subForm(g, q);
    else flip(q.s[+k.slice(1)], g, k);
    return;
  }
  if (k == 'new') return goalForm();
  if (k == 't')
    return ask(
      'Name of your map',
      [{ k: 't', l: 'Name', v: mapName(), a: 'maxlength="30"' }],
      (v) => {
        if (!v.t) return 'Give it a name.';
        S.mapn = v.t;
        save();
        drawGoals();
      },
      [],
      'Update',
    );
  const g = S.goals[+k.slice(1).split('_')[0]];
  if (k[0] == 'e') goalForm(g);
  else if (k[0] == 'a') addSub(g);
  else if (k[0] == 'o') {
    if (em) goalForm(g);
    else if (!g.s.length) flip(g, g, k);
    else {
      g.c ? delete g.c : (g.c = 1);
      save();
      drawMap();
    }
  } else {
    const q = g.s[+k.split('_')[1]];
    if (em || has(q)) enter(q);
    else if (q.l) {
      const f = fill(q.l);
      say(`${q.t} fills by itself from ${f.hab ? f.hab.n : 'a habit'}: ${f.t}.`);
    } else flip(q, g, k);
  }
};
$('#map').onclick = (e) => {
  const n = e.target.closest('.n');
  n && mapAct(n.dataset.k);
};
$('#map').onkeydown = (e) => {
  const n = e.target.closest('.n');
  if (n && (e.key == 'Enter' || e.key == ' ')) {
    e.preventDefault();
    mapAct(n.dataset.k);
  }
};
function drawGoals() {
  tidyGrades();
  $('#goalbars').innerHTML =
    S.goals
      .map(
        (g, i) =>
          `<div><div class="row" style="justify-content:space-between"><b>${esc(g.t)}</b><span class="soft sm num">${pct(g)}%</span></div><div class="bar" style="margin:7px 0"><i style="width:${pct(g)}%;background:${PAL[(g.col ?? i) % PAL.length]}"></i></div><span class="soft sm">${esc(g.s.length ? ((q) => (!q ? 'All sub goals done' : has(q) ? q.t + ': ' + q.s.find((x) => !x.d).t : q.t))(g.s.find((s) => !fin(s))) : 'Add some sub goals')}</span></div>`,
      )
      .join('') || '<p class="empty">Open the goal map to add your first goal.</p>';
  drawMap();
}
/* draw again when the font is here, because the words decide the size of each branch */
addEventListener('load', () => document.fonts?.ready.then(() => drawMap()));
const spot = (u) => {
  for (const g of S.goals) for (const q of g.s) for (const x of q.s || []) if (x.u == u) return { g, q, x };
};
/* the map is the boss for names. A unit removed from the map leaves the tracker, unless it already has marks */
function tidyGrades() {
  let ch = false;
  S.grades = S.grades.filter((g) => {
    if (!g.u) return true;
    const p = spot(g.u);
    if (p) {
      if (g.n != p.x.t) {
        g.n = p.x.t;
        ch = true;
      }
      return true;
    }
    ch = true;
    if (g.m === '' || (!+g.m && !+g.w)) return false;
    delete g.u;
    return true;
  });
  if (ch) save();
  const sg =
    JSON.stringify(S.grades.map((g) => [g.n, g.u])) +
    S.goals.map((g) => g.s.map((q) => q.t + (q.s || []).map((x) => x.d + '')));
  if (sg != gSig && !$('#grades').contains(document.activeElement)) {
    gSig = sg;
    drawGrades();
  }
}
function drawGrades() {
  const gs = [],
    by = new Map();
  S.goals.forEach((g) =>
    g.s.forEach((q) =>
      (q.s || []).forEach((x) => {
        const k = x.u ? S.grades.findIndex((y) => y.u == x.u) : -1;
        if (k >= 0) {
          if (!by.has(q)) {
            const o = { t: q.t, l: [] };
            by.set(q, o);
            gs.push(o);
          }
          by.get(q).l.push(k);
        }
      }),
    ),
  );
  const oth = S.grades.map((g, i) => i).filter((i) => !S.grades[i].u);
  if (oth.length) gs.push({ t: gs.length ? 'Other units' : '', l: oth });
  const row = (i) => {
    const g = S.grades[i];
    return `<div class="gr" data-i="${i}"><input type="text" value="${esc(g.n)}" data-f="n" maxlength="60" aria-label="Unit name">${[
      ['m', 'mark so far'],
      ['w', 'percent marked'],
      ['t', 'target'],
    ]
      .map(
        (f) =>
          `<input type="number" min="0" max="100" value="${esc(g[f[0]])}" data-f="${f[0]}" aria-label="${esc(g.n)} ${f[1]}">`,
      )
      .join('')}<span></span><button class="x" aria-label="Delete ${esc(g.n)}">&times;</button></div>`;
  };
  $('#grades').innerHTML = gs.length
    ? '<div class="gr hd"><span>Unit</span><span>Mark so far</span><span>% marked</span><span>Target</span><span>What you need</span><span></span></div>' +
      gs.map((o) => (o.t ? `<h3 class="gh">${esc(o.t)}</h3>` : '') + o.l.map(row).join('')).join('')
    : '<p class="empty">Units you add to a uni goal in the map appear here by themselves.</p>';
  need();
}
const passed = (g) => g.m !== '' && +g.w >= 100 && +g.m >= S.pass;
const need = () => {
  $$('#grades .gr[data-i]').forEach((r) => {
    const g = S.grades[r.dataset.i],
      m = +g.m,
      w = Math.min(100, +g.w),
      t = +g.t,
      f = (x) => +x.toFixed(1),
      n = (t - (m * w) / 100) / (1 - w / 100),
      p = (S.pass - (m * w) / 100) / (1 - w / 100),
      st = g.u && spot(g.u);
    let o;
    if (w >= 100)
      o =
        g.m === ''
          ? st && st.x.d
            ? 'Done. Add your mark if you like'
            : 'Type your final mark'
          : m >= S.pass
            ? `Passed with ${f(m)}`
            : `Not passed, ${f(m)}`;
    else if (st && st.x.d) o = 'Done in your map';
    else
      o =
        (n <= 0
          ? 'Target already reached'
          : n > 100
            ? 'Target is out of reach'
            : `${f(n)} on the rest for ${f(t)}`) +
        (w <= 0
          ? ''
          : p <= 0
            ? '. Enough to pass'
            : p > 100
              ? '. A pass is out of reach'
              : `. ${f(p)} to pass`);
    r.children[4].textContent = o;
    r.children[4].style.color = w >= 100 && g.m !== '' ? (m >= S.pass ? 'var(--gold)' : 'var(--bad)') : '';
  });
  const d = S.grades.filter((g) => g.m !== '' && +g.w >= 100);
  $('#gavg').textContent = d.length
    ? `${d.filter(passed).length} passed, average ${+(d.reduce((a, g) => a + +g.m, 0) / d.length).toFixed(1)}`
    : '';
  $('#gpass').textContent = 'Pass mark ' + S.pass;
};
/* pass a unit here and it completes in the map */
function gradeCheck(g) {
  if (g.m === '') return;
  const ok = passed(g),
    p = g.u && spot(g.u);
  if (ok == !!g.p) return;
  const was = p && p.x.d,
    wq = p && fin(p.q),
    set = (v) => {
      p.x.d = v;
      p.q.d = fin(p.q);
    };
  if (ok) g.p = 1;
  else delete g.p;
  if (p && p.x.d != ok) {
    set(ok);
    toast(
      !ok
        ? g.n + ' is not complete in your map now.'
        : fin(p.q) && !wq
          ? `${g.n} passed, and ${p.q.t} is complete!`
          : g.n + ' passed. It is complete in your map.',
      () => {
        set(was);
        need();
      },
    );
  }
  save();
  drawGoals();
  need();
}
let gt = null;
$('#grades').oninput = (e) => {
  const g = S.grades[e.target.closest('.gr').dataset.i],
    f = e.target.dataset.f;
  g[f] = e.target.value;
  if (f == 'n' && g.u && g.n.trim()) {
    spot(g.u).x.t = g.n.trim();
  }
  save();
  need();
  clearTimeout(gt);
  if (f != 'n') gt = setTimeout(() => gradeCheck(g), 900);
};
$('#grades').onchange = (e) => {
  const g = S.grades[e.target.closest('.gr').dataset.i];
  clearTimeout(gt);
  if (e.target.dataset.f == 'n') {
    if (!g.n.trim()) g.n = e.target.value = g.u ? spot(g.u).x.t : 'Unit';
    save();
    drawGoals();
  } else gradeCheck(g);
};
$('#grades').onclick = (e) => {
  const b = e.target.closest('.x');
  if (b && confirmTwice(b)) {
    const g = S.grades.splice(+b.closest('.gr').dataset.i, 1)[0],
      p = g.u && spot(g.u);
    if (p) delete p.x.u;
    save();
    drawGrades();
  }
};
$('#gradd').onclick = () => {
  S.grades.push({ n: 'New unit', m: '', w: 0, t: 85 });
  save();
  drawGrades();
  const i = $$('#grades [data-f=n]').pop();
  i.focus();
  i.select();
};
$('#gpass').onclick = () =>
  ask(
    'Pass mark',
    [
      {
        k: 'p',
        l: 'The mark you need to pass a unit',
        type: 'number',
        v: S.pass,
        a: 'min="1" max="100" required',
      },
    ],
    (v) => {
      S.pass = Math.max(1, Math.min(100, +v.p || 50));
      save();
      S.grades.forEach(gradeCheck);
      need();
    },
  );
function confirmTwice(b) {
  if (b.dataset.sure) return true;
  b.dataset.sure = 1;
  b.textContent = 'Sure?';
  b.style.fontSize = '13px';
  setTimeout(() => {
    if (b.isConnected) {
      delete b.dataset.sure;
      b.innerHTML = '&times;';
      b.style.fontSize = '';
    }
  }, 2500);
  return false;
}
