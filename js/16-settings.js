/* ---------- settings and backup ---------- */
function settings() {
  let sure = 0;
  ask(
    'Settings',
    [
      { k: 'name', l: 'Your name', v: S.name, a: 'required maxlength="24"' },
      {
        pair: [
          { k: 'c0', l: 'Channel 1', v: S.ch[0], a: 'required maxlength="26"' },
          { k: 'c1', l: 'Channel 2', v: S.ch[1], a: 'required maxlength="26"' },
        ],
      },
      { k: 'city', l: 'City for the weather', v: S.city?.n || '', a: 'maxlength="40"' },
      { k: 'sv', l: 'Show the Videos screen', type: 'checkbox', v: !!S.show.videos },
      {
        k: 'sr',
        l: 'Show the Roads screen, for permanent residency in Australia and a PhD',
        type: 'checkbox',
        v: !!S.show.roads,
      },
      {
        k: 'mo',
        l: 'Moving background',
        type: 'select',
        v: motion(),
        o: [
          ['full', 'On'],
          ['calm', 'Slow and calm'],
          ['off', 'Off'],
        ],
      },
      {
        html: '<p class="soft sm" style="margin-bottom:10px">Your data is saved in this browser on this computer. Save a backup every week or so, and before you clear your browser.</p>',
      },
    ],
    (v) => {
      S.name = v.name || S.name;
      S.ch = [v.c0 || S.ch[0], v.c1 || S.ch[1]];
      S.motion = v.mo;
      S.show = { videos: +v.sv, roads: +v.sr };
      all();
      if (v.city != (S.city?.n || '')) setCity(v.city);
    },
    [
      [
        'Save a backup',
        () => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }));
          a.download = `dashboard backup ${iso(TODAY)}.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 5000);
          $('#de').textContent = 'Backup saved to your downloads.';
        },
        1,
      ],
      ['Restore a backup', () => $('#imp').click(), 1],
      [
        'Delete everything',
        () => {
          if (!sure++) {
            $('#de').textContent =
              'This deletes all your saved data. Press Delete everything again to do it.';
            return;
          }
          S = fresh();
          all();
          $('#dlg').close();
        },
        1,
      ],
    ],
  );
}
const welcome = () =>
  ask(
    'Welcome',
    [
      {
        html: '<p class="soft" style="margin-bottom:14px">This is your own planner. Everything you type stays in this browser. There is no account.</p>',
      },
      { k: 'name', l: 'What should it call you?', v: '', a: 'maxlength="24"' },
      { k: 'city', l: 'Your city, for the weather', v: '', a: 'maxlength="40"' },
    ],
    (v) => {
      S.name = v.name;
      all();
      if (v.city) setCity(v.city);
    },
    [],
    'Start',
  );
$('#imp').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const o = JSON.parse(await f.text());
    if (!valid(o)) throw 0;
    S = load(o);
    all();
    $('#dlg').close();
  } catch {
    $('#de').textContent = 'That file is not a dashboard backup. Choose one saved from here.';
  }
};
