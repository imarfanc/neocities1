const $ = selector => document.querySelector(selector);
const isItem = path => typeof path.at(-1) === 'number';
const showPath = path => path.map((step, i) => typeof step === 'number' ? `[${step}]` : (i ? '.' : '') + step).join('') || 'the root';
const starts = (path, base) => base.every((step, i) => path[i] === step);

// What to mark for each part. `token` marks pieces of text, `line` marks whole lines.
const parts = {
  key: { label: 'Keys', text: 'A key is the name of a value. JSON always puts keys in double quotes.', token: t => t.part === 'key' },
  value: { label: 'Values', text: 'These are the single values, or scalars. JSON puts text in quotes; numbers, true, false and null have none in either format. An object or list can be a value too.', token: t => t.part === 'value' },
  entry: { label: 'Entries', text: 'An entry is a key together with its value. When the value is an object or list, the entry also includes everything inside it. Select a key to see its whole entry.',
    token: t => t.part === 'key' || t.part === 'colon' || (t.part === 'value' && !isItem(t.path)) },
  object: { label: 'Objects', text: 'JSON wraps each object in braces. YAML has no braces here: keys lined up at the same indentation form the object, so the keys are marked.',
    token: (t, format) => t.part === 'object' || (format === 'yaml' && t.part === 'key') },
  list: { label: 'Lists', text: 'JSON wraps a list in brackets. YAML starts each item with a dash, and writes an empty list as [].', token: t => t.part === 'list' || t.part === 'dash' },
  item: { label: 'List items', text: 'Each shaded block is one item of the outermost list. An item can be a single value or a whole object, and can hold lists of its own.', line: line => line.path.some(step => typeof step === 'number') },
  level: { label: 'Levels', text: 'The number is how many objects and lists you are inside. In YAML, a dash and the first key after it share a line, so that line shows the key’s level. JSON gives each brace its own line here, so no numbers are skipped.', line: line => line.level > 0 },
  punctuation: { label: 'Punctuation', text: 'YAML uses colons, dashes, line breaks and indentation. JSON uses colons, commas, braces, brackets and quotes.',
    token: t => ['colon', 'comma', 'dash', 'object', 'list'].includes(t.part) },
};

let example = examples[0];
let part = 'key';
let selected = null;

function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

function draw(format, lines) {
  const target = $('#' + format);
  target.replaceChildren(...lines.map(line => {
    const row = element('span', { className: 'line' });
    if (part === 'level' && !selected && line.level) row.dataset.level = line.level;
    if (selected ? starts(line.path, selected) : parts[part].line?.(line)) row.classList.add('mark');
    if (part === 'item' && !selected) {
      // Shade the outermost list's items, alternating so neighbours stay distinct.
      const depth = line.path.findIndex(step => typeof step === 'number');
      if (depth >= 0 && line.path[depth] % 2) row.classList.add('odd');
    }
    for (const token of line.tokens) {
      const pick = token.part === 'key' || token.part === 'value';
      const node = element(pick ? 'button' : 'span', { textContent: token.text });
      if (pick) {
        node.type = 'button';
        node.dataset.path = JSON.stringify(token.path);
        node.dataset.part = token.part;
        node.addEventListener('click', () => choose(token, format));
      }
      node.className = token.part === 'value' ? 'value ' + typeOf(token.value) : token.part ?? '';
      if (!selected && parts[part].token?.(token, format)) node.classList.add('on');
      row.append(node);
    }
    return row;
  }));
}

function choose(token, format) {
  selected = token.path;
  update();
  // The panes were redrawn, so put focus back on the same text.
  [...$('#' + format).querySelectorAll('button')]
    .find(node => node.dataset.path === JSON.stringify(token.path) && node.dataset.part === token.part)?.focus({ preventScroll: true });
}

function describe(path) {
  const value = path.reduce((current, step) => current[step], example.data);
  const name = path.at(-1);
  const kind = { string: 'text', number: 'a number', boolean: 'a boolean', null: 'null', object: 'an object', list: 'a list' }[typeOf(value)];
  const count = isGroup(value) ? pairs(value).length : 0;
  const size = isGroup(value) ? ` with ${count} ${Array.isArray(value) ? (count === 1 ? 'item' : 'items') : (count === 1 ? 'entry' : 'entries')}` : '';
  const what = isItem(path) ? `Item ${name} of the list ${showPath(path.slice(0, -1))}. Its value is` : `Entry with the key ${name}. Its value is`;
  return `${what} ${kind}${size}. Level ${path.length}. Path: ${showPath(path)}`;
}

function update() {
  const yaml = toYaml(example.data);
  const json = toJson(example.data);
  $('#example-title').textContent = example.title;
  $('#example-note').textContent = example.note;
  for (const button of $('#examples').children) button.setAttribute('aria-pressed', String(button.value === example.id));
  for (const button of $('#parts').children) {
    const { token, line } = parts[button.value];
    button.disabled = ![['yaml', yaml], ['json', json]].some(([format, lines]) =>
      lines.some(row => line ? line(row) : row.tokens.some(t => token(t, format))));
    if (button.disabled && part === button.value) part = 'key';
  }
  for (const button of $('#parts').children) button.setAttribute('aria-pressed', String(!selected && button.value === part));
  $('#explain').textContent = selected ? describe(selected) : parts[part].text;
  draw('yaml', yaml);
  draw('json', json);
}

for (const item of examples) {
  const button = element('button', { type: 'button', value: item.id, textContent: item.label });
  button.addEventListener('click', () => {
    example = item;
    selected = null;
    history.replaceState(null, '', '#' + item.id);
    update();
  });
  $('#examples').append(button);
}
for (const [id, { label }] of Object.entries(parts)) {
  const button = element('button', { type: 'button', value: id, textContent: label });
  button.addEventListener('click', () => {
    part = id;
    selected = null;
    update();
  });
  $('#parts').append(button);
}
function openHash() {
  const match = examples.find(item => '#' + item.id === location.hash);
  if (!match) return;
  example = match;
  selected = null;
  update();
}
window.addEventListener('hashchange', openHash);
update();
openHash();
