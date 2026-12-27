// Builders for the rows of buttons and the sliders. They hold no state of their own.
export const $ = (id) => document.getElementById(id);

const press = (button, on) => button.setAttribute('aria-pressed', String(on));
export const setPressed = (id, on) => press($(id), on);

// a row of buttons where one is pressed; returns a function that shows which
// `groups` puts a small heading before the first of each
export function choices(rowId, labels, onPick, groups = {}) {
  const heads = Object.fromEntries(Object.entries(groups).map(([title, keys]) => [keys[0], title]));
  const buttons = Object.entries(labels).map(([key, label], i) => {
    if (heads[key]) $(rowId).append(Object.assign(document.createElement('small'), { textContent: heads[key] }));
    const button = document.createElement('button');
    button.id = `${rowId}-${i}`;
    button.textContent = label;
    button.onclick = () => onPick(key);
    $(rowId).append(button);
    return [key, button];
  });
  return (current) => buttons.forEach(([key, button]) => press(button, key === current));
}

// a menu for when there are too many choices for buttons; returns a function that shows which is chosen
export function menu(rowId, name, labels, groups, onPick) {
  const select = document.createElement('select');
  select.id = `${rowId}-menu`;
  select.setAttribute('aria-label', name);
  for (const [title, keys] of Object.entries(groups)) {
    const group = document.createElement('optgroup');
    group.label = title;
    for (const key of keys) group.append(new Option(labels[key], key));
    select.append(group);
  }
  select.onchange = () => onPick(select.value);
  $(rowId).append(select);
  return (current) => {
    select.value = current;
  };
}

// a column of sliders; returns a function that shows a set of values
export function sliders(columnId, set, onInput, onRelease) {
  const rows = Object.entries(set).map(([key, s]) => {
    const row = document.createElement('label');
    row.className = 'k';
    row.innerHTML = `<span></span><output></output><input type="range">`;
    const [name, output, input] = row.children;
    name.textContent = s.label;
    Object.assign(input, { id: `k-${key}`, min: s.min, max: s.max, step: s.step });
    const show = (value) => {
      output.textContent = s.format(value);
    };
    input.oninput = () => {
      show(+input.value);
      onInput(key, +input.value);
    };
    if (onRelease) input.onchange = onRelease;
    $(columnId).append(row);
    return [
      key,
      (value) => {
        input.value = value;
        show(value);
      },
    ];
  });
  return (values) => rows.forEach(([key, set]) => set(values[key]));
}
