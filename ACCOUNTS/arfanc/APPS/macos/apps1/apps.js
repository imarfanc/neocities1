const message = document.querySelector('#message');
const nav = document.querySelector('nav');
const search = document.querySelector('#search');
const list = document.querySelector('#groups');
const reinstall = document.querySelector('#reinstall');
const viewKey = 'arfanc-macos-apps1-view-v1';
const detail = document.querySelector('#detail');
const wide = matchMedia('(min-width: 761px)');  // Matches the sidebar rules in style.css.
const tabs = [];
let selected = null;
const tabIcons = ['all', 'casks', 'direct-download', 'app-store', 'setapp', 'my-own-build', 'formulae', 'cli', 'no-app', 'reinstall'];
let active = 'all';
const labels = {
  token: 'Token', full_token: 'Full token', tap: 'Tap', source: 'Source', homepage: 'Homepage', license: 'License',
  categories: 'Categories', installed_version: 'Installed version', installed_from: 'Installed from',
  installed_on: 'Installed', updated_on: 'Updated', app: 'App', bundle_id: 'Bundle ID', app_version: 'Bundle version',
  app_build: 'Bundle build', app_updated_on: 'App updated', latest_version: 'Latest version', download_url: 'Download URL',
  sha256: 'SHA-256', download_size: 'Download size', auto_updates: 'Auto-updates', outdated: 'Outdated',
  command: 'Command', also: 'Related commands', version: 'Version', path: 'Location',
  deprecated: 'Deprecated', disabled: 'Disabled', renamed_to: 'Renamed to',
};
const inHeading = ['name', 'description', 'icon', 'note', 'app_found', 'manual'];

function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children.filter(Boolean));
  return node;
}

async function load(file) {
  const response = await fetch(`data/${file}`, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`data/${file} couldn’t be loaded.`);
  let entries;
  try {
    entries = jsyaml.load(await response.text(), { schema: jsyaml.CORE_SCHEMA }) ?? [];
  } catch (error) {
    throw new Error(`data/${file} has a YAML error: ${error.message}`);
  }
  if (!Array.isArray(entries) || entries.some(entry => !entry?.name)) {
    throw new Error(`data/${file} must be a list where every entry has a name.`);
  }
  return entries;
}

function format(key, value) {
  if (key === 'download_size' && Number(value)) {
    return Number(value) >= 1e9 ? (value / 1e9).toFixed(2) + ' GB' : (value / 1e6).toFixed(1) + ' MB';
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.join(', ');
  if (/^https?:\/\//.test(value)) {
    return element('a', { href: value, target: '_blank', rel: 'noopener noreferrer', textContent: value });
  }
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

function row(item) {
  const alerts = [item.disabled && 'Disabled in Homebrew', item.deprecated && 'Deprecated', item.outdated && 'Outdated'].filter(Boolean);
  const version = item.app_version ?? item.installed_version ?? item.version;
  const details = element('dl');
  for (const [key, value] of Object.entries(item)) {
    if (inHeading.includes(key) || value == null || value === '') continue;
    const label = labels[key] ?? key.replaceAll('_', ' ').replace(/^./, letter => letter.toUpperCase());
    details.append(element('dt', { textContent: label }), element('dd', {}, format(key, value)));
  }
  const node = element('li', {}, element('details', {},
    element('summary', { title: item.name },
      // Entries without an icon get a stand-in, which only the icon and list views show.
      element('img', { src: item.icon ? `data/${item.icon}` : 'svgs/terminal.svg', className: item.icon ? '' : 'stand-in',
        alt: '', width: 48, height: 48, loading: 'lazy' }),
      element('div', {},
        element('div', { className: 'name' }, element('strong', { textContent: item.name }),
          version != null && element('span', { textContent: version })),
        alerts.length && element('p', { className: 'alert', textContent: alerts.join(' · ') }),
        (item.note || item.description) && element('p', { textContent: item.note || item.description })),
      element('span', { className: 'extra', textContent: [item.categories].flat()[0] ?? '' }),
      element('span', { className: 'extra', textContent: item.app_updated_on ?? item.updated_on ?? item.installed_on ?? '' })),
    details));
  node.dataset.text = [item.name, item.full_token, item.token, item.command, item.also, item.installed_from, item.description, item.note, item.source, item.categories]
    .flat().filter(Boolean).join(' ').toLowerCase();
  return node;
}

async function showCommands(casks, formulae) {
  const ready = casks.filter(item => item.app_found !== false && !item.disabled);
  const commands = [
    ['Install Homebrew, from brew.sh', '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"'],
    ['Install formulae', 'brew install ' + formulae.map(item => item.full_token || item.token || item.name).join(' ')],
    ['Install casks', 'brew install --cask ' + ready.map(item => item.full_token || item.token || item.name).join(' ')],
  ];
  for (const [title, command] of commands) {
    const code = element('pre', { textContent: command });
    const button = element('button', { type: 'button', textContent: 'Copy' });
    button.setAttribute('aria-label', 'Copy: ' + title);
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(command);
        button.textContent = 'Copied';
      } catch {
        getSelection().selectAllChildren(code);
        button.textContent = 'Press ⌘C';
      }
      setTimeout(() => button.textContent = 'Copy', 2000);
    });
    document.querySelector('#commands').append(
      element('div', { className: 'command' }, element('h3', { textContent: title }), button, code));
  }
  try {
    const { highlight } = await import('../../../_shared/vendor/shiki/shiki-bash.min.js');
    for (const code of document.querySelectorAll('#commands pre')) {
      // Shiki escapes the command. Keep the pre so Copy can still select it.
      const colored = new DOMParser().parseFromString(highlight(code.textContent), 'text/html');
      code.replaceChildren(...colored.querySelector('pre').childNodes);
    }
  } catch { /* The plain commands still work. */ }
}

function show(casks, apps, formulae, tools) {
  const found = casks.filter(item => item.app_found !== false);
  const notes = {
    'Direct download': 'Signed apps from outside Homebrew, Setapp and the App Store. macOS doesn’t record whether one came from a DMG, ZIP or installer.',
    'App Store': 'Includes iPhone and iPad apps.',
    'Setapp': 'Installed through a Setapp subscription.',
    'My own build': 'Built locally, without a developer signature.',
  };
  const short = { 'Direct download': 'Direct', 'My own build': 'My builds' };
  // Keep the groups in this order; any others follow.
  const toolOrder = ['AI tools', 'Languages and packages', 'Terminal and system', 'Installed with apps', 'Built into macOS'];
  const sources = [...new Set([...Object.keys(notes), ...apps.map(item => item.source ?? 'Other')])];
  const groups = [
    ['casks', 'Casks', 'Homebrew casks', 'Apps installed with brew install --cask.', found],
    ...sources.map(source => [source.toLowerCase().replace(/[^a-z0-9]+/g, '-'), short[source] ?? source, source, notes[source],
      apps.filter(item => (item.source ?? 'Other') === source)]),
    ['formulae', 'Formulae', 'Homebrew formulae', 'Command-line tools installed on request. Dependencies are left out.', formulae],
    ['cli', 'CLI tools', 'Command-line tools', 'Other commands on your PATH, plus a selection of the ones built into macOS. Homebrew formulae have their own tab.', tools],
    ['no-app', 'No app', 'Cask records without an app', 'Homebrew still lists these, but no matching app was found.', casks.filter(item => item.app_found === false)],
  ].filter(group => group[4].length);

  addTab('all', 'All');
  for (const [id, label, title, note, items] of groups) {
    const section = element('section', { id }, element('h2', { textContent: title }),
      note && element('p', { textContent: note }));
    if (id === 'cli') {
      const names = items.map(item => [item.categories].flat()[0] ?? 'Other');
      for (const name of new Set([...toolOrder, ...names])) {
        const members = items.filter((item, index) => names[index] === name);
        if (members.length) section.append(element('div', { className: 'subgroup' }, element('h3', { textContent: name }), element('ul', {}, ...members.map(row))));
      }
    } else {
      section.append(element('ul', {}, ...items.map(row)));
    }
    list.append(section);
    addTab(id, label);
  }
  addTab('reinstall', 'Reinstall');
  document.querySelector('#summary').textContent = `${found.length + apps.length} apps and ${formulae.length + tools.length} command-line tools`;
  showCommands(casks, formulae);
  openHash();
}

function addTab(id, label) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `svgs/tabs.svg#${tabIcons.includes(id) ? id : 'other'}`);
  icon.setAttribute('aria-hidden', 'true');
  icon.append(use);
  const button = element('button', { type: 'button' }, icon, element('span', { textContent: label }),
    id !== 'reinstall' && element('small'));
  button.addEventListener('click', () => {
    active = id;
    history.replaceState(null, '', id === 'all' ? location.pathname + location.search : '#' + id);
    update();
  });
  nav.append(button);
  tabs.push({ id, button });
}

// Sidebar view: the list stays on the left and the selected entry's details show on the right.
const usesSidebar = () => list.dataset.view === 'sidebar' && wide.matches;
const visibleItems = () => [...list.querySelectorAll('section:not([hidden]) li:not([hidden])')];

function select(item) {
  selected?.querySelector('summary').removeAttribute('aria-current');
  selected = item;
  selected.querySelector('summary').setAttribute('aria-current', 'true');
  const [icon, heading] = item.querySelector('summary').children;
  const about = heading.cloneNode(true);
  const name = about.querySelector('strong');
  name.replaceWith(element('h2', { textContent: name.textContent }));
  detail.replaceChildren(element('div', { className: 'about' }, icon.cloneNode(), about), item.querySelector('dl').cloneNode(true));
  detail.scrollTop = 0;
}

function updateSidebar() {
  const items = usesSidebar() ? visibleItems() : [];
  detail.hidden = !items.length;
  if (!items.length) {
    selected?.querySelector('summary').removeAttribute('aria-current');  // Remembered for when the sidebar returns.
    return;
  }
  const next = items.includes(selected) ? selected : items[0];
  if (!next.querySelector('[aria-current]')) select(next);
}

list.addEventListener('click', event => {
  const summary = event.target.closest('summary');
  if (!summary || !usesSidebar()) return;
  event.preventDefault();  // Show the details on the right instead of opening them in the list.
  select(summary.closest('li'));
});
list.addEventListener('keydown', event => {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!step || !usesSidebar() || !event.target.matches('summary')) return;
  event.preventDefault();
  const items = visibleItems();
  const next = items[items.indexOf(event.target.closest('li')) + step];
  if (!next) return;
  select(next);
  next.querySelector('summary').focus();
});
wide.addEventListener('change', updateSidebar);

function openHash() {
  const id = location.hash.slice(1);
  active = tabs.some(tab => tab.id === id) ? id : 'all';
  update();
}

// Show the active tab, filtered by the search. Each tab counts its own matches.
function update() {
  const query = search.value.trim().toLowerCase();
  const counts = { all: 0 };
  for (const section of list.children) {
    counts[section.id] = 0;
    for (const item of section.querySelectorAll('li')) {
      item.hidden = !item.dataset.text.includes(query);
      if (!item.hidden) counts[section.id]++;
    }
    for (const group of section.querySelectorAll('.subgroup')) group.hidden = !group.querySelector('li:not([hidden])');
    counts.all += counts[section.id];
    section.hidden = !counts[section.id] || (active !== 'all' && active !== section.id);
  }
  for (const { id, button } of tabs) {
    button.setAttribute('aria-pressed', String(id === active));
    if (id in counts) button.querySelector('small').textContent = counts[id];
  }
  updateSidebar();
  reinstall.hidden = active !== 'reinstall';
  message.textContent = counts[active] === 0
    ? (counts.all ? `No matches in this tab. ${counts.all} in All.` : 'No matches.') : '';
}

const views = [...document.querySelectorAll('[name=view]')];
function setView(view) {
  list.dataset.view = view;
  for (const input of views) input.checked = input.value === view;
  updateSidebar();
}
try {
  const saved = localStorage.getItem(viewKey);
  if (views.some(input => input.value === saved)) setView(saved);
} catch { /* Start with cards when storage is unavailable. */ }
for (const input of views) {
  input.addEventListener('change', () => {
    setView(input.value);
    try {
      localStorage.setItem(viewKey, input.value);
    } catch { /* The view still changes for this visit. */ }
  });
}

Promise.all(['casks.yaml', 'apps.yaml', 'formulae.yaml', 'tools.yaml'].map(load)).then(files => {
  show(...files);
  search.addEventListener('input', () => {
    if (active === 'reinstall' && search.value) active = 'all';
    update();
  });
  window.addEventListener('hashchange', openHash);
}).catch(error => message.textContent = error.message);
