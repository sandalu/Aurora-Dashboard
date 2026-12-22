/* ---------- edit window ---------- */
let onSave = null;
function ask(title, fields, ok, extra = [], label = 'Save') {
  $('#dt').textContent = title;
  $('#de').textContent = '';
  const f = (x) =>
    x.pair
      ? `<div class="pair">${x.pair.map(f).join('')}</div>`
      : x.html
        ? x.html
        : `<label>${x.type == 'checkbox' ? `<input type="checkbox" name="${x.k}" ${x.v ? 'checked' : ''}>${x.l}` : x.l + (x.type == 'area' ? `<textarea name="${x.k}" rows="${x.rows || 5}">${esc(x.v)}</textarea>` : x.type == 'select' ? `<select name="${x.k}">${x.o.map((o) => `<option value="${esc(o[0])}" ${o[0] == x.v ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>` : `<input name="${x.k}" type="${x.type || 'text'}" value="${esc(x.v)}" ${x.a || ''}>`)}</label>`;
  $('#db').innerHTML = fields.map(f).join('');
  $('#da').innerHTML =
    `<button class="btn main" type="submit">${label}</button><button class="btn" type="button" data-x="c">Cancel</button>${extra.map((e, i) => `<button class="btn" type="button" data-x="${i}">${e[0]}</button>`).join('')}`;
  onSave = ok;
  $('#da').onclick = (e) => {
    const x = e.target.dataset.x;
    if (x == 'c') $('#dlg').close();
    else if (x != null) {
      extra[x][1]();
      if (!extra[x][2]) $('#dlg').close();
    }
  };
  $('#dlg').showModal();
}
$('#df').onsubmit = (e) => {
  e.preventDefault();
  const v = {};
  $$('#db [name]').forEach((i) => (v[i.name] = i.type == 'checkbox' ? i.checked : i.value.trim()));
  const er = onSave(v);
  if (er) $('#de').textContent = er;
  else $('#dlg').close();
};
