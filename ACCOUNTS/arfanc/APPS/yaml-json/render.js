// The examples, and code that writes each one as labelled YAML and JSON.
const examples = [
  {
    id: 'flat', label: 'Flat', title: 'Flat: one level',
    note: 'Every value is a scalar, so nothing is inside anything else.',
    data: { title: 'Dune', year: 1965, in_print: true, subtitle: null },
  },
  {
    id: 'nested', label: 'Nested', title: 'Nested: an object inside an object',
    note: 'The value of author is another object with entries of its own.',
    data: { title: 'Dune', year: 1965, author: { first: 'Frank', last: 'Herbert' } },
  },
  {
    id: 'levels', label: 'Many levels', title: 'Many levels: objects and lists inside each other',
    note: 'A library has shelves, a shelf has books, and a book has an author.',
    data: {
      library: {
        city: 'Paris',
        shelves: [
          { label: 'Science fiction', books: [{ title: 'Dune', author: { first: 'Frank', last: 'Herbert' } }] },
          { label: 'New arrivals', books: [] },
        ],
      },
    },
  },
  {
    id: 'records', label: 'List of records', title: 'List of records: the root is a list',
    note: 'Each item is an object with the same keys. Inventories and settings files often look like this, and people may call each item an entry.',
    data: [
      { name: 'bat', version: '0.27.0', categories: ['Files', 'Terminal'] },
      { name: 'tree', version: '2.3.2', categories: ['Files'] },
    ],
  },
];

const typeOf = value => value === null ? 'null' : Array.isArray(value) ? 'list' : typeof value;
const isGroup = value => value !== null && typeof value === 'object';
const pairs = value => Array.isArray(value) ? value.map((item, index) => [index, item]) : Object.entries(value);

// Quote text that YAML would otherwise read as another type or as punctuation.
function yamlText(value) {
  if (typeof value !== 'string') return String(value);
  const unsafe = value === '' || /^[\s\-?:,[\]{}#&*!|>'"%@`]|: | #|\s$|:$/.test(value)
    || /^(true|false|null|yes|no|on|off|~|[-+.\d][\d_.eE+-]*)$/i.test(value) && !/\..*\./.test(value);
  return unsafe ? JSON.stringify(value) : value;
}

// Each line is { level, path, tokens }. A token is { text, part, path, value }.
// Parts: key, value, colon, comma, dash, object, list.
function toYaml(data) {
  const lines = [];
  function group(value, path, level, indent, lead) {
    for (const [key, child] of pairs(value)) {
      const here = [...path, key];
      const tokens = lead ?? [{ text: ' '.repeat(indent) }];
      lead = null;
      const list = Array.isArray(value);
      if (list) tokens.push({ text: '-', part: 'dash', path: here }, { text: ' ' });
      else tokens.push({ text: yamlText(key), part: 'key', path: here, value: child }, { text: ':', part: 'colon', path: here });
      if (isGroup(child) && pairs(child).length) {
        if (list) {
          group(child, here, level + 1, indent + 2, tokens);  // First child shares the dash's line.
        } else {
          lines.push({ level, path: here, tokens });
          group(child, here, level + 1, indent + 2);
        }
        continue;
      }
      if (!list) tokens.push({ text: ' ' });
      tokens.push(isGroup(child)
        ? { text: Array.isArray(child) ? '[]' : '{}', part: typeOf(child), path: here }
        : { text: yamlText(child), part: 'value', path: here, value: child });
      lines.push({ level, path: here, tokens });
    }
  }
  group(data, [], 1, 0);
  return lines;
}

function toJson(data) {
  const lines = [];
  function write(value, path, level, tokens, comma) {
    const end = comma ? [{ text: ',', part: 'comma', path }] : [];
    if (!isGroup(value)) {
      tokens.push({ text: JSON.stringify(value), part: 'value', path, value }, ...end);
      lines.push({ level, path, tokens });
      return;
    }
    const part = typeOf(value);
    const [open, close] = part === 'list' ? '[]' : '{}';
    const children = pairs(value);
    if (!children.length) {
      tokens.push({ text: open + close, part, path }, ...end);
      lines.push({ level, path, tokens });
      return;
    }
    tokens.push({ text: open, part, path });
    lines.push({ level, path, tokens });
    children.forEach(([key, child], index) => {
      const here = [...path, key];
      const start = [{ text: '  '.repeat(level + 1) }];
      if (part === 'object') {
        start.push({ text: JSON.stringify(key), part: 'key', path: here, value: child }, { text: ':', part: 'colon', path: here }, { text: ' ' });
      }
      write(child, here, level + 1, start, index < children.length - 1);
    });
    lines.push({ level, path, tokens: [{ text: '  '.repeat(level) }, { text: close, part, path }, ...end] });
  }
  write(data, [], 0, [], false);
  return lines;
}
