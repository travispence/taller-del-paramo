import { lakeLimit, siteLakes, withLakeOffset } from './model.mjs';

const $ = id => document.getElementById(id);
const metres = value => value.toLocaleString('en-US', { maximumFractionDigits:1 }) + ' m';
export const signedLevel = offset => (offset > 0 ? '+' : '−') + metres(Math.abs(offset));

// Keep only source metadata here. Holding on to the original mesh or a
// generated water level would give the wrong baseline after a rebuild.
export function lakeCatalog(lakes) {
  const counts = new Map();
  for (const { name } of lakes) counts.set(name, (counts.get(name) ?? 0) + 1);
  const rows = lakes.map(({ sourceId:id, name, mappedLevel, waterLevel }) => {
    const label = !name ? 'Unnamed lake · ' + id : counts.get(name) > 1 ? name + ' · ' + id : name;
    const short = id === siteLakes.charco ? 'Charco 1' : id === siteLakes.zharos ? 'Los Zharos' : label;
    return { id, label, short, named:!!name, level:mappedLevel ?? waterLevel };
  });
  rows.sort((a,b) => a.label.localeCompare(b.label, 'es', { numeric:true }));
  return new Map(rows.map(row => [row.id, row]));
}

export function lakeEditor(lakes, { select, locate, changed }) {
  const catalog = lakeCatalog(lakes);
  const menu = $('lake'), slider = $('lakeLevel'), number = $('lakeElevation');
  slider.min = -lakeLimit;
  slider.max = lakeLimit;
  let current, offsets = {}, previous;
  function options() {
    const keys = Object.keys(offsets);
    if (previous === keys.join()) return;
    previous = keys.join();
    const groups = ['Adjusted (' + keys.length + ')', 'Named lakes', 'Unnamed lakes'].map(label => {
      const group = document.createElement('optgroup');
      group.label = label;
      return group;
    });
    for (const { label, id, named } of catalog.values()) {
      groups[offsets[id] ? 0 : named ? 1 : 2].append(new Option(label, id));
    }
    const placeholder = new Option('Choose a lake', '');
    placeholder.disabled = true;
    menu.replaceChildren(placeholder, ...groups.filter(group => group.childElementCount));
    $('mapped').textContent = keys.length ? 'Reset all (' + keys.length + ')' : 'Reset all';
    $('mapped').disabled = keys.length === 0;
  }
  function show(id, draft = offsets, typing = false) {
    offsets = draft;
    current = catalog.get(id);
    options();
    menu.value = current ? id : '';
    $('lakeEdit').hidden = $('locateLake').disabled = number.disabled = !current;
    if (!current) return;
    const offset = offsets[id] ?? 0, level = current.level + offset;
    number.min = (current.level - lakeLimit).toFixed(1);
    number.max = (current.level + lakeLimit).toFixed(1);
    if (!typing) number.value = level.toFixed(1);
    slider.value = offset;
    slider.style.setProperty('--progress', (offset + lakeLimit) * 50 / lakeLimit + '%');
    const change = offset ? signedLevel(offset) : 'Mapped';
    $('lakeValue').textContent = change;
    slider.setAttribute('aria-valuetext', current.label + ', ' + metres(level) + ', ' + change);
    const reset = $('resetLake');
    reset.disabled = !offset && number.validity.valid;
    reset.title = 'Restore ' + current.label + ' to ' + metres(current.level);
    reset.setAttribute('aria-label', reset.title);
  }
  function status(live) {
    const enabled = $('lakes').checked;
    let note = 'Click a lake in Fly or choose one above.';
    if (current) {
      note = !enabled ? 'Editing a level will turn on lake fitting.'
        : live ? 'Live · Mapped ' + metres(current.level) + ' · Range ±' + lakeLimit + ' m'
          : 'Live preview · Rebuild to fit the banks.';
      if (!number.validity.valid) {
        note = 'Enter ' + number.min + ' to ' + number.max + ' m in 0.1 m steps.';
        $('resetLake').disabled = false;
      }
    }
    $('lakeNote').textContent = note;
  }
  function edit(offset, typing = false) {
    $('lakes').checked = true;
    show(current.id, withLakeOffset(offsets, current.id, offset), typing);
    changed();
  }
  menu.onchange = () => select(+menu.value);
  $('locateLake').onclick = () => locate(current.id);
  $('resetLake').onclick = () => edit(0);
  $('mapped').onclick = () => { show(current?.id, {}); changed(); };
  slider.oninput = () => edit(slider.valueAsNumber);
  number.oninput = () => {
    if (!number.validity.valid) return changed();
    edit(Math.round((number.valueAsNumber - current.level)*10)/10, true);
  };
  number.onkeydown = event => {
    if (event.key === 'Enter' && number.reportValidity()) number.blur();
    if (event.key === 'Escape') { show(current.id); changed(); number.blur(); }
  };
  return {
    catalog, show, status,
    get offsets() { return offsets; },
    get invalid() { return !!current && !number.validity.valid; },
  };
}
