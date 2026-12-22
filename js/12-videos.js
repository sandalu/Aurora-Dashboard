/* ---------- videos ---------- */
const LANES = ['Idea', 'Making', 'Ready', 'Posted'],
  chc = (c) => (c ? 'var(--video)' : 'var(--shift)');
function drawVids() {
  $('#chl').innerHTML = S.ch
    .map((c, i) => `<span><i class="dot" style="background:${chc(i)}"></i>${esc(c)}</span>`)
    .join('');
  put(
    '#board',
    LANES.map((l, i) => {
      const v = S.vids.filter((v) => v.l == i);
      return `<div class="lane" data-l="${i}"><h3>${l}<span class="soft num">${v.length}</span></h3>${v.map((v) => `<div class="vid" draggable="true" data-id="${v.id}">${esc(v.t)}<div class="row"><span class="soft sm row" style="gap:7px"><i class="dot" style="background:${chc(v.ch)}"></i>${esc(S.ch[v.ch])}</span><span><button data-ed="${v.id}">Edit</button>${i < 3 ? `&nbsp; <button data-k="b${v.id}">Move on</button>` : ''}</span></div></div>`).join('') || (i ? '' : '<p class="empty sm">Add your next video idea.</p>')}</div>`;
    }).join(''),
  );
  const a = wkOf(TODAY) * 7;
  put(
    '#posts',
    DN.map(
      (d, i) =>
        `<div class="post ${a + i == TODAY ? 'now' : ''}"><b>${d} ${date(a + i).getDate()}</b>${S.ch
          .map((c, j) => {
            const k = a + i + '_' + j,
              s = S.posts[k] || 0;
            return `<button data-k="${k}"><i class="dot" style="margin-top:4px;background:${s ? chc(j) : 'transparent'};border:2px solid ${chc(j)}"></i><span>${esc(c)}<br><span class="soft">${['Empty', 'Scheduled', 'Posted'][s]}</span></span></button>`;
          })
          .join('')}</div>`,
    ).join(''),
  );
}
const editVid = (v) =>
  ask(
    v ? 'Edit video' : 'Add video',
    [
      { k: 't', l: 'Title or idea', v: v?.t || '', a: 'required maxlength="90"' },
      {
        pair: [
          { k: 'ch', l: 'Channel', type: 'select', v: v?.ch || 0, o: S.ch.map((c, i) => [i, c]) },
          { k: 'l', l: 'Stage', type: 'select', v: v?.l || 0, o: LANES.map((c, i) => [i, c]) },
        ],
      },
    ],
    (x) => {
      if (!x.t) return 'Give it a title.';
      const o = { t: x.t, ch: +x.ch, l: +x.l };
      v ? Object.assign(v, o) : S.vids.push({ id: nid(), ...o });
      save();
      drawVids();
    },
    v
      ? [
          [
            'Delete',
            () => {
              S.vids = S.vids.filter((q) => q !== v);
              save();
              drawVids();
            },
          ],
        ]
      : [],
  );
$('#vadd').onclick = () => editVid();
$('#board').onclick = (e) => {
  const d = e.target.closest('[data-ed]'),
    b = e.target.closest('[data-k]');
  if (d) editVid(S.vids.find((v) => v.id == d.dataset.ed));
  else if (b) {
    S.vids.find((v) => 'b' + v.id == b.dataset.k).l++;
    save();
    drawVids();
  }
};
let dv = null;
const bd = $('#board');
bd.addEventListener('dragstart', (e) => {
  dv = e.target.dataset.id;
  e.dataTransfer.setData('text/plain', dv);
});
bd.addEventListener('dragover', (e) => {
  const l = e.target.closest('.lane');
  $$('.lane').forEach((x) => x.classList.toggle('over', x == l));
  if (l) e.preventDefault();
});
bd.addEventListener('drop', (e) => {
  e.preventDefault();
  const l = e.target.closest('.lane'),
    v = S.vids.find((v) => v.id == dv);
  if (l && v) {
    v.l = +l.dataset.l;
    save();
    drawVids();
  }
});
bd.addEventListener('dragend', () => {
  dv = null;
  $$('.lane').forEach((x) => x.classList.remove('over'));
});
$('#posts').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    const k = b.dataset.k;
    S.posts[k] = ((S.posts[k] || 0) + 1) % 3;
    save();
    drawVids();
  }
};
