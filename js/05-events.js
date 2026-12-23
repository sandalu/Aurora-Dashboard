/* ---------- quick text to calendar ---------- */
function parse(line) {
  let s = ' ' + line.trim() + ' ',
    day = null,
    time = null,
    end = null,
    every = false,
    m;
  if (/\s(?:every|each)\s+(?:mon|tue|wed|thu|fri|sat|sun)/i.test(s)) {
    every = true;
    s = s.replace(/\s(?:every|each)\s+/i, ' ');
  }
  if (
    (m = s.match(
      /\s(?:from\s+)?(\d{1,2})(?:[:.](\d\d))?\s?(am|pm)?\s?(?:to|till|until|-)\s?(\d{1,2})(?:[:.](\d\d))?\s?(am|pm)\s/i,
    ))
  ) {
    const h = (a, b, c) => (a % 12) + (/pm/i.test(c) ? 12 : 0) + (+b || 0) / 60;
    let b = h(+m[4], m[5], m[6]) || 24,
      a = h(+m[1], m[2], m[3] || m[6]);
    if (!m[3] && a >= b) a = h(+m[1], m[2], 'am');
    if (+m[1] < 13 && +m[4] < 13 && a < b) {
      time = a;
      end = b;
      s = s.replace(m[0], ' ');
    }
  }
  if (time == null)
    if ((m = s.match(/\s(?:at\s+)?(\d{1,2})(?:[:.](\d\d))?\s?(am|pm)\s/i))) {
      const h = +m[1],
        mi = +(m[2] || 0);
      if (h >= 1 && h <= 12 && mi < 60) {
        time = (h % 12) + (/pm/i.test(m[3]) ? 12 : 0) + mi / 60;
        s = s.replace(m[0], ' ');
      }
    }
  if (
    (m = s.match(
      /\s(?:on\s+)?(today|tonight|tomorrow|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:rs?(?:day)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\s/i,
    ))
  ) {
    const w = m[1].toLowerCase();
    day = /^to(day|night)/.test(w)
      ? TODAY
      : w == 'tomorrow'
        ? TODAY + 1
        : wkOf(TODAY) * 7 + DN.findIndex((d) => w.startsWith(d.toLowerCase()));
    if (day < TODAY) day += 7;
    s = s.replace(m[0], ' ');
  }
  const t = s.trim().replace(/\s+/g, ' ');
  return { t: t ? t[0].toUpperCase() + t.slice(1) : 'Untitled', day, time, end, every };
}
const jobs = () => S.jobs.filter((j) => !j.off),
  jobOf = (e) => S.jobs.find((j) => j.id == e.job) || S.jobs[0],
  jobIn = (t) => jobs().find((j) => (' ' + t.toLowerCase() + ' ').includes(' ' + j.n.toLowerCase() + ' '));
/* pick a type from the words. Names of your own types win over the built in words */
function kindOf(t) {
  const words = ' ' + t.toLowerCase() + ' ',
    own = S.types.find((x) => x.id != 'shift' && words.includes(' ' + x.n.toLowerCase() + ' '));
  if (/\bshift\b/i.test(t) || jobIn(t)) return 'shift';
  if (own) return own.id;
  if (KIND.uni && /lecture|tutorial|assignment|study|exam|quiz/i.test(t)) return 'uni';
  if (KIND.gym && /gym|workout|upper body|lower body/i.test(t)) return 'gym';
  return /\bwork\b/i.test(t) ? 'shift' : 'life';
}
const H0 = 5,
  H1 = 24,
  PX = 36;
function addEvent(p) {
  const k = kindOf(p.t),
    dur = p.end ? p.end - p.time : k == 'shift' ? 4 : k == 'life' ? 0.5 : 1,
    st = p.time ?? Math.min(21, Math.ceil(nowH()));
  const sid = p.every ? nid() : 0;
  for (let i = 0; i < (p.every ? 12 : 1); i++)
    S.events.push({
      id: nid(),
      day: (p.day ?? TODAY) + i * 7,
      start: Math.max(H0, Math.min(st, H1 - dur)),
      dur,
      title: p.t,
      kind: k,
      done: false,
      sid,
      ...(k == 'shift' ? { job: (jobIn(p.t) || jobs()[0] || S.jobs[0]).id } : {}),
    });
}
const live = (e) => !e.x,
  WHY = { cancel: 'Cancelled', sick: 'Sick', other: 'Not going' };
const endOf = (e) => e.start + e.dur,
  hasPlan = (e) => e.pd != null && Math.abs(e.pd - e.dur) > 0.001;
function realEnd(e, end) {
  if (e.pd == null) e.pd = e.dur;
  e.dur = end - e.start;
  if (!hasPlan(e)) delete e.pd;
}
const extra = (e) =>
  hasPlan(e)
    ? e.dur > e.pd
      ? len(e.dur - e.pd) + ' longer than planned'
      : len(e.pd - e.dur) + ' shorter than planned'
    : '';
function back(e) {
  delete e.x;
  delete e.ph;
}
function cancel(e) {
  ask(
    'This is not happening',
    [
      {
        html: `<p style="margin-bottom:14px"><b>${esc(e.title)}</b><br><span class="soft">${long(e.day)}, ${clock(e.start)} to ${clock(endOf(e))}</span></p>`,
      },
      {
        k: 'x',
        l: 'Why?',
        type: 'select',
        v: 'cancel',
        o: [
          ['cancel', e.kind == 'shift' ? 'Work cancelled it' : 'It was cancelled'],
          ['sick', 'I am sick'],
          ['other', 'I am not going'],
        ],
      },
      ...(e.kind == 'shift'
        ? [
            {
              k: 'ph',
              l: 'Hours you will still be paid for, if any',
              type: 'number',
              v: 0,
              a: 'min="0" max="24" step="0.25"',
            },
          ]
        : []),
      {
        html: '<p class="soft sm" style="margin-bottom:6px">It stays in your calendar, crossed out, so you have a record. It does not count in your hours or your pay.</p>',
      },
    ],
    (v) => {
      e.x = v.x;
      e.done = false;
      if (+v.ph > 0) e.ph = Math.min(24, +v.ph);
      else delete e.ph;
      all();
    },
    [],
    'Cancel this event',
  );
  $('#da [data-x=c]').textContent = 'Go back';
}
const sick = (d) => !!L(d).sick;
function sickDay() {
  if (sick(TODAY)) {
    ask(
      'Feeling better?',
      [
        {
          html: '<p style="margin-bottom:14px">This ends your sick days from today. Your streaks stay safe for the days you were sick.</p>',
        },
        {
          k: 'b',
          l: "Put back today's and later plans that I cancelled for being sick",
          type: 'checkbox',
          v: true,
        },
      ],
      (v) => {
        for (const d in S.log) if (+d >= TODAY) delete S.log[d].sick;
        if (v.b)
          S.events.forEach((e) => {
            if (e.day >= TODAY && e.x == 'sick') back(e);
          });
        all();
      },
      [],
      'I am feeling better',
    );
    return;
  }
  const on = (n) =>
    S.events
      .filter(
        (e) =>
          live(e) && !e.done && e.day >= TODAY && e.day < TODAY + n && (e.day > TODAY || endOf(e) > nowH()),
      )
      .sort((a, b) => a.day - b.day || a.start - b.start);
  ask(
    'Sick day',
    [
      {
        k: 'n',
        l: 'How many days, starting today?',
        type: 'select',
        v: '1',
        o: [1, 2, 3, 4, 5, 6, 7].map((n) => [String(n), n == 1 ? 'Just today' : n + ' days']),
      },
      {
        html: '<p class="soft sm" style="margin-bottom:8px">Untick anything you still want to keep.</p><div id="sl" style="margin-bottom:12px"></div><p class="soft sm">Your streaks are safe. Sick days do not break them.</p>',
      },
    ],
    (v) => {
      for (let i = 0; i < +v.n; i++) W(TODAY + i).sick = 1;
      on(+v.n).forEach((e) => {
        if (v['e' + e.id]) {
          e.x = 'sick';
          delete e.ph;
        }
      });
      all();
    },
    [
      [
        'Copy a message for work',
        async () => {
          const e = on(+$('#db [name=n]').value).filter((e) => e.kind == 'shift'),
            t = `Hi, I am sick and can't come in for my shift ${e.length ? e.map((x) => `${x.day == TODAY ? 'today' : 'on ' + long(x.day)}, ${clock(x.start)} to ${clock(endOf(x))}`).join(', and ') : 'today'}. Sorry for the short notice. I will let you know when I am better.`;
          let ok = true;
          try {
            await navigator.clipboard.writeText(t);
          } catch {
            const a = document.createElement('textarea');
            a.value = t;
            $('#dlg').append(a);
            a.select();
            ok = document.execCommand('copy');
            a.remove();
          }
          $('#de').textContent = ok ? 'Copied. Paste it into a text and check it before you send it.' : t;
        },
        1,
      ],
    ],
    'Start sick day',
  );
  const f = $('#db [name=n]'),
    show = () =>
      ($('#sl').innerHTML =
        on(+f.value)
          .map(
            (e) =>
              `<label style="margin-bottom:8px;color:var(--ink)"><input type="checkbox" name="e${e.id}" checked>${esc(e.title)}<span class="soft">, ${e.day == TODAY ? 'today' : DN[wd(e.day)]} ${clock(e.start)}</span></label>`,
          )
          .join('') || '<p class="soft">Nothing is planned, so there is nothing to cancel.</p>');
  f.onchange = show;
  show();
}
function finish(e) {
  const ps = e.pd ?? e.dur;
  ask(
    'Finish time changed',
    [
      {
        html: `<p style="margin-bottom:14px"><b>${esc(e.title)}</b><br><span class="soft">Planned ${clock(e.start)} to ${clock(e.start + ps)}, ${len(ps)}</span></p>`,
      },
      {
        k: 'b',
        l: 'It really finished, or will finish, at',
        type: 'time',
        v: hhmm(endOf(e) % 24),
        a: 'required step="300"',
      },
      {
        html: `<div class="chips" id="fch" style="margin-bottom:14px">${[
          [-0.5, '30 min less'],
          [0.5, '30 min more'],
          [1, '1 hour more'],
          [2, '2 hours more'],
          [4, '4 hours more'],
        ]
          .map((c) => `<button type="button" data-h="${c[0]}">${c[1]}</button>`)
          .join('')}</div>`,
      },
      ...(e.kind == 'shift'
        ? [
            {
              k: 'brk',
              l: 'Unpaid break for this shift, in minutes. Leave empty to use your usual rule.',
              type: 'number',
              v: e.brk ?? '',
              a: 'min="0" max="180"',
            },
          ]
        : []),
      { html: '<p id="fsum" style="margin-bottom:6px"></p>' },
    ],
    (v) => {
      const b = unhm(v.b) || 24;
      if (!(b > e.start))
        return 'The finish has to be after the start. If it passes midnight, use 12am here and add the rest to the next day.';
      if (e.kind == 'shift') {
        if (v.brk === '') delete e.brk;
        else e.brk = +v.brk;
      }
      realEnd(e, b);
      all();
      setTimeout(() => clash(e), 0);
    },
    hasPlan(e)
      ? [
          [
            'Back to the plan',
            () => {
              e.dur = e.pd;
              delete e.pd;
              all();
            },
          ],
        ]
      : [],
  );
  const f = $('#db [name=b]'),
    k = $('#db [name=brk]'),
    sum = () => {
      const b = unhm(f.value) || 24,
        o = { ...e, dur: b - e.start };
      if (k) {
        if (k.value === '') delete o.brk;
        else o.brk = +k.value;
      }
      const p = b > e.start && e.kind == 'shift' ? payFor(o) : null;
      $('#fsum').textContent =
        b > e.start
          ? `New time: ${clock(e.start)} to ${clock(b)}, ${len(b - e.start)}.` +
            (p ? ` About ${money(p.m)} before tax.` : '')
          : '';
    };
  $('#fch').onclick = (x) => {
    const c = x.target.dataset.h;
    if (c) {
      const b = Math.min(24, Math.max(e.start + 0.25, (unhm(f.value) || 24) + +c));
      f.value = hhmm(b % 24);
      sum();
    }
  };
  f.oninput = sum;
  if (k) k.oninput = sum;
  sum();
}
function clash(e) {
  const c = S.events
    .filter(
      (x) => live(x) && x !== e && x.day == e.day && !x.done && x.start >= e.start && x.start < endOf(e),
    )
    .sort((a, b) => a.start - b.start);
  if (!c.length) return;
  let t = endOf(e);
  const later = S.events.filter((x) => live(x) && x.day == e.day && x !== e && !c.includes(x)),
    to = c.map((x) => {
      let hit;
      while ((hit = later.find((y) => y.start < t + x.dur && t < endOf(y)))) t = endOf(hit);
      const s = t;
      t += x.dur;
      return s;
    }),
    ok = t <= 24;
  ask(
    'This now overlaps',
    [
      {
        html:
          `<p style="margin-bottom:12px"><b>${esc(e.title)}</b> now finishes at ${clock(endOf(e))}.</p>` +
          c
            .map(
              (x, i) =>
                `<div class="two"><span>${esc(x.title)}, ${clock(x.start)}</span><span class="soft">${ok ? 'move to ' + clock(to[i]) : ''}</span></div>`,
            )
            .join('') +
          (ok
            ? ''
            : '<p style="margin-top:10px">There is not enough time left today. Close this and move them to another day in the calendar.</p>'),
      },
    ],
    () => {
      if (ok) {
        c.forEach((x, i) => (x.start = to[i]));
        all();
      }
    },
    [],
    ok ? 'Move them' : 'Okay',
  );
  $('#da [data-x=c]').textContent = 'Leave them';
}
const newJob = (n) => ({
  id: Math.max(0, ...S.jobs.map((j) => j.id)) + 1,
  n,
  a: 0,
  b: '',
  sun: '',
  from: 24,
  brk: 0,
  next: '',
  every: 14,
});
function editEvent(e, day, start) {
  const n = !e;
  e = e || { day, start, dur: 1, title: '', kind: 'life', done: false };
  ask(
    n ? 'Add event' : 'Edit event',
    [
      { k: 'title', l: 'What is it?', v: e.title, a: 'maxlength="80"' },
      {
        pair: [
          { k: 'kind', l: 'Type', type: 'select', v: e.kind, o: Object.entries(KIND) },
          { k: 'day', l: 'Date', type: 'date', v: iso(e.day), a: 'required' },
        ],
      },
      {
        k: 'job',
        l: 'Which job?',
        type: 'select',
        v: e.kind == 'shift' ? jobOf(e).id : (jobs()[0] || S.jobs[0]).id,
        o: [
          ...S.jobs.filter((j) => !j.off || (e.kind == 'shift' && jobOf(e) == j)).map((j) => [j.id, j.n]),
          ['new', 'Add a new job'],
        ],
      },
      { k: 'jn', l: 'Name of the new job', v: '', a: 'maxlength="24"' },
      {
        pair: [
          { k: 'a', l: 'Starts', type: 'time', v: hhmm(e.start), a: 'required step="300"' },
          { k: 'b', l: 'Ends', type: 'time', v: hhmm((e.start + e.dur) % 24), a: 'required step="300"' },
        ],
      },
      ...(n
        ? [
            {
              pair: [
                {
                  k: 'rep',
                  l: 'Repeat',
                  type: 'select',
                  v: '0',
                  o: [
                    ['0', 'Does not repeat'],
                    ['7', 'Every week'],
                    ['14', 'Every 2 weeks'],
                  ],
                },
                { k: 'til', l: 'Repeat until', type: 'date', v: iso(e.day + 83) },
              ],
            },
          ]
        : [
            { k: 'done', l: 'Done', type: 'checkbox', v: e.done },
            ...(e.sid ? [{ k: 'later', l: 'Also change all later ones', type: 'checkbox', v: false }] : []),
          ]),
      ...(gOn() ? [{ k: 'gg', l: 'Also show it in my Google Calendar', type: 'checkbox', v: gWant(e) }] : []),
    ],
    (v) => {
      const a = unhm(v.a);
      let b = unhm(v.b);
      if (b == 0) b = 24;
      if (!v.title && v.kind != 'shift') return 'Give it a name.';
      if (v.kind == 'shift' && v.job == 'new' && !v.jn) return 'Type the name of the new job.';
      if (!v.day || isNaN(a) || isNaN(b)) return 'Choose a date and times.';
      if (a < H0) return 'The calendar starts at 5am.';
      if (b <= a) return 'The end has to be after the start. Split a shift that passes midnight into two.';
      const o = { day: fromIso(v.day), start: a, dur: b - a, title: v.title, kind: v.kind };
      if (n && +v.rep && v.til && fromIso(v.til) < o.day)
        return 'The repeat has to end after the first date.';
      if (v.kind == 'shift') {
        let j =
          v.job == 'new'
            ? S.jobs.find((x) => x.n.toLowerCase() == v.jn.toLowerCase())
            : S.jobs.find((x) => x.id == v.job);
        if (!j) {
          j = newJob(v.jn);
          S.jobs.push(j);
        }
        if (v.job == 'new') delete j.off;
        o.job = j.id;
        o.title = v.title || j.n + ' shift';
      }
      if (n) {
        const g = +v.rep;
        if (g && !v.til) return 'Choose the last date to repeat until.';
        const last = g ? fromIso(v.til) : o.day;
        if (last < o.day) return 'The repeat has to end after the first date.';
        if (last - o.day > 400) return 'Keep the repeat to about one year.';
        const sid = g ? nid() : 0;
        for (let d = o.day; d <= last; d += g || 999) {
          const x = { id: nid(), ...o, day: d, done: false, sid };
          gPick(x, v.gg);
          S.events.push(x);
        }
      } else if (v.later) {
        const mv = o.day - e.day;
        for (const x of S.events.filter((x) => x !== e && x.sid == e.sid && x.day > e.day)) {
          delete x.pd;
          Object.assign(x, o, { day: x.day + mv });
          gPick(x, v.gg);
        }
        if (e.start != o.start || Math.abs(e.dur - o.dur) > 0.001) delete e.pd;
        Object.assign(e, o, { done: v.done });
        if (!e.x) gPick(e, v.gg);
      } else {
        if (e.start != o.start || Math.abs(e.dur - o.dur) > 0.001) delete e.pd;
        Object.assign(e, o, { done: v.done });
        if (!e.x) gPick(e, v.gg);
      }
      all();
    },
    n
      ? []
      : [
          ...(e.x
            ? [
                [
                  'It is back on',
                  () => {
                    back(e);
                    all();
                  },
                ],
              ]
            : [
                ['Finish time changed', () => setTimeout(() => finish(e), 0)],
                ['Cancelled', () => setTimeout(() => cancel(e), 0)],
              ]),
          [
            'Delete',
            () => {
              drop('events', (x) => x === e);
            },
          ],
          ...(e.sid
            ? [
                [
                  'Delete this and later ones',
                  () => {
                    drop('events', (x) => x.sid == e.sid && x.day >= e.day);
                  },
                ],
              ]
            : []),
        ],
  );
  const k = $('#db [name=kind]'),
    jb = $('#db [name=job]'),
    jn = $('#db [name=jn]'),
    sh = () => {
      const w = k.value == 'shift';
      jb.parentNode.hidden = !w;
      jn.parentNode.hidden = !w || jb.value != 'new';
      $('#db [name=title]').placeholder = w ? 'You can leave this empty for a shift' : '';
    };
  const gg = $('#db [name=gg]');
  let mine = false;
  if (gg) gg.onchange = () => (mine = true);
  k.onchange = () => {
    sh();
    if (gg && n && !mine) gg.checked = gAuto({ kind: k.value, day: e.day });
  };
  jb.onchange = () => {
    sh();
    if (jb.value == 'new') jn.focus();
  };
  sh();
}
