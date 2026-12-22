/* ---------- weather, from open-meteo.com ---------- */
let wx = null,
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
  const k = wx ? wk1(wx.code) : 'clear';
  $('#gwx').textContent = wx && S.city ? `${+wx.t}° and ${SAY[k].toLowerCase()} in ${S.city.n}.` : '';
  $('#wtemp').innerHTML = wx ? `${+wx.t}&deg;` : '';
  $('#wsay').textContent = wx
    ? SAY[k] + ' in ' + (S.city ? S.city.n : '')
    : S.city
      ? 'No weather yet'
      : 'No city yet';
  $('#wsrc').textContent = wlive ? 'Live now' : wx ? 'Last saved weather' : '';
  $('#wnote').textContent = !S.city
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
}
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
      `https://api.open-meteo.com/v1/forecast?latitude=${S.city.lat}&longitude=${S.city.lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,sunrise,sunset&timezone=auto&forecast_days=5`,
    );
    if (!r.ok) throw 0;
    const d = await r.json();
    wx = {
      t: Math.round(d.current.temperature_2m),
      code: d.current.weather_code,
      sun: [d.daily.sunrise, d.daily.sunset].map((x) => unhm(x[0].slice(11))),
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
