
const source = document.querySelector('pre');
const message = document.querySelector('small');
const list = document.querySelector('#sessions');
const firstSession = list.querySelector('label');
let beforeSetup = true;
const parts = promptSections.map(section => {
  const span = document.createElement('span');
  if (section.id) span.id = section.id;
  if (section.color) span.style.color = section.color;
  const [before, after] = section.text.split('{report}');
  span.textContent = before;
  if (after !== undefined) {
    const report = document.createElement('span');
    report.id = 'report';
    span.append(report, after);
  }
  if (section.id === 'setup') {
    beforeSetup = false;
    source.append(span);
    return { span };
  }
  const label = addOption('sessions', { label: section.label, enabled: true });
  label.style.color = section.color;
  if (beforeSetup) list.insertBefore(label, firstSession);
  return { span, box: label.querySelector('input') };
});

function addOption(group, option) {
  const label = document.createElement('label');
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.defaultChecked = option.enabled;
  if (option.value) box.value = option.value;
  if (option.shell) box.id = 'appsShell';
  const tick = document.createElement('i');
  tick.className = 'tick';
  tick.setAttribute('aria-hidden', 'true');
  label.append(box, tick, option.label);
  if (option.detail) {
    const detail = document.createElement('em');
    detail.textContent = option.detail;
    label.append(detail);
  }
  document.getElementById(group).append(label);
  return label;
}
for (const project of serverProjects) {
  addOption('projects', {
    label: project.name, detail: project.port, enabled: project.enabled,
    value: `${project.name} (${project.port}) — ${project.command}`
  });
}
for (const tab of agentOptions) {
  const folder = tab.cwd.split('/').filter(Boolean).at(-1);
  const row = addOption('workers', {
    ...tab,
    detail: tab.shell ? tab.detail : folder,
    value: tab.value + ' in ' + tab.cwd
  });
  row.querySelector('em').title = tab.cwd;
}

const setup = document.querySelector('#setup');
const masterSetup = document.querySelector('#rexSetup');
const boxes = [...document.querySelectorAll('#sessionTree > label > input')];
const setupLeaves = [...document.querySelectorAll('#sessionTree input:not([value="servers"]):not([value="agents"])')];
const projects = [...document.querySelectorAll('#projects input')];
const servers = document.querySelector('#sessions input[value="servers"]');
const appsShell = document.querySelector('#appsShell');
const agents = document.querySelector('#sessions input[value="agents"]');
const workers = [...document.querySelectorAll('#workers input')];
function syncGroup(event, master, children) {
  if (event?.target === master) {
    for (const child of children) child.checked = master.checked;
  }
  const enabled = children.filter(child => child.checked);
  master.checked = enabled.length > 0;
  master.indeterminate = master.checked && enabled.length < children.length;
  return enabled;
}

function updateSessions(event) {
  syncGroup(event, masterSetup, setupLeaves);
  const active = syncGroup(event, servers, projects).map(project => project.value);
  const enabled = syncGroup(event, agents, workers);
  const names = enabled.map(worker => worker.value);
  const selected = new Set(boxes.filter(box => box.checked).map(box => box.value));
  const rows = sessionLines.filter(line => selected.has(line.slice(2, line.indexOf(':'))))
    .map(line => line.startsWith('- servers:') ?
      line + ':\n  - ' + active.join('\n  - ') : line)
    .map(line => line.startsWith('- agents:') ? '- agents: ' + names.join(', ') : line);
  const checks = [];
  const subjects = [];
  if (enabled.some(worker => worker !== appsShell)) {
    checks.push('Verify that each agent is running, signed in and responsive.');
    subjects.push('agents');
  }
  if (selected.has('servers')) {
    checks.push('Verify that each server answers HTTP as the expected project.');
    subjects.push('servers');
  }
  const noun = rows.length === 1 ? 'session' : 'sessions';
  setup.textContent = rows.length ? [
    'REX SETUP',
    'Work from ~/Documents/GitHub and use the following ' + noun + ':\n' + rows.join('\n'),
    ...checks
  ].join('\n\n') + '\n\n' : '';
  source.replaceChildren(...parts.filter(part => !part.box || part.box.checked).map(part => part.span));
  const report = source.querySelector('#report');
  if (report) report.textContent = subjects.length
    ? '- After setup, identify any ' + subjects.join(' or ') + ' you couldn’t verify.\n' : '';
  document.querySelector('#count').textContent = rows.length + (rows.length === 1 ? ' session' : ' sessions');
  document.querySelector('#length').textContent = source.textContent.length.toLocaleString() + ' characters';
  message.textContent = '';
}
document.querySelector('#sessions').onchange = updateSessions;

updateSessions();
const panes = document.querySelectorAll('[data-pane]');
function showPane(name) {
  document.body.dataset.view = name;
  panes.forEach(b => b.setAttribute('aria-pressed', b.dataset.pane === name));
}
panes.forEach(b => b.onclick = () => showPane(b.dataset.pane));
document.querySelector('#reset').onclick = () => {
  for (const box of document.querySelectorAll('input')) box.checked = box.defaultChecked;
  updateSessions();
};
function selectPrompt() {
  showPane('preview');
  source.focus({preventScroll:true});
  window.getSelection().selectAllChildren(source);
  message.textContent = 'Selected. Press ⌘C or Ctrl+C to copy.';
}
document.querySelector('#select').onclick = selectPrompt;
let copyTimer;
document.querySelector('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(source.textContent);
    message.textContent = 'Copied. Ready to paste.';
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { message.textContent = ''; }, 2200);
  } catch {
    selectPrompt();
  }
};
