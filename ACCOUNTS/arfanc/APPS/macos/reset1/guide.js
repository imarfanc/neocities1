import { renderGuide } from './render.js';

const key = options.progressKey;
const appearance = { dark: options.defaultDark, compact: options.defaultCompact, sidebar: options.defaultSidebar };
try {
  const saved = JSON.parse(localStorage.getItem(options.appearanceKey));
  for (const mode of Object.keys(appearance)) {
    if (typeof saved?.[mode] === 'boolean') appearance[mode] = saved[mode];
  }
} catch { /* Use defaults when storage is unavailable. */ }

for (const mode of Object.keys(appearance)) {
  const button = document.getElementById(mode);
  function apply() {
    document.documentElement.classList.toggle(mode, appearance[mode]);
    button.setAttribute('aria-pressed', String(appearance[mode]));
  }
  apply();
  button.addEventListener('click', () => {
    appearance[mode] = !appearance[mode];
    apply();
    try {
      localStorage.setItem(options.appearanceKey, JSON.stringify(appearance));
    } catch { /* Preferences still work in memory. */ }
    updateSidebar();
  });
}

async function load(file, optional = false) {
  const response = await fetch(file, { cache: 'no-cache' });
  if (optional && response.status === 404) return null;
  if (!response.ok) throw new Error(`${file} couldn’t be loaded.`);
  let part;
  try {
    part = jsyaml.load(await response.text(), { schema: jsyaml.CORE_SCHEMA });
  } catch (error) {
    throw new Error(`${file} has a YAML error: ${error.message}`);
  }
  return part;
}

try {
  const files = await Promise.all(options.files.map(async file => {
    const part = await load(file);
    if (!Array.isArray(part?.phases)) throw new Error(`${file} needs a list of phases.`);
    return part;
  }));
  // Run notes stay on this Mac, so the published site won't have them. Skip any that are missing.
  const runs = (await Promise.all(options.notes.map(file => load(file, true)))).filter(run => run !== null);
  const guide = Object.assign({}, ...files, { phases: files.flatMap(file => file.phases) });
  const { nav, sections } = renderGuide(guide, runs, [...document.querySelectorAll('[id]')].map(node => node.id));
  document.querySelector('#system').textContent = guide.system;
  document.querySelector('nav').innerHTML = nav;
  document.querySelector('#phases').innerHTML = sections;
} catch (error) {
  document.querySelector('#phases').textContent = `The guide couldn’t be shown. ${error.message}`;
  throw error;
}

const phases = [...document.querySelectorAll('section')];
const tabs = [...document.querySelectorAll('nav button')];
const boxes = [...document.querySelectorAll('.step > input')];
const tasks = [...document.querySelectorAll('[data-task]')];
const progress = document.querySelector('#overall');
const dialog = document.querySelector('dialog');
const links = document.querySelector('#links');
const steps = [...document.querySelectorAll('.step')];
const stops = phases.flatMap(phase => phase.querySelector('.step') ? steps.filter(step => phase.contains(step)) : [phase]);  // Everything the sidebar can show.
const wide = matchMedia('screen and (min-width: 761px)');  // Matches the sidebar rules in style.css.
let active = 0;
let current = null;

function temporaryProgress() {
  document.querySelector('#storage').textContent = 'Progress is temporary in this tab';
}

function save() {
  const done = boxes.filter(box => box.checked).map(box => box.id);
  try {
    localStorage.setItem(key, JSON.stringify({ active, done, tasks: tasks.filter(task => task.checked).map(task => task.dataset.task) }));
  } catch {
    temporaryProgress();
  }
}

// Count a step's tasks. When its lists are alternatives, count the one that's furthest along.
function taskCount(step) {
  const lists = 'chooseOne' in step.dataset ? [...step.querySelectorAll('.tasks')] : [];
  if (!lists.length) lists.push(step);
  return lists.map(list => ({
    checked: list.querySelectorAll('[data-task]:checked').length,
    total: list.querySelectorAll('[data-task]').length,
  })).reduce((best, count) => count.checked > best.checked ? count : best);
}

function updateProgress() {
  progress.max = boxes.length;
  progress.value = boxes.filter(box => box.checked).length;
  document.querySelector('#count').textContent = `${progress.value} of ${progress.max} steps`;
  phases.forEach((phase, index) => {
    const total = phase.querySelectorAll('.step > input').length;
    if (!total) return;
    const checked = phase.querySelectorAll('.step > input:checked').length;
    tabs[index].querySelector('.tally').textContent = `${checked} / ${total}`;
  });
  for (const step of steps) {
    const done = step.querySelector(':scope > input').checked;
    entries.get(step).classList.toggle('done', done);
    entries.get(step).querySelector('.state').textContent = done ? ' (done)' : '';
    const { checked, total } = taskCount(step);
    step.querySelector('.tally').textContent = total ? `${checked} / ${total}` : '';
  }
}

function showPhase(index) {
  active = index;
  phases.forEach((phase, i) => {
    phase.hidden = i !== index;
    tabs[i].setAttribute('aria-pressed', String(i === index));
  });
}

function goToPhase(index) {
  showPhase(index);
  updateSidebar();
  save();
  phases[index].querySelector('h2').focus({ preventScroll: true });
  document.querySelector('nav').scrollIntoView({ block: 'start' });
}

// Sidebar view: phases and steps are listed on the left, with one step at a time on the right.
// It shows the same step elements as the other views, so progress is always shared.
const titleOf = stop => stop.querySelector('.title, h2').textContent;
const entries = new Map();
phases.forEach((phase, index) => {
  const own = steps.filter(step => phase.contains(step));
  if (!own.length) return;
  const list = document.createElement('ol');
  list.className = 'index';
  for (const step of own) {
    const button = document.createElement('button');
    const state = document.createElement('span');
    state.className = 'state';
    const label = document.createElement('span');
    label.append(...step.querySelector('.title').cloneNode(true).childNodes);
    button.append(label, state);
    button.addEventListener('click', () => showStop(step));
    const item = document.createElement('li');
    item.append(button);
    list.append(item);
    entries.set(step, button);
  }
  tabs[index].after(list);
});

function updateSidebar() {
  if (!appearance.sidebar || !wide.matches) return;
  const phase = phases[active];
  if (!current || !phase.contains(current)) {
    const own = steps.filter(step => phase.contains(step));
    current = own.find(step => !step.querySelector(':scope > input').checked) ?? own[0] ?? phase;
  }
  for (const [step, button] of entries) {
    step.classList.toggle('current', step === current);
    if (step === current) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  }
  const details = current.querySelector('details');
  if (details) details.open = true;
  const place = stops.indexOf(current);
  for (const [id, label, stop] of [['previous', 'Previous', stops[place - 1]], ['following', 'Next', stops[place + 1]]]) {
    const button = document.querySelector(`#${id}`);
    button.hidden = !stop;
    if (stop) button.querySelector('span').textContent = `${label}: ${titleOf(stop)}`;
  }
}

function showStop(stop) {
  current = stop;
  showPhase(phases.findIndex(phase => phase.contains(stop)));
  updateSidebar();
  save();
  const main = document.querySelector('main');
  if (main.getBoundingClientRect().top < 0) main.scrollIntoView();
}

document.querySelector('#previous').addEventListener('click', () => showStop(stops[stops.indexOf(current) - 1]));
document.querySelector('#following').addEventListener('click', () => showStop(stops[stops.indexOf(current) + 1]));
wide.addEventListener('change', updateSidebar);
for (const step of steps) {
  step.querySelector('summary').addEventListener('click', event => {
    if (appearance.sidebar && wide.matches) event.preventDefault();  // The shown step stays open.
  });
}

function openNextSteps() {
  for (const phase of phases) {
    const next = phase.querySelector('.step > input:not(:checked) + details');
    phase.querySelectorAll('details').forEach(item => item.open = item === next);
  }
}

try {
  const state = JSON.parse(localStorage.getItem(key));
  if (Number.isInteger(state?.active) && phases[state.active]) active = state.active;
  if (Array.isArray(state?.done)) {
    boxes.forEach(box => box.checked = state.done.includes(box.id));
  }
  if (Array.isArray(state?.tasks)) {
    tasks.forEach(task => task.checked = state.tasks.includes(task.dataset.task));
  }
} catch {
  temporaryProgress();
}
showPhase(active);
openNextSteps();
updateProgress();
updateSidebar();

for (const box of boxes) {
  box.addEventListener('change', () => {
    updateProgress();
    save();
  });
}

// Finishing the tasks ticks their step, and unticking one reopens it. A step can still be ticked by itself.
for (const task of tasks) {
  task.addEventListener('change', () => {
    const step = task.closest('.step');
    const { checked, total } = taskCount(step);
    const box = step.querySelector(':scope > input');
    if (checked === total) box.checked = true;
    else if (!task.checked) box.checked = false;  // Ticking a task never reopens a step marked done by hand.
    updateProgress();
    save();
  });
}

phases.forEach((phase, index) => {
  tabs[index].addEventListener('click', () => {
    showPhase(index);
    updateSidebar();
    save();
  });
  const steps = [...phase.querySelectorAll('details')];
  if (!steps.length) return;
  const expand = phase.querySelector('.expand');
  const allOpen = () => steps.every(step => step.open);
  expand.addEventListener('click', () => {
    const open = !allOpen();
    steps.forEach(step => step.open = open);
  });
  phase.addEventListener('toggle', () => {
    expand.querySelector('span').textContent = allOpen() ? 'Collapse all' : 'Expand all';
  }, true);

  // Keep the sources index in sync with the links alongside each task.
  const heading = document.createElement('h3');
  heading.textContent = phase.querySelector('h2').textContent;
  links.append(heading);
  for (const source of phase.querySelectorAll('a[href^="https://support.apple.com/"]')) {
    links.append(source.cloneNode(true));
  }
});

for (const button of document.querySelectorAll('[data-phase]')) {
  button.addEventListener('click', () => goToPhase(Number(button.dataset.phase)));
}
document.querySelector('#sources').addEventListener('click', () => dialog.showModal());
document.querySelector('#clear').addEventListener('click', () => {
  if (!confirm('Clear all checklist progress in this browser? This only resets the guide.')) return;
  [...boxes, ...tasks].forEach(box => box.checked = false);
  updateProgress();
  openNextSteps();
  current = null;
  goToPhase(0);
});

// Include every instruction even when printing via the browser menu.
let collapsed = [];
document.querySelector('#print').addEventListener('click', () => window.print());
window.addEventListener('beforeprint', () => {
  collapsed = document.querySelectorAll('details:not([open])');
  collapsed.forEach(step => step.open = true);
});
window.addEventListener('afterprint', () => {
  collapsed.forEach(step => step.open = false);
});

for (const button of document.querySelectorAll('[data-copy-script]')) {
  const status = button.parentElement.querySelector('[role="status"]');
  button.addEventListener('click', async () => {
    status.textContent = '';
    try {
      const response = await fetch(button.dataset.copyScript);
      if (!response.ok) throw new Error('Could not load script');
      await navigator.clipboard.writeText(await response.text());
      status.textContent = 'Script copied.';
    } catch {
      status.textContent = 'Copy unavailable. Open View script to copy it manually.';
    }
  });
}
