export const key = 'arfanc-todo-lists-v1';
const oldKey = 'arfanc-todo-26-12-22';
export const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const blankList = () => ({ id: newId(), name: 'My list', tasks: [] });

// Stable legacy IDs let two tabs address the same tasks before the first v1 save.
export function parseLists(text) {
  const data = JSON.parse(text);
  if (!Array.isArray(data?.lists) || !data.lists.length) throw Error('Expected at least one list.');
  const ids = new Set();
  const lists = data.lists.map(list => {
    if (typeof list?.id !== 'string' || !list.id || ids.has(list.id) ||
        typeof list.name !== 'string' || !list.name.trim() || !Array.isArray(list.tasks)) {
      throw Error('Invalid list or duplicate list ID.');
    }
    ids.add(list.id);
    const taskIds = new Set();
    const tasks = list.tasks.map((task, index) => {
      const id = task?.id ?? `legacy-${index}`;
      if (typeof task?.text !== 'string' || !task.text.trim() || typeof task.done !== 'boolean' ||
          typeof id !== 'string' || !id || taskIds.has(id)) throw Error('Invalid task or duplicate task ID.');
      taskIds.add(id);
      return { id, text: task.text, done: task.done };
    });
    return { id: list.id, name: list.name, tasks };
  });
  return { lists, activeId: ids.has(data.activeId) ? data.activeId : lists[0].id };
}

export function createStore(storage, locks) {
  let lists, initialId, temporary = false;
  function refresh() {
    if (temporary) return;
    try {
      const saved = storage.getItem(key);
      const data = parseLists(saved ?? JSON.stringify({ lists: [{
        id: 'initial', name: 'My list', tasks: JSON.parse(storage.getItem(oldKey) ?? '[]'),
      }] }));
      lists = data.lists;
      initialId ??= data.activeId;
    } catch {
      temporary = true; // Never overwrite unreadable browser data.
      lists ??= [blankList()];
      initialId ??= lists[0].id;
    }
  }
  refresh();

  // Re-read inside the lock, then apply only the requested operation to the latest data.
  function update(change) {
    function commit() {
      refresh();
      const draft = structuredClone(lists);
      if (change(draft) === false) return false;
      if (!temporary) {
        try { storage.setItem(key, JSON.stringify({ lists: draft })); }
        catch { temporary = true; }
      }
      lists = draft;
      return true;
    }
    return locks && !temporary ? locks.request(key, commit) : commit();
  }
  return { refresh, update, initialId, get lists() { return lists; }, get temporary() { return temporary; } };
}
