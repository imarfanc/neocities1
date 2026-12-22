const frame = document.querySelector('iframe');
const message = document.querySelector('[role="status"]');
const back = document.querySelector('#back');
const prev = document.querySelector('#prev');
const next = document.querySelector('#next');
const search = document.querySelector('#filter');
const list = document.querySelector('#pages');
const toggle = document.querySelector('#toggle');
const url = new URL(location.href);
const root = new URL('../', import.meta.url);
const order = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const folder = path => path.substring(0, path.lastIndexOf('/')) || '.';
let pages = [];
let index = 0;
let current;
let selected;

function drawer(open) {
  const mobile = matchMedia('(max-width: 720px)').matches;
  if (mobile) toggle.setAttribute('aria-expanded', open);
  else toggle.removeAttribute('aria-expanded');
  document.querySelector('aside').classList.toggle('open', mobile && open);
}

function renderList() {
  const rows = document.createDocumentFragment();
  let group;
  pages.forEach((path, i) => {
    if (group !== folder(path)) {
      group = folder(path);
      const title = document.createElement('h2');
      title.textContent = group + '/';
      rows.append(title);
    }
    const row = document.createElement('button');
    row.textContent = path.split('/').pop();
    row.title = path;
    row.onclick = () => {
      show(i);
      drawer(false);
    };
    rows.append(row);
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
    selected = list.querySelectorAll('button')[index];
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
