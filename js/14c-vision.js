/* ---------- vision board. Photos are too big for localStorage, so they live in the browser's IndexedDB ---------- */
let V = [],
  vdb = null;
const pics = (mode, f) =>
  new Promise((ok, no) => {
    const t = vdb.transaction('pics', mode),
      r = f(t.objectStore('pics'));
    t.oncomplete = () => ok(r && r.result);
    t.onerror = t.onabort = () => no(t.error);
  });
const openVision = () =>
  new Promise((ok, no) => {
    const r = indexedDB.open('aurora-vision', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pics', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
async function startVision() {
  try {
    vdb = await openVision();
    V = (await pics('readonly', (s) => s.getAll())).sort((a, b) => a.o - b.o);
  } catch {
    vdb = null;
  }
  drawVision();
  drawBack();
  checkMedals();
}
async function keepPic(p) {
  if (!vdb)
    return say('This browser cannot store photos. Open Aurora in Chrome or Edge, not in a private window.');
  try {
    await pics('readwrite', (s) => s.put(p));
  } catch {
    return say('There is no space left for this photo in your browser.');
  }
  if (!V.includes(p)) V.push(p);
  drawVision();
  drawBack();
  return true;
}
const newPic = (o) => ({
  id: Date.now() + Math.random(),
  o: Math.max(0, ...V.map((p) => p.o)) + 1,
  t: '',
  g: '',
  d: '',
  c: 0,
  ...o,
});
/* photos are made smaller first, so a board of 20 stays light */
async function addPhotos(files) {
  let bad = 0,
    n = 0;
  for (const f of files) {
    try {
      const b = await createImageBitmap(f),
        k = Math.min(1, 1500 / Math.max(b.width, b.height)),
        c = document.createElement('canvas');
      c.width = Math.round(b.width * k);
      c.height = Math.round(b.height * k);
      c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
      if (await keepPic(newPic({ d: c.toDataURL('image/jpeg', 0.82), w: c.width, h: c.height }))) n++;
      else return;
    } catch {
      bad++;
    }
  }
  if (bad) say(`${many(bad, 'file')} could not be opened. Use JPG, PNG or WebP photos.`);
  else if (n)
    say(n == 1 ? 'Added to your board. Tap it to add words or a goal.' : `${n} photos added to your board.`);
}
const isPic = (p) => /^data:image\/(jpeg|png|webp);/.test(p.d);
function drawVision() {
  $('#vback').hidden = !V.some(isPic);
  $('#vback').textContent = S.back == 'board' ? 'Stop using as background' : 'Use as background';
  $('#vb').innerHTML =
    V.map((p) => {
      const g = S.goals.find((x) => x.t == p.g),
        pill = g ? `<em>${esc(g.t)}, ${pct(g)}%</em>` : '';
      return isPic(p)
        ? `<button class="vt" data-id="${p.id}" aria-label="Edit ${esc(p.t) || 'photo'}"><img src="${p.d}" alt="${esc(p.t)}" ${p.w ? `width="${+p.w}" height="${+p.h}"` : ''}>${p.t || pill ? `<span>${p.t ? `<b>${esc(p.t)}</b>` : ''}${pill}</span>` : ''}</button>`
        : `<button class="vt vw" data-id="${p.id}" style="--a:${PAL[p.c % 8]};--b:${PAL[(p.c + 2) % 8]}"><b>${esc(p.t)}</b>${pill}</button>`;
    }).join('') ||
    '<div class="vempty"><b>What does your good life look like?</b><p>Add photos of places, people and things you are working for, or a few words. You can drop photos here.</p></div>';
}
const goalPick = (v) => ({
  k: 'g',
  l: 'Goal it belongs to, to show its progress',
  type: 'select',
  v,
  o: [['', 'No goal'], ...S.goals.map((g) => [g.t, g.t])],
});
function editPic(p) {
  const n = !p;
  p ??= newPic({ c: V.length });
  ask(
    n ? 'Add words' : isPic(p) ? 'Edit photo' : 'Edit words',
    [
      ...(isPic(p)
        ? [
            {
              html: `<img src="${p.d}" alt="" style="width:100%;max-height:240px;object-fit:cover;border-radius:18px;margin-bottom:14px">`,
            },
          ]
        : []),
      {
        k: 't',
        l: isPic(p) ? 'Words on the photo' : 'What do you want to remember?',
        v: p.t,
        a: `maxlength="90" ${isPic(p) ? '' : 'placeholder="Like A small house near the lake"'}`,
      },
      goalPick(p.g),
    ],
    (v) => {
      if (!isPic(p) && !v.t) return 'Write a few words first.';
      Object.assign(p, v);
      keepPic(p);
    },
    n
      ? []
      : [
          ...(V.indexOf(p) > 0
            ? [
                [
                  'Move to front',
                  () => {
                    p.o = Math.min(...V.map((x) => x.o)) - 1;
                    V.sort((a, b) => a.o - b.o);
                    keepPic(p);
                  },
                ],
              ]
            : []),
          [
            'Delete',
            async () => {
              await pics('readwrite', (s) => s.delete(p.id));
              V = V.filter((x) => x !== p);
              drawVision();
              drawBack();
              toast(isPic(p) ? 'Photo deleted.' : 'Words deleted.', async () => {
                await keepPic(p);
                V.sort((a, b) => a.o - b.o);
                drawVision();
              });
            },
          ],
        ],
  );
}
$('#vb').onclick = (e) => {
  const b = e.target.closest('[data-id]');
  if (b) editPic(V.find((p) => p.id == b.dataset.id));
};
$('#vadd').onclick = () => $('#vfile').click();
$('#vwords').onclick = () => editPic();
$('#vfile').onchange = (e) => {
  addPhotos([...e.target.files]);
  e.target.value = '';
};
$('#vcard').addEventListener('dragover', (e) => e.preventDefault());
$('#vcard').addEventListener('drop', (e) => {
  e.preventDefault();
  addPhotos([...e.dataTransfer.files]);
});
$('#vback').onclick = () => {
  S.back = S.back == 'board' ? 'land' : 'board';
  save();
  drawVision();
  drawBack();
};

/* ---------- behind the cards: a landscape in the colours of the theme, or your own photos ---------- */
let bdAt = -1;
function drawBack() {
  const pic = V.filter(isPic),
    on = S.back == 'board' && pic.length > 0;
  document.body.dataset.back = on ? 'board' : S.back == 'sky' ? 'sky' : 'land';
  if (!on) {
    $('#board').innerHTML = '';
    bdAt = -1;
  } else if (bdAt < 0) nextBack();
}
/* the next photo fades in over the last one */
function nextBack() {
  const pic = V.filter(isPic),
    b = $('#board');
  if (document.body.dataset.back != 'board' || !pic.length) return;
  bdAt = (bdAt + 1) % pic.length;
  if (pic.length == 1 && b.children.length) return;
  const i = new Image();
  i.alt = '';
  i.src = pic[bdAt].d;
  b.append(i);
  while (b.children.length > 2) b.firstChild.remove();
}
setInterval(() => !document.hidden && nextBack(), 20000);
function drawLand() {
  const r = rand(41),
    trees = (n, y, s, k) =>
      [...Array(n)]
        .map(() => {
          const a = r(),
            x = (a < 0.5 ? a * 0.9 : 1 - (1 - a) * 0.9) * 1600,
            h = s * (0.7 + r() * 0.7);
          return r() < k
            ? `<path d="M${x} ${y - h * 2}l${h * 0.55} ${h * 0.9}h-${h * 0.25}l${h * 0.45} ${h}h-${h * 1.5}l${h * 0.45} -${h}h-${h * 0.25}z"/>`
            : `<path d="M${x - 1.5} ${y - h}h3v${h + 14}h-3z"/><circle cx="${x}" cy="${y - h * 1.2}" r="${h * 0.55}"/><circle cx="${x - h * 0.4}" cy="${y - h * 0.9}" r="${h * 0.4}"/><circle cx="${x + h * 0.4}" cy="${y - h * 0.95}" r="${h * 0.42}"/>`;
        })
        .join('');
  $('#land').innerHTML =
    `<svg viewBox="0 0 1600 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path class="l1" d="M0 460V250L130 150L250 230L420 90L560 215L700 140L860 240L1010 110L1150 220L1300 120L1450 215L1600 130V460Z"/><path class="l2" d="M0 460V300Q200 220 420 290T840 280T1240 285T1600 255V460Z"/><g class="l3"><path d="M0 460V372Q260 318 560 366T1120 358T1600 338V460Z"/>${trees(34, 372, 30, 0.45)}</g></svg>`;
}
let airBits = [],
  airKind = '';
/* petals, leaves or snow of the season also drift behind the cards */
function paintAir(t, dt) {
  const c = $('#drift'),
    W = innerWidth,
    H = innerHeight;
  if (c.width != W || c.height != H) {
    c.width = W;
    c.height = H;
  }
  const x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  if (S.back == 'sky') return;
  let kind = { spring: 'petal', autumn: 'leaf', winter: 'snow', summer: theme.light ? 'seed' : 'fire' }[
    sceneNow().season
  ];
  if (kind != airKind) {
    airKind = kind;
    airBits = newBits(kind, { snow: 60, petal: 26, leaf: 24, seed: 36, fire: 34 }[kind]);
  }
  air(x, airBits, kind, W, H, dt, t, 0.8);
}
