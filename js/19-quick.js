/* ---------- quick add and search, from any screen ---------- */
/* put one line where it belongs. The same rules sort Clear your head */
function readLine(line, want) {
  if (want == 'money' && !/\$\s?\d/.test(line)) line = line.replace(/\d[\d,]*(\.\d{1,2})?/, '$$$&');
  const cost = want && want != 'money' ? null : parseSpend(line);
  if (cost) return { to: 'money', ...cost };
  if (want == 'money') return { to: 'money', a: 0 };
  const p = parse(line);
  return (want || (p.day == null && p.time == null ? 'todo' : 'event')) == 'todo'
    ? { to: 'todo', t: want == 'todo' ? line.trim() : p.t }
    : { to: 'event', p };
}
function place(r) {
  const list = r.to == 'money' ? 'spend' : r.to == 'todo' ? 'todos' : 'events',
    n = S[list].length;
  if (r.to == 'money') S.spend.push({ id: nid(), a: r.a, t: r.t, day: r.day, cat: r.cat });
  else if (r.to == 'todo') S.todos.push({ id: nid(), t: r.t, done: false });
  else addEvent(r.p);
  const ids = S[list].slice(n).map((x) => x.id);
  return () => (S[list] = S[list].filter((x) => !ids.includes(x.id)));
}
const dayName = (d) =>
  d == TODAY ? 'today' : d == TODAY + 1 ? 'tomorrow' : d == TODAY - 1 ? 'yesterday' : long(d);
function sayLine(r) {
  if (r.to == 'money')
    return r.a
      ? `${cents(r.a)}, ${r.t}. ${catOf(r.cat).n}, ${dayName(r.day)}.`
      : 'Add an amount, like 12 lunch.';
  if (r.to == 'todo') return `${r.t}. On your to do list.`;
  const p = r.p;
  return `${p.t}. ${p.every ? 'Every week from ' : ''}${dayName(p.day ?? TODAY)}${p.time != null ? ` at ${clock(p.time)}` : ''}${p.end ? ` to ${clock(p.end)}` : ''}.`;
}
/* everything you can find, with what to do when you choose it */
function findAll(q) {
  const w = q.toLowerCase().split(/\s+/).filter(Boolean),
    out = [],
    hit = (t) => {
      const s = String(t).toLowerCase();
      return w.every((x) => s.includes(x));
    },
    add = (t, sub, f, rank) =>
      hit(t + ' ' + (sub || '')) &&
      out.push({ t, sub, f, r: rank + (String(t).toLowerCase().startsWith(w[0]) ? 0 : 0.5) });
  const week = (d, k) => () => {
    wk = wkOf(d);
    vd = wd(d);
    vm = 'week';
    drawWeek();
    go('week');
    flash(`#cal [data-k="${CSS.escape(k)}"]`);
  };
  for (const s of SC) if (S.show[s[0]] !== 0) add(s[1], 'Screen', () => go(s[0]), 0);
  add('Your tree', 'Year', () => (go('year'), flash('#tcard')), 0);
  if (storyMonths().length) add('Your month as a story', 'Play', () => openStory(), 0);
  add('Settings', 'Screen', () => settings(), 0);
  for (const e of S.events)
    add(
      e.title,
      `${dayName(e.day)}, ${clock(e.start)}${e.x ? ', cancelled' : ''}`,
      week(e.day, 'v' + e.id),
      e.day >= TODAY ? 1 + (e.day - TODAY) / 1000 : 4 + (TODAY - e.day) / 1000,
    );
  for (const p of gShow(TODAY, TODAY + 240))
    add(
      p.title,
      `${dayName(p.day)}${p.all ? '' : ', ' + clock(p.start)}, Google`,
      week(p.day, `g${p.id}_${p.day}`),
      1 + (p.day - TODAY) / 1000,
    );
  for (const t of S.todos)
    add(
      t.t,
      t.done ? 'To do, done' : 'To do',
      () => {
        if (t.done) showDone = true;
        drawTodo();
        go('today');
        flash(`#todo [data-k="t${t.id}"]`);
      },
      t.done ? 4 : 1,
    );
  S.habits.forEach((h, i) => add(h.n, 'Habit', () => (go('today'), flash(`#habits [data-k="h${i}"]`)), 1));
  S.goals.forEach((g, i) => {
    const open = (q) => () => {
      go('goals');
      inn = null;
      if (q) enter(q);
      else drawMap();
      flash('#mapcard');
    };
    add(g.t, 'Goal', open(), 1);
    g.s.forEach((s) => {
      add(s.t, `Sub goal of ${g.t}`, open(has(s) ? s : null), 2);
      (s.s || []).forEach((x) => add(x.t, `Step in ${s.t}`, open(s), 2));
    });
  });
  for (const u of S.due)
    add(u.t, `Due ${dayName(u.day)}`, () => (go('today'), flash('[data-card=due]')), u.day >= TODAY ? 1 : 4);
  for (const b of S.bills) add(b.t, `Bill, ${cents(b.a)}`, () => (go('money'), flash('#mbills')), 2);
  /* the same expense many times shows once, the newest */
  const paid = new Map([...S.spend].sort((x, y) => x.day - y.day).map((x) => [x.t.toLowerCase(), x]));
  for (const x of paid.values())
    add(
      x.t,
      `${cents(x.a)}, ${dayName(x.day)}`,
      () => {
        my = date(x.day).getFullYear();
        mm = date(x.day).getMonth();
        drawMoney();
        go('money');
        flash(`#mlist [data-id="${x.id}"]`);
      },
      3 + (TODAY - x.day) / 1000,
    );
  S.roads.forEach((r, i) => {
    const f = () => (go('roads'), flash(`#roadlist > :nth-child(${i + 1})`));
    if (S.show.roads === 0) return;
    add(r.t, 'Road', f, 2);
    r.s.forEach((s) => add(s.t, `Stop on ${r.t}`, f, 2));
  });
  for (const d in S.log)
    if (S.log[d].line)
      add(
        S.log[d].line,
        `Your line, ${dayName(+d)}`,
        () =>
          ask(
            'One line a day',
            [
              {
                html: `<p style="margin-bottom:6px">${esc(S.log[d].line)}</p><p class="soft sm" style="margin-bottom:16px">${long(+d)}</p>`,
              },
            ],
            () => {},
            [],
            'Okay',
          ),
        5,
      );
  for (const x of S.since)
    add(x.t, `Days since, ${sinceDays(x)}`, () => (go('today'), flash('[data-card=since]')), 1);
  for (const m of MEDALS)
    add(
      m.n,
      S.medals[m.id] != null ? 'Medal, earned' : 'Medal',
      () => ((mPick = m.id), go('overview'), flash('#mcard')),
      4,
    );
  for (const p of V) if (p.t) add(p.t, 'Vision board', () => (go('overview'), flash('#vcard')), 3);
  return out.sort((a, b) => a.r - b.r).slice(0, 7);
}
/* show where the thing is */
function flash(sel) {
  const el = $(sel);
  if (!el) return;
  el.scrollIntoView({ block: el.offsetHeight > innerHeight * 0.7 ? 'start' : 'center' });
  if (motion() == 'off') return;
  el.animate(
    [
      { outline: '3px solid var(--gold)', outlineOffset: '2px' },
      { outline: '3px solid var(--gold)', outlineOffset: '6px', offset: 0.7 },
      { outline: '3px solid transparent', outlineOffset: '10px' },
    ],
    { duration: 1800, easing: 'ease-out' },
  );
}
let qWant = '',
  qSel = -1,
  qHits = [];
function drawQuick() {
  const v = $('#qi').value.trim(),
    r = v && readLine(v, qWant);
  $('#qto').hidden = !v;
  $$('#qto button').forEach((b) => b.setAttribute('aria-pressed', !!r && b.dataset.to == r.to));
  $('#qsay').textContent = r
    ? sayLine(r)
    : 'Try “Dentist fri 4pm”, “$12 lunch” or “Buy flowers”. Or type a word to find something.';
  $('#qgo').disabled = !r || (r.to == 'money' && !r.a);
  qHits = v.length > 1 ? findAll(v) : [];
  qSel = Math.min(qSel, qHits.length - 1);
  $('#qr').innerHTML = qHits.length
    ? `<h3 class="soft sm">Found in Aurora</h3>${qHits.map((h, i) => `<button type="button" id="qr${i}" data-i="${i}" role="option" aria-selected="${i == qSel}"><b class="cutt">${esc(h.t)}</b><span class="soft sm">${esc(h.sub)}</span></button>`).join('')}`
    : '';
  $('#qi').setAttribute('aria-activedescendant', qSel >= 0 ? 'qr' + qSel : '');
}
function openQuick() {
  if ($('#dlg').open || $('#quick').open || $('#story').open || gs || !$('#play').hidden) return;
  qWant = '';
  qSel = -1;
  $('#qi').value = '';
  drawQuick();
  $('#quick').showModal();
  $('#qi').focus();
}
$('#qadd').onclick = openQuick;
$('#qi').oninput = () => {
  qSel = -1;
  if (!$('#qi').value.trim()) qWant = '';
  drawQuick();
};
$('#qto').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  qWant = b.dataset.to;
  drawQuick();
  $('#qi').focus();
};
const qOpen = (i) => {
  const h = qHits[i];
  $('#quick').close();
  h.f();
};
$('#qr').onclick = (e) => {
  const b = e.target.closest('[data-i]');
  if (b) qOpen(+b.dataset.i);
};
$('#qi').onkeydown = (e) => {
  if (e.key != 'ArrowDown' && e.key != 'ArrowUp') return;
  e.preventDefault();
  qSel = Math.max(-1, Math.min(qHits.length - 1, qSel + (e.key == 'ArrowDown' ? 1 : -1)));
  drawQuick();
};
$('#qf').onsubmit = (e) => {
  e.preventDefault();
  if (qSel >= 0) return qOpen(qSel);
  const v = $('#qi').value.trim(),
    r = v && readLine(v, qWant);
  if (!r || (r.to == 'money' && !r.a)) return;
  const undo = place(r);
  $('#quick').close();
  all();
  toast(
    `Added to ${{ event: 'your calendar', todo: 'your list', money: 'Money' }[r.to]}. ${sayLine(r)}`,
    undo,
  );
};
$('#quick').addEventListener('close', () => $('#quick').open || $('#qi').blur());
$('#quick').onclick = (e) => {
  if (e.target.id == 'quick' || e.target.closest('[data-qx]')) $('#quick').close();
};
addEventListener('keydown', (e) => {
  /* after closing, the browser can leave the focus on the hidden box for a moment: that is not typing */
  const el = document.activeElement,
    typing = /^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName) && (el.id != 'qi' || $('#quick').open);
  if ((e.key == '/' && !typing) || (e.key.toLowerCase() == 'k' && (e.ctrlKey || e.metaKey))) {
    e.preventDefault();
    openQuick();
  }
});
