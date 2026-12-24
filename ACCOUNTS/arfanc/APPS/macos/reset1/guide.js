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
    updateSidebar();
    try {
      localStorage.setItem(options.appearanceKey, JSON.stringify(appearance));
    } catch { /* Preferences still work in memory. */ }
  });
}

document.querySelector('#system').textContent = options.system;
for (const [phase, steps] of Object.entries(guideData)) {
  document.querySelector(`#${phase} .steps`).innerHTML = steps.map(({ id, title, content }) => `
    <div class="step">
      <input type="checkbox" id="${id}" aria-labelledby="${id}-title">
      <details>
        <summary id="${id}-title">${title}</summary>
        ${content}
      </details>
    </div>`).join('');
}

const phases = [...document.querySelectorAll('section')];
const tabs = [...document.querySelectorAll('nav button')];
const boxes = [...document.querySelectorAll('.step input')];
const progress = document.querySelector('#overall');
const dialog = document.querySelector('dialog');
const links = document.querySelector('#links');
const steps = [...document.querySelectorAll('.step')];
const stops = [...steps, document.querySelector('#personal')];  // Everything the sidebar can show.
const wide = matchMedia('screen and (min-width: 761px)');  // Matches the sidebar rules in style.css.
let active = 0;
let current = null;

function temporaryProgress() {
  document.querySelector('#storage').textContent = 'Progress is temporary in this tab';
}

function save() {
  const done = boxes.filter(box => box.checked).map(box => box.id);
  try {
    localStorage.setItem(key, JSON.stringify({ active, done }));
  } catch {
    temporaryProgress();
  }
}

function updateProgress() {
  progress.max = boxes.length;
  progress.value = boxes.filter(box => box.checked).length;
  document.querySelector('#count').textContent = `${progress.value} of ${progress.max} steps`;
  phases.forEach((phase, index) => {
    const total = phase.querySelectorAll('input').length;
    if (!total) return;
    const checked = phase.querySelectorAll('input:checked').length;
    tabs[index].querySelector('.tally').textContent = `${checked} / ${total}`;
  });
  for (const step of steps) {
    const done = step.querySelector('input').checked;
    entries.get(step).classList.toggle('done', done);
    entries.get(step).querySelector('.state').textContent = done ? ' (done)' : '';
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
const titleOf = stop => stop.querySelector('summary, h2').textContent;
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
    button.append(titleOf(step), state);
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
    current = own.find(step => !step.querySelector('input').checked) ?? own[0] ?? phase;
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
    const next = phase.querySelector('input:not(:checked) + details');
    phase.querySelectorAll('details').forEach(item => item.open = item === next);
  }
}

try {
  const state = JSON.parse(localStorage.getItem(key));
  if (Number.isInteger(state?.active) && phases[state.active]) active = state.active;
  if (Array.isArray(state?.done)) {
    boxes.forEach(box => box.checked = state.done.includes(box.id));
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
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    links.append(source.cloneNode(true));
  }
});

document.querySelector('#continue').addEventListener('click', () => goToPhase(1));
document.querySelector('#back').addEventListener('click', () => goToPhase(0));
document.querySelector('#sources').addEventListener('click', () => dialog.showModal());
document.querySelector('#clear').addEventListener('click', () => {
  if (!confirm('Clear all checklist progress in this browser? This only resets the guide.')) return;
  boxes.forEach(box => box.checked = false);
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
