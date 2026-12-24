const $ = selector => document.querySelector(selector);
function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children.filter(child => child != null));
  return node;
}

// ---- Search example ----
const folders = [
  { path: '~/.local/bin', has: ['claude', 'uv'] },
  { path: '/opt/homebrew/bin', has: ['brew', 'gh', 'python3'] },
  { path: '/usr/local/bin', has: ['ollama'] },
  { path: '/usr/bin', has: ['curl', 'git', 'python3', 'ssh'] },
  { path: '/bin', has: ['cat', 'cp', 'ls', 'zsh'] },
  { path: '/usr/sbin', has: ['diskutil'] },
  { path: '/sbin', has: ['mount', 'ping'] },
];
const special = {
  cd: 'cd is built into the shell, so PATH isn’t searched at all.',
  './backup.sh': 'The name contains a slash, so the shell runs that exact file and skips PATH.',
};
const names = ['git', 'python3', 'ls', 'gh', 'ping', 'cd', './backup.sh', 'banana'];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let command = 'git';
let run = 0;

function folderIcon() {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 32 26');
  icon.setAttribute('aria-hidden', 'true');
  for (const [name, d] of [['back', 'M2 5q0-3 3-3h7l3 4h12q3 0 3 3v12q0 3-3 3H5q-3 0-3-3Z'], ['front', 'M2 11h28v10q0 3-3 3H5q-3 0-3-3Z']]) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('class', name);
    path.setAttribute('d', d);
    icon.append(path);
  }
  return icon;
}

async function search(animate) {
  const id = ++run;
  const order = [...folders];
  if ($('#last').checked) order.push(...order.splice(1, 1));
  for (const button of $('#commands').children) button.setAttribute('aria-pressed', String(button.value === command));
  const rows = order.map(({ path, has }) => element('li', {}, folderIcon(), element('code', { textContent: path }),
    element('span', { className: 'files' }, ...has.map(name => element('span', { textContent: name, className: name === command ? 'match' : '' }))),
    element('span', { className: 'state' })));
  $('#folders').replaceChildren(...rows);
  const mark = (row, state, text) => {
    row.className = state;
    row.querySelector('.state').textContent = text;
  };
  if (special[command]) {
    rows.forEach(row => mark(row, 'unread', 'Not checked'));
    $('#result').textContent = special[command];
    return;
  }
  const hit = order.findIndex(folder => folder.has.includes(command));
  $('#result').textContent = `Looking for ${command}…`;
  for (const [index, row] of rows.entries()) {
    if (hit >= 0 && index > hit) {
      const copy = order[index].has.includes(command);
      mark(row, copy ? 'shadowed' : 'unread', copy ? 'Another copy, never reached' : 'Not checked');
      continue;
    }
    if (animate && !calm.matches) {
      mark(row, 'looking', 'Looking…');
      await new Promise(resolve => setTimeout(resolve, 320));
      if (id !== run) return;  // Another search has started.
    }
    mark(row, index === hit ? 'found' : 'passed', index === hit ? 'Found: runs this one' : 'Not here');
  }
  $('#result').textContent = hit < 0
    ? `zsh: command not found: ${command}. The shell checked all ${order.length} folders.`
    : `Runs ${order[hit].path}/${command}, found in folder ${hit + 1} of ${order.length}.`;
}

for (const name of names) {
  const button = element('button', { type: 'button', value: name, textContent: name });
  button.addEventListener('click', () => {
    command = name;
    search(true);
  });
  $('#commands').append(button);
}
$('#last').addEventListener('change', () => {
  command = 'python3';  // The one command here that the order changes.
  search(true);
});
search(false);

// ---- PATH reader ----
const known = [
  [/^\/bin$/, 'Essential macOS commands, such as ls and zsh'],
  [/^\/usr\/bin$/, 'Most commands that come with macOS'],
  [/^\/s?bin$|^\/usr\/sbin$/, 'macOS system administration tools'],
  [/^\/usr\/local\/s?bin$/, 'Tools you or an installer added; Homebrew on Intel Macs'],
  [/^\/opt\/homebrew\/s?bin$/, 'Homebrew on Apple silicon Macs'],
  [/^\/(System\/Cryptexes|var\/run\/com\.apple\.security\.cryptexd)\//, 'Managed by macOS so Apple can update parts of the system separately. It may be empty or missing.'],
  [/^\/Library\/Apple\/usr\/bin$/, 'Extra tools from Apple'],
  [/\.app\/Contents\//, 'Tools inside an app'],
  [/\/\.cargo\/bin$/, 'Rust tools'],
  [/\/\.deno\/bin$/, 'Deno and tools installed with it'],
  [/\/\.bun\/bin$/, 'Bun and tools installed with it'],
  [/\/pnpm(\/bin)?$/, 'pnpm and tools installed with it'],
  [/\/vite-plus\//, 'Vite+, including its Node.js commands'],
  [/\/(\.nvm|\.fnm|\.volta|\.nodenv)\//, 'A Node.js version manager'],
  [/\/(\.pyenv|\.rbenv)\//, 'A Python or Ruby version manager'],
  [/\/go\/bin$/, 'Go tools'],
  [/\/\.opencode\/bin$/, 'OpenCode'],
  [/\/\.atuin\/bin$/, 'Atuin shell history'],
  [/\/\.claude\//, 'Added by Claude Code'],
  [/^(~|\$HOME|\/Users\/[^/]+)\/(\.local\/)?bin$/, 'Tools for your user account only'],
  [/^(~|\$HOME|\/Users\/[^/]+)\//, 'Somewhere in your home folder, probably added by a tool you installed'],
];

function readPath() {
  const text = $('#paste').value.trim().replace(/^(export\s+)?PATH=/, '').replace(/^(["'])(.*)\1$/s, '$2');
  const parts = text ? text.split(/[:\n]/).map(part => part.trim()) : [];
  const seen = new Map();
  const rows = parts.map((part, index) => {
    const folder = part.length > 1 ? part.replace(/\/+$/, '') : part;
    let warning = '';
    if (seen.has(folder)) warning = `Repeat of number ${seen.get(folder)}. Harmless, because the earlier one is used.`;
    else if (!folder || folder === '.') warning = 'This means the folder you’re in, so commands there can run by accident. Best removed.';
    else if (!/^[/~$]/.test(folder)) warning = 'Not a full location, so it changes with the folder you’re in. Best to start it with /.';
    else if (folder.startsWith('~')) warning = 'A ~ left inside PATH may not work in every program. Use $HOME when you set it.';
    if (!seen.has(folder)) seen.set(folder, index + 1);
    const about = known.find(([pattern]) => pattern.test(folder))?.[1] ?? (folder ? 'Not one this page knows. Probably added by a tool you installed.' : '');
    return element('li', { className: warning ? 'warn' : '' }, element('code', { textContent: part || '(empty)' }),
      element('p', { textContent: warning || about }));
  });
  $('#read').replaceChildren(...rows);
  const repeats = parts.length - seen.size;
  $('#summary').textContent = parts.length
    ? `${parts.length} ${parts.length === 1 ? 'folder' : 'folders'}, searched from top to bottom${repeats ? `. ${repeats} repeated` : ''}.` : 'Paste a PATH above.';
}
$('#paste').addEventListener('input', readPath);
readPath();

// ---- Colour the commands. They stay readable if this fails. ----
import('../../../_shared/vendor/shiki/shiki-bash.min.js').then(({ highlight }) => {
  for (const code of document.querySelectorAll('.cmd pre')) {
    const colored = new DOMParser().parseFromString(highlight(code.textContent), 'text/html');
    code.replaceChildren(...colored.querySelector('pre').childNodes);
  }
}).catch(() => {});
