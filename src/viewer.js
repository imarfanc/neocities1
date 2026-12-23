const frame = document.querySelector('iframe');
const message = document.querySelector('[role="status"]');
const back = document.querySelector('#back');
const prev = document.querySelector('#prev');
const next = document.querySelector('#next');
const search = document.querySelector('#filter');
const list = document.querySelector('#pages');
const toggle = document.querySelector('#toggle');
const treeToggle = document.querySelector('#tree-view');
const url = new URL(location.href);
const root = new URL('../', import.meta.url);
const order = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const folder = path => path.substring(0, path.lastIndexOf('/')) || '.';
let pages = [];
let index = 0;
let current;
let selected;
let treeMode = false;
const iconCache = new Map();
let activeIconRequests = 0;
const iconQueue = [];
function pageIcon(path) {
  if (iconCache.has(path)) return iconCache.get(path);
  const promise = new Promise(resolve => {
    iconQueue.push(async () => {
      try {
        const pageUrl = new URL('./' + path.split('/').map(encodeURIComponent).join('/'), root);
        const response = await fetch(pageUrl);
        if (!response.ok) return resolve(null);
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        const icon = [...doc.querySelectorAll('link[rel][href]')].find(link => link.rel.toLowerCase().split(/\s+/).includes('icon'));
        const href = icon?.getAttribute('href');
        const base = doc.querySelector('base[href]')?.getAttribute('href');
        const iconUrl = href && new URL(href, base ? new URL(base, pageUrl) : pageUrl);
        resolve(iconUrl && ['http:', 'https:'].includes(iconUrl.protocol) ? iconUrl.href : null);
      } catch { resolve(null); }
    });
    drainIcons();
  });
  iconCache.set(path, promise);
  return promise;
}
function drainIcons() {
  while (activeIconRequests < 6 && iconQueue.length) {
    activeIconRequests++;
    iconQueue.shift()().finally(() => { activeIconRequests--; drainIcons(); });
  }
}

function drawer(open) {
  const mobile = matchMedia('(max-width: 720px)').matches;
  if (mobile) toggle.setAttribute('aria-expanded', open);
  else toggle.removeAttribute('aria-expanded');
  document.querySelector('aside').classList.toggle('open', mobile && open);
}

function renderList() {
  const rows = document.createDocumentFragment();
  const makeRow = (path, i) => {
    const row = document.createElement('button');
    row.dataset.pageIndex = i;
    row.textContent = path.split('/').pop();
    row.title = path;
    pageIcon(path).then(src => {
      if (!src) return;
      const img = document.createElement('img');
      img.alt = '';
      img.onload = () => { row.prepend(img); row.classList.add('has-icon'); };
      img.src = src;
    });
    row.onclick = () => { show(i); drawer(false); };
    return row;
  };
  if (treeMode) {
    const rootNode = { folders: new Map(), files: [] };
    pages.forEach((path, i) => {
      const parts = path.split('/'); parts.pop();
      let node = rootNode;
      for (const part of parts) {
        if (!node.folders.has(part)) node.folders.set(part, { folders: new Map(), files: [] });
        node = node.folders.get(part);
      }
      node.files.push({ path, i });
    });
    function append(node, parent) {
      for (const [name, child] of node.folders) {
        const details = document.createElement('details');
        details.open = true;
        const summary = document.createElement('summary'); summary.textContent = name;
        details.append(summary); append(child, details); parent.append(details);
      }
      node.files.forEach(({ path, i }) => parent.append(makeRow(path, i)));
    }
    append(rootNode, rows);
    list.replaceChildren(rows);
    if (!pages.length) list.textContent = 'No matching pages.';
    return;
  }
  let group;
  pages.forEach((path, i) => {
    if (group !== folder(path)) {
      group = folder(path);
      const title = document.createElement('h2');
      title.textContent = group + '/';
      rows.append(title);
    }
    rows.append(makeRow(path, i));
  });
  list.replaceChildren(rows);
  if (!pages.length) list.textContent = 'No matching pages.';
}

function show(i) {
  index = (i + pages.length) % pages.length;
  const path = pages[index];
  const position = `${index + 1} / ${pages.length}`;
  document.querySelector('nav span').textContent = path.split('/').pop();
  document.querySelector('nav small').textContent = `${position} · ${folder(path)}`;
  document.title = `${path} · ${position}`;
  url.searchParams.set('page', path);
  history.replaceState(null, '', url);
  if (list) {
    selected?.removeAttribute('aria-current');
    selected = list.querySelector(`[data-page-index="${index}"]`);
    for (let parent = selected.parentElement; parent && parent !== list; parent = parent.parentElement) {
      if (parent.tagName === 'DETAILS') parent.open = true;
    }
    selected.setAttribute('aria-current', 'page');
    selected.scrollIntoView({ block: 'nearest' });
    document.querySelector('#cycle').search = url.search;
  }
  if (current !== path) {
    current = path;
    frame.title = path;
    const src = './' + path.split('/').map(encodeURIComponent).join('/');
    frame.contentWindow.location.replace(new URL(src, root).href);
  }
}

async function start() {
  const response = await fetch(new URL('_pages.json', root));
  if (!response.ok) throw Error(response.status);
  const all = (await response.json()).sort((a, b) => order.compare(folder(a), folder(b)) || order.compare(a, b));
  function filter(value) {
    const query = value.trim().toLowerCase();
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    back.search = query ? '?q=' + encodeURIComponent(query) : '';
    pages = all.filter(path => path.toLowerCase().includes(query));
    if (list) renderList();
    frame.hidden = !pages.length;
    message.hidden = !!pages.length;
    prev.hidden = next.hidden = !list && pages.length < 2;
    prev.disabled = next.disabled = pages.length < 2;
    if (pages.length) {
      show(Math.max(0, pages.indexOf(url.searchParams.get('page'))));
    } else {
      message.textContent = query ? 'No matching pages.' : 'No HTML pages found.';
      if (list) {
        document.querySelector('nav span').textContent = 'Page list';
        document.querySelector('nav small').textContent = '0 pages';
        document.querySelector('#cycle').search = back.search;
        history.replaceState(null, '', url);
      }
    }
  }
  const query = url.searchParams.get('q') || '';
  if (search) {
    treeToggle.onclick = () => {
      treeMode = !treeMode;
      treeToggle.setAttribute('aria-pressed', String(treeMode));
      renderList();
      if (pages.length) show(index);
    };
    drawer(false);
    matchMedia('(max-width: 720px)').addEventListener('change', () => {
      drawer(false);
      selected?.scrollIntoView({ block: 'nearest' });
    });
    search.value = query;
    search.oninput = () => filter(search.value);
    toggle.onclick = () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      drawer(open);
      if (open) selected?.scrollIntoView({ block: 'nearest' });
    };
  }
  prev.onclick = () => show(index - 1);
  next.onclick = () => show(index + 1);
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target === search) return;
    if (event.key === 'Escape') {
      if (toggle?.getAttribute('aria-expanded') === 'true') drawer(false);
      else back.click();
    }
    if (event.key === 'ArrowLeft') prev.click();
    if (event.key === 'ArrowRight') next.click();
  });
  filter(query);
}
start().catch(() => { message.textContent = 'Could not load the pages. Run ./serve.py and open its local address.'; });
