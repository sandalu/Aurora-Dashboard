/* ---------- weather, from open-meteo.com ---------- */
let sky = 'live',
  wx = null,
  wlive = false;
try {
  wx = JSON.parse(localStorage.getItem(KEY + '-wx'));
} catch {}
const wk1 = (c) =>
    c >= 95
      ? 'storm'
      : (c >= 71 && c <= 77) || c == 85 || c == 86
        ? 'snow'
        : c >= 51
          ? 'rain'
          : c == 45 || c == 48
            ? 'fog'
            : c >= 2
              ? 'cloud'
              : 'clear',
  SAY = {
    clear: 'Clear sky',
    cloud: 'Cloudy',
    rain: 'Raining',
    storm: 'Thunderstorm',
    fog: 'Foggy',
    snow: 'Snowing',
  };
function drawSky() {
  const k = sky == 'live' ? (wx ? wk1(wx.code) : 'clear') : sky,
    r = rand(17),
    cl = (x, y, s, o) =>
      `<path transform="translate(${x} ${y}) scale(${s})" opacity="${o}" d="M0 40Q-34 40 -30 18Q-20 2 2 8Q16 -20 48 -8Q70 -22 88 2Q120 0 118 24Q114 40 92 40Z"/>`,
    wet = k == 'rain' || k == 'storm';
  $('#wxo').innerHTML =
    k == 'clear'
      ? ''
      : `<svg viewBox="0 0 1300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${wet ? '<rect width="1300" height="420" fill="#05080f" opacity=".34"/>' : ''}${k == 'fog' ? [90, 170, 250, 330].map((y, i) => `<rect class="drift" x="-90" y="${y}" width="1480" height="34" rx="17" fill="#dfe5ee" opacity="${0.1 + i * 0.03}"/>`).join('') : `<g class="drift" fill="#aab4c8">${cl(500, 60, 1.9, 0.34)}${cl(760, 24, 2.3, 0.3)}${cl(1030, 90, 1.7, 0.36)}${cl(300, 20, 1.5, 0.22)}</g>`}${wet ? `<path class="fall" d="${[...Array(k == 'storm' ? 230 : 140)].map(() => `M${r() * 1340} ${r() * 500 - 90}l-5 20`).join('')}" stroke="#cfe0ff" stroke-width="1.7" opacity=".6"/>` : ''}${k == 'snow' ? `<g class="fall snow" fill="#fff">${[...Array(110)].map(() => `<circle cx="${r() * 1340}" cy="${r() * 500 - 90}" r="${1.4 + r() * 2}" opacity=".8"/>`).join('')}</g>` : ''}${k == 'storm' ? '<path class="bolt" d="M860 60L820 170H856L826 280L910 145H872L902 60Z" fill="#fff3b8"/>' : ''}</svg>`;
  $('#wtemp').innerHTML = wx ? `${+wx.t}&deg;` : '';
  $('#wsay').textContent =
    sky != 'live'
      ? 'Preview: ' + SAY[k]
      : wx
        ? SAY[k] + ' in ' + (S.city ? S.city.n : '')
        : S.city
          ? 'No weather yet'
          : 'No city yet';
  $('#wsrc').textContent = wlive ? 'Live now' : wx ? 'Last saved weather' : '';
  $('#wnote').textContent =
    sky != 'live'
      ? 'Tap Live for the real weather.'
      : !S.city
        ? 'Add your city in Settings.'
        : wlive
          ? 'The sky at the top matches it.'
          : 'Could not load it. It tries again by itself.';
  $('#wnext').innerHTML = wx
    ? wx.next
        .map(
          (n) =>
            `<span class="soft">${esc(n[0])}<b class="num" style="color:var(--ink)">${+n[1]}&deg;</b></span>`,
        )
        .join('')
    : '';
  $$('#wchips button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.w == sky));
}
$('#wchips').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    sky = b.dataset.w;
    drawSky();
  }
};
async function setCity(q) {
  if (!q) {
    S.city = null;
    wx = null;
    wlive = false;
    save();
    drawSky();
    return;
  }
  try {
    const r = await fetch(
      'https://geocoding-api.open-meteo.com/v1/search?count=1&name=' + encodeURIComponent(q),
    );
    if (!r.ok) throw 0;
    const c = ((await r.json()).results || [])[0];
    if (!c) {
      say(`Could not find ${q}. Check the spelling in Settings.`);
      return;
    }
    S.city = { n: c.name, lat: +c.latitude, lon: +c.longitude };
    wx = null;
    save();
    say('Weather is set to ' + [c.name, c.admin1, c.country].filter(Boolean).join(', ') + '.');
    getWx();
  } catch {
    say('Could not look up that city. Check your internet and try again.');
  }
}
async function getWx() {
  if (!S.city) return drawSky();
  try {
    const r = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${S.city.lat}&longitude=${S.city.lon}&current=temperature_2m,weather_code&daily=temperature_2m_max&timezone=auto&forecast_days=5`,
    );
    if (!r.ok) throw 0;
    const d = await r.json();
    wx = {
      t: Math.round(d.current.temperature_2m),
      code: d.current.weather_code,
      next: d.daily.time
        .slice(1)
        .map((x, i) => [
          new Date(x + 'T12:00').toLocaleDateString('en-AU', { weekday: 'short' }),
          Math.round(d.daily.temperature_2m_max[i + 1]),
        ]),
    };
    wlive = true;
    try {
      localStorage.setItem(KEY + '-wx', JSON.stringify(wx));
    } catch {}
  } catch {
    wlive = false;
  }
  drawSky();
}
