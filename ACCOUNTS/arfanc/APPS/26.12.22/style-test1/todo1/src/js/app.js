import { createStore, key, blankList, newId, parseLists } from './storage.js';
import { parsePresets, uniqueName } from './presets.js';

const $ = selector => document.querySelector(selector);
const nav = $('#list-nav'), tasks = $('#tasks'), input = $('#task-input');
const filters = document.querySelectorAll('[data-filter]');
const notice = $('#notice'), dialog = $('dialog');
if (typeof window.todoConfig?.introText === 'string') $('.intro').textContent = window.todoConfig.introText;

let storage, locks, activeId;
try { storage = localStorage; locks = navigator.locks; } catch { /* Temporary session. */ }
const store = createStore(storage, locks);
try { activeId = sessionStorage.getItem(key + ':selected'); } catch { /* Keep selection in memory. */ }
activeId ||= store.initialId;
let filter = 'all', undoTimer;
const current = () => store.lists.find(list => list.id === activeId) ?? store.lists[0];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function select(id) {
  activeId = id;
  try { sessionStorage.setItem(key + ':selected', id); } catch { /* Optional preference. */ }
  filter = 'all';
  $('#rename-form').hidden = true;
  tasks.replaceChildren();
}

async function update(change, after) {
  const ok = await store.update(change);
  notice.textContent = ok ? '' : 'This item changed elsewhere. Review the latest version and try again.';
  if (ok) after?.();
  render();
  return ok;
}

function updateList(change, after) {
  const id = activeId;
  return update(lists => {
    const list = lists.find(item => item.id === id);
    return list ? change(list) : false;
  }, after);
}

function editTask(row, task) {
  const form = document.createElement('form');
  form.className = 'edit-task';
  const field = document.createElement('input');
  field.type = 'text'; field.required = true; field.maxLength = 300;
  field.setAttribute('aria-label', 'Task text'); field.value = task.text;
  const save = document.createElement('button'), cancel = document.createElement('button');
  save.className = 'add'; save.textContent = 'Save';
  cancel.type = 'button'; cancel.className = 'text-button'; cancel.textContent = 'Cancel';
  function finish() {
    form.remove(); row.classList.remove('editing'); row.querySelector('.edit').focus();
  }
  cancel.onclick = finish;
  form.onkeydown = event => { if (event.key === 'Escape') finish(); };
  form.onsubmit = event => {
    event.preventDefault();
    const text = field.value.trim();
    if (!text) return;
    updateList(list => {
      const item = list.tasks.find(t => t.id === task.id);
      if (!item || item.text !== task.text) return false;
      item.text = text;
    }, finish);
  };
  row.classList.add('editing'); form.append(field, save, cancel); row.append(form); field.select();
}

function taskRow() {
  const row = document.createElement('li');
  row.innerHTML = `<label><input type="checkbox"><span></span></label>
    <button type="button" class="text-button edit">Edit</button>
    <button type="button" class="text-button delete">Remove</button>`;
  return row;
}

function render() {
  const list = current();
  if (activeId !== list.id) select(list.id);
  $('#storage-status').textContent = store.temporary
    ? 'Temporary session: changes are not saved. Export JSON before leaving. Existing browser data is untouched.'
    : 'Your lists are saved in this browser.';
  $('#list-heading').textContent = list.name;
  const left = list.tasks.filter(t => !t.done).length;
  $('#summary').textContent = `${left} ${left === 1 ? 'thing' : 'things'} left in ${list.name}`;
  $('#clear').hidden = left === list.tasks.length;
  for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === filter);

  // Reuse controls so checking a task doesn't discard keyboard focus or another inline edit.
  const choices = new Map([...nav.children].map(button => [button.dataset.id, button]));
  for (const item of store.lists) {
    const button = choices.get(item.id) ?? document.createElement('button');
    button.dataset.id = item.id; button.className = 'nav-choice'; button.textContent = item.name;
    if (item.id === activeId) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
    button.onclick = () => { select(item.id); render(); };
    if (!button.isConnected) nav.append(button);
    choices.delete(item.id);
  }
  choices.forEach(button => button.remove());
  const visible = list.tasks.filter(t => filter === 'all' || t.done === (filter === 'done'));
  $('#empty').hidden = visible.length > 0;
  $('#empty').textContent = list.tasks.length ? 'No tasks in this view.' : 'Nothing here yet. Add your first task above.';
  const rows = new Map([...tasks.children].map(row => [row.dataset.id, row]));
  const focused = document.activeElement.closest('li');
  const focusIndex = [...tasks.children].indexOf(focused);
  const ids = new Set(visible.map(t => t.id));
  rows.forEach((row, id) => { if (!ids.has(id)) row.remove(); });
  visible.forEach((task, i) => {
    const row = rows.get(task.id) ?? taskRow();
    row.dataset.id = task.id;
    row.classList.toggle('done', task.done);
    const check = row.querySelector('input'), edit = row.querySelector('.edit'), remove = row.querySelector('.delete');
    check.checked = task.done;
    row.querySelector('span').textContent = task.text;
    edit.setAttribute('aria-label', `Edit ${task.text}`);
    remove.setAttribute('aria-label', `Remove ${task.text}`);
    check.onchange = () => {
      const done = check.checked;
      updateList(list => {
        const item = list.tasks.find(t => t.id === task.id);
        if (!item) return false;
        item.done = done;
      });
    };
    edit.onclick = () => editTask(row, task);
    remove.onclick = () => removeTasks([task]);
    if (tasks.children[i] !== row) tasks.insertBefore(row, tasks.children[i] ?? null);
  });
  if (focusIndex >= 0 && !focused.isConnected) {
    (tasks.children[Math.min(focusIndex, visible.length - 1)]?.querySelector('input') ?? $('[aria-pressed="true"]')).focus();
  }
}

function hideUndo() {
  clearTimeout(undoTimer);
  $('#undo-bar').hidden = true;
}
function removeTasks(items) {
  const listId = activeId, removed = [];
  updateList(list => {
    for (const task of items) {
      const index = list.tasks.findIndex(item => item.id === task.id);
      if (!same(list.tasks[index], task)) return false;
      removed.push({ index, task });
    }
    for (const { index } of [...removed].reverse()) list.tasks.splice(index, 1);
  }, () => {
    hideUndo();
    $('#removed').textContent = `${items.length} ${items.length === 1 ? 'task' : 'tasks'} removed.`;
    $('#undo-bar').hidden = false;
    $('#undo').onclick = () => {
      hideUndo();
      update(lists => {
        const list = lists.find(l => l.id === listId);
        if (!list || items.some(task => list.tasks.some(t => t.id === task.id))) return false;
        for (const { index, task } of removed) list.tasks.splice(index, 0, task);
      });
    };
    undoTimer = setTimeout(hideUndo, 10000);
  });
}
$('#clear').onclick = () => removeTasks(current().tasks.filter(task => task.done));
for (const button of filters) button.onclick = () => { filter = button.dataset.filter; render(); };

function panel(name, open) {
  const form = $(`#${name}-form`), toggle = $(`#${name}-toggle`);
  form.hidden = !open;
  toggle.setAttribute('aria-expanded', open);
  if (open) form.querySelector('input, select')?.focus();
}
for (const name of ['list', 'preset', 'task']) {
  const toggle = $(`#${name}-toggle`), form = $(`#${name}-form`);
  toggle.onclick = () => {
    if (name !== 'task') panel(name === 'list' ? 'preset' : 'list', false);
    panel(name, form.hidden);
  };
  form.onkeydown = event => {
    if (event.key === 'Escape') { panel(name, false); toggle.focus(); }
  };
}
$('#task-form').onsubmit = event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  updateList(list => { list.tasks.push({ id: newId(), text, done: false }); }, () => {
    if (filter === 'done') filter = 'all';
    input.value = ''; input.focus();
  });
};
function createList(name, texts, source) {
  const id = newId();
  update(lists => {
    lists.push({ id, name: uniqueName(name, lists), tasks: texts.map(text => ({ id: newId(), text, done: false })) });
  }, () => {
    select(id); panel(source, false); $(`#${source}-toggle`).focus();
    $('#list-input').value = '';
  });
}
$('#list-form').onsubmit = event => {
  event.preventDefault();
  const name = $('#list-input').value.trim();
  if (name) createList(name, [], 'list');
};
const rename = $('#rename-form'), nameInput = $('#rename-input');
function closeRename() { rename.hidden = true; $('#rename-list').focus(); }
$('#cancel-rename').onclick = closeRename;
rename.onkeydown = event => { if (event.key === 'Escape') closeRename(); };
$('#rename-list').onclick = () => {
  const original = current().name;
  nameInput.value = original; rename.hidden = false; nameInput.select();
  rename.onsubmit = event => {
    event.preventDefault();
    const name = nameInput.value.trim();
    if (name) updateList(list => {
      if (list.name !== original) return false;
      list.name = name;
    }, closeRename);
  };
};
function confirmChange(question, action, apply) {
  $('#question').textContent = question;
  $('#confirm').textContent = action;
  dialog.returnValue = '';
  dialog.onclose = () => { if (dialog.returnValue === 'ok') apply(); };
  dialog.showModal();
}
$('#delete-list').onclick = () => {
  const target = current();
  confirmChange(`Delete “${target.name}” and its ${target.tasks.length} tasks?`, 'Delete list', () => {
    update(lists => {
      const i = lists.findIndex(l => l.id === target.id);
      if (!same(lists[i], target)) return false;
      lists.splice(i, 1);
      if (!lists.length) lists.push(blankList());
    }, hideUndo);
  });
};

function replaceLists(data, question) {
  const original = store.lists;
  confirmChange(question, 'Replace lists', () => update(lists => {
    if (!same(lists, original)) return false;
    lists.splice(0, lists.length, ...data.lists);
  }, () => { hideUndo(); select(data.activeId ?? data.lists[0].id); }));
}
$('#reset').onclick = () => replaceLists({ lists: [blankList()] }, 'Reset all lists to one empty list? Export a backup first if needed.');
$('#export').onclick = () => {
  const link = document.createElement('a');
  const json = JSON.stringify({ lists: store.lists, activeId }, null, 2);
  link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  link.download = 'todo-lists.json'; link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
$('#import').onclick = () => $('#file').click();
$('#file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try { replaceLists(parseLists(await file.text()), `Replace all lists with ${file.name}?`); }
  catch { notice.textContent = 'Could not read that backup. Your lists are unchanged.'; }
};

async function loadPresets() {
  const select = $('#preset'), add = $('#add-preset');
  try {
    const response = await fetch('./data/seed/lists.yaml');
    if (!response.ok) throw Error('No presets');
    const presets = parsePresets(await response.text(), window.jsyaml);
    select.replaceChildren(new Option('Choose a list…', ''));
    presets.forEach((preset, i) => select.add(new Option(preset.name, i)));
    select.disabled = false;
    select.onchange = () => { add.disabled = !select.value; };
    add.onclick = () => {
      const preset = presets[select.value];
      if (preset) createList(preset.name, preset.tasks, 'preset');
    };
  } catch {
    select.replaceChildren(new Option('Presets unavailable', ''));
    $('#preset-status').textContent = 'Could not load presets. You can still create your own lists.';
  }
}
window.addEventListener('storage', event => {
  if (event.key === key || event.key === null) { store.refresh(); render(); }
});
render();
loadPresets();
