import { loadCatalog } from '../_shared/catalog.js';
import { browserState, updateUrl, pageModel, pageHref, pageLabel, displayPath, selectedPage, folder, renderTree, folderControls } from '../_shared/tree.js';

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
const expand = document.querySelector('#expand-all');
const breadcrumb = document.querySelector('#path');
const updateFolders = list && folderControls(list, expand);
let pages = [];
let index = 0;
let current;
let selected;

let catalog;
function pageIcon(path) {
  const icon = catalog.icons[path];
  if (!icon) return null;
  try {
    const page = new URL(pageHref(path), root);
    const url = new URL(icon.href, icon.base ? new URL(icon.base, page) : page);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

function drawer(open) {
  const mobile = matchMedia('(max-width: 720px)').matches;
  if (mobile) toggle.setAttribute('aria-expanded', open);
  else toggle.removeAttribute('aria-expanded');
  document.querySelector('aside').classList.toggle('open', mobile && open);
}

// Only load icons for visible rows, not hidden folders or a closed mobile drawer.
const icons = list && new IntersectionObserver(entries => {
  for (const { target: row, isIntersecting } of entries) {
    if (!isIntersecting || !row.isConnected) continue;
    icons.unobserve(row);
    const src = pageIcon(row.title);
    if (!src) continue;
    const img = document.createElement('img');
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => { row.prepend(img); row.classList.add('has-icon'); };
    img.src = src;
  }
}, { root: list });

function makeRow(path, i) {
  const row = document.createElement('button');
  row.dataset.pageIndex = i;
  row.textContent = catalog.entries.get(path)?.title ?? pageLabel(path);
  row.title = path;
  row.onclick = () => { show(i); drawer(false); };
  if (catalog.icons[path]) icons.observe(row);
  return row;
}

function renderList({ tree, folders }, state) {
  icons.disconnect();
  treeToggle.setAttribute('aria-pressed', !!tree);
  expand.hidden = !tree;
  if (tree) {
    list.replaceChildren(renderTree(tree, state, makeRow));
  } else {
    const rows = document.createDocumentFragment();
    let i = 0;
    for (const { name, files } of folders) {
      const title = document.createElement('h2');
      title.textContent = name + '/';
      rows.append(title);
      for (const path of files) rows.append(makeRow(path, i++));
    }
    list.replaceChildren(rows);
  }
  if (!pages.length) list.textContent = 'No matching pages.';
  updateFolders();
}

function show(i) {
  index = (i + pages.length) % pages.length;
  const path = pages[index];
  const position = `${index + 1} / ${pages.length}`;
  document.querySelector('nav span').textContent = path.split('/').pop();
  document.querySelector('nav small').textContent = `${position} · ${folder(displayPath(path))}`;
  document.title = `${path} · ${position}`;
  url.searchParams.set('page', path);
  history.replaceState(null, '', url);
  if (list) {
    breadcrumb.textContent = path.split('/').join(' / ');
    breadcrumb.title = path;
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
    frame.contentWindow.location.replace(new URL(pageHref(path), root).href);
  }
}

async function start() {
  catalog = await loadCatalog();
  const all = catalog.paths;
  const state = browserState(all, url);
  function filter() {
    updateUrl(url, state);
    url.searchParams.delete('page');
    back.search = url.search;
    const model = pageModel(all, state, catalog.entries);
    pages = model.pages;
    if (list) {
      renderList(model, state);
      breadcrumb.hidden = !pages.length;
    }
    frame.hidden = !pages.length;
    message.hidden = !!pages.length;
    prev.hidden = next.hidden = !list && pages.length < 2;
    prev.disabled = next.disabled = pages.length < 2;
    if (pages.length) {
      show(Math.max(0, pages.indexOf(current ?? initialPage)));
    } else {
      message.textContent = state.query.trim() ? 'No matching pages.' : 'No HTML pages found.';
      document.querySelector('nav span').textContent = 'Page list';
      document.querySelector('nav small').textContent = '0 pages';
      if (list) document.querySelector('#cycle').search = back.search;
      history.replaceState(null, '', url);
    }
  }
  const initialPage = selectedPage(all, url.searchParams.get('page'));
  if (search) {
    treeToggle.onclick = () => {
      state.view = state.view === 'tree' ? 'list' : 'tree';
      filter();
    };
    drawer(false);
    matchMedia('(max-width: 720px)').addEventListener('change', () => {
      drawer(false);
      selected?.scrollIntoView({ block: 'nearest' });
    });
    search.value = state.query;
    search.oninput = () => { state.query = search.value; filter(); };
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
  filter();
}
start().catch(() => { message.textContent = 'Could not load the pages. Run ./serve.py and open its local address.'; });
