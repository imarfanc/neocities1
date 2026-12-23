import { setupLauncher } from '../_shared/launcher.js';
import { loadCatalog } from '../_shared/catalog.js';
import { browserState, updateUrl, pageModel, pageHref, renderTree, setFolderState, folderControls } from '../_shared/tree.js';

const search = document.querySelector('input');
const main = document.querySelector('main');
const count = document.querySelector('output');
const template = document.querySelector('template');
const url = new URL(location.href);
const updateFolders = folderControls(main, document.querySelector('.expand-all'));

let entries;
function makeLink(path) {
  const link = document.createElement('a');
  link.href = pageHref(path);
  link.textContent = entries.get(path)?.title ?? path.split('/').pop();
  link.title = path;
  return link;
}

async function load() {
  const catalog = await loadCatalog();
  const { paths } = catalog;
  entries = catalog.entries;
  for (const id of ['agent', 'ide']) setupLauncher(document.getElementById(id), id, catalog.launchers);
  const state = browserState(paths, url, true);
  const apps = document.querySelector('#apps');
  apps.hidden = !entries.size && !state.apps;
  apps.onclick = () => { state.apps = !state.apps; render(); };
  const controls = document.querySelector('.roots');
  for (const root of ['', ...state.roots]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = root || 'All';
    button.dataset.root = root;
    button.onclick = () => { state.root = root; render(); };
    controls.append(button);
  }
  const modes = document.querySelectorAll('[data-view]');
  for (const button of modes) {
    button.onclick = () => { state.view = button.dataset.view; render(); };
  }
  search.disabled = false;
  search.value = state.query;
  search.oninput = () => { state.query = search.value; render(); };
  document.addEventListener('keydown', event => {
    if (event.key === '/' && document.activeElement !== search && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      search.focus();
    }
  });

  function render() {
    const { tree, folders, pages } = pageModel(paths, state, entries);
    apps.setAttribute('aria-pressed', state.apps);
    for (const button of controls.children) button.setAttribute('aria-pressed', button.dataset.root === state.root);
    for (const button of modes) button.setAttribute('aria-pressed', button.dataset.view === state.view);
    updateUrl(url, state, true);
    history.replaceState(null, '', url);
    for (const view of document.querySelectorAll('header a')) {
      view.hidden = !pages.length;
      view.search = url.search;
    }
    count.textContent = `${pages.length} ${pages.length === 1 ? 'page' : 'pages'}`;
    main.replaceChildren();
    main.classList.toggle('tree', !!tree);
    if (!pages.length) {
      main.textContent = state.apps ? 'No matching apps in this folder. Try All.' : state.query.trim() ? 'No matching pages.' : 'No HTML pages found.';
    } else if (tree) {
      main.append(renderTree(tree, state, makeLink));
    } else {
      for (const { name, files } of folders) {
        const section = template.content.cloneNode(true);
        setFolderState(section.querySelector('details'), name, state, true);
        section.querySelector('span').textContent = name + '/';
        section.querySelector('small').textContent = files.length;
        const links = section.querySelector('.links');
        for (const path of files) links.append(makeLink(path));
        main.append(section);
      }
    }
    updateFolders();
  }
  render();
}
if (location.protocol !== 'file:') load().catch(error => {
  console.error(error);
  main.textContent = 'Could not load the page list. Check ./serve.py and reload.';
});
