/* ---------- settings and backup ---------- */
function settings() {
  let sure = 0;
  ask(
    'Settings',
    [
      { k: 'name', l: 'Your name', v: S.name, a: 'required maxlength="24"' },
      { k: 'city', l: 'City for the weather', v: S.city?.n || '', a: 'maxlength="40"' },
      { html: themePicker() },
      {
        pair: [
          {
            k: 'st',
            l: 'Time in the picture',
            type: 'select',
            v: S.sky?.t || '',
            o: [
              ['', 'Follow the clock'],
              ['morning', 'Always morning'],
              ['afternoon', 'Always afternoon'],
              ['evening', 'Always evening'],
              ['night', 'Always night'],
            ],
          },
          {
            k: 'ss',
            l: 'Season',
            type: 'select',
            v: S.sky?.s || '',
            o: [
              ['', 'Follow the year'],
              ['spring', 'Always spring'],
              ['summer', 'Always summer'],
              ['autumn', 'Always autumn'],
              ['winter', 'Always winter'],
            ],
          },
        ],
      },
      {
        k: 'sr',
        l: 'Show the Roads screen',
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
      S.motion = v.mo;
      S.sky = { t: v.st, s: v.ss };
      S.show = { roads: +v.sr };
      all();
      if (v.city != (S.city?.n || '')) setCity(v.city);
    },
    [
      ['Cards on Today', () => setTimeout(chooseCards)],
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
          wear();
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
    wear(S.theme);
    all();
    $('#dlg').close();
  } catch {
    $('#de').textContent = 'That file is not a dashboard backup. Choose one saved from here.';
  }
};
