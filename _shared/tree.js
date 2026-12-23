const order = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
export const folder = path => path.substring(0, path.lastIndexOf('/')) || '.';
// Hide the container in labels and filters, never in URLs or catalog keys.
const prefix = 'ACCOUNTS/';
export const displayPath = path => path.startsWith(prefix) ? path.slice(prefix.length) : path;
export const rootOf = path => folder(displayPath(path)) === '.' ? '.' : displayPath(path).split('/')[0];
export function selectedPage(paths, page) {
  if (!page || paths.includes(page)) return page;
  const moved = prefix + page;
  return paths.includes(moved) ? moved : page;
}
export const pageLabel = path => path.split('/').pop();
export const pageHref = path => './' + path.split('/').map(encodeURIComponent).join('/');

// Preferences are optional: browsing still works with storage disabled.
function read(key) {
  try { return localStorage.getItem('page-browser:' + key); } catch { return null; }
}
function save(key, value) {
  try { localStorage.setItem('page-browser:' + key, value); } catch { /* URL still carries the view. */ }
}

export function browserState(paths, url, isIndex = false) {
  const roots = [...new Set(paths.map(rootOf))].sort(order.compare);
  const params = url.searchParams;
  // Unscoped viewer links (including old bookmarks) still browse all pages.
  const fallback = isIndex && !params.has('q') ? read('root') ?? roots[0] : '';
  const root = params.get('root') ?? fallback;
  return {
    roots,
    root: roots.includes(root) ? root : '',
    view: (params.get('view') ?? read('view')) === 'tree' ? 'tree' : 'list',
    query: params.get('q') ?? '',
    apps: params.get('apps') === '1',
  };
}

export function updateUrl(url, { root, view, query, apps }, isIndex = false) {
  url.searchParams.set('root', root); // An explicit empty root means All.
  url.searchParams.set('view', view);
  if (apps) url.searchParams.set('apps', '1');
  else url.searchParams.delete('apps');
  if (query.trim()) url.searchParams.set('q', query.trim());
  else url.searchParams.delete('q');
  if (isIndex) save('root', root);
  save('view', view);
}

// Both renderers and the full-screen viewer use the same folders-first traversal.
export function pageModel(paths, { root, view, query, apps }, entries = new Map()) {
  const term = query.trim().toLowerCase();
  const matches = paths.filter(path => {
    if (root && rootOf(path) !== root) return false;
    if (apps && !entries.has(path)) return false;
    return path.toLowerCase().includes(term) || entries.get(path)?.title.toLowerCase().includes(term);
  });
  if (view === 'list') {
    const groups = new Map();
    for (const path of matches) {
      const name = folder(displayPath(path));
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(path);
    }
    const folders = [...groups.keys()].sort(order.compare).map(name => ({ name, files: groups.get(name).sort(order.compare) }));
    return { folders, pages: folders.flatMap(group => group.files) };
  }

  const node = () => ({ children: new Map(), files: [], count: 0 });
  const tree = node();
  for (const path of matches) {
    let current = tree;
    for (const name of displayPath(path).split('/').slice(0, -1)) {
      if (!current.children.has(name)) current.children.set(name, node());
      current = current.children.get(name);
      current.count++;
    }
    current.files.push(path);
  }
  const pages = [];
  function visit(current, name = '') {
    const folders = [...current.children.keys()].sort(order.compare).map(key => visit(current.children.get(key), key));
    current.files.sort(order.compare);
    for (const path of current.files) pages.push(path);
    return { name, folders, files: current.files, count: current.count };
  }
  return { tree: visit(tree), pages };
}

export function setFolderState(details, path, state, defaultOpen) {
  const key = `${state.view}:${path}`;
  const searching = !!state.query.trim();
  const saved = read(key);
  let open = searching || (saved === null ? defaultOpen : saved === 'true');
  details.open = open;
  details.ontoggle = () => {
    if (!searching && details.open !== open) {
      open = details.open;
      save(key, String(open));
    }
  };
}

export function renderTree(tree, state, makeRow) {
  const rows = document.createDocumentFragment();
  let index = 0;
  function append(node, parent, prefix) {
    for (const child of node.folders) {
      const path = prefix + child.name;
      const details = document.createElement('details');
      setFolderState(details, path, state, path === state.root);
      const heading = document.createElement('summary');
      const count = document.createElement('small');
      count.textContent = child.count;
      heading.append(child.name, ' ', count);
      details.append(heading);
      append(child, details, path + '/');
      parent.append(details);
    }
    for (const path of node.files) parent.append(makeRow(path, index++));
  }
  append(tree, rows, '');
  return rows;
}

export function folderControls(container, button) {
  function update() {
    button.disabled = !container.querySelector('details');
    button.textContent = container.querySelector('details:not([open])') ? 'Expand all' : 'Collapse all';
  }
  button.onclick = () => {
    const open = !!container.querySelector('details:not([open])');
    for (const item of container.querySelectorAll('details')) item.open = open;
    update();
  };
  container.addEventListener('toggle', update, true);
  return update;
}
