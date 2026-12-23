import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, parseLists, key } from '../ACCOUNTS/arfanc/APPS/26.12.22/style-test1/todo1/src/js/storage.js';

function memory() {
  const items = new Map();
  return { getItem: k => items.get(k) ?? null, setItem: (k, value) => items.set(k, value) };
}
const task = text => ({ id: text, text, done: false });

test('two stale instances add tasks without overwriting one another', async () => {
  const storage = memory();
  const first = createStore(storage), second = createStore(storage);
  assert.equal(storage.getItem(key), null);
  await first.update(lists => lists[0].tasks.push(task('one')));
  await second.update(lists => lists[0].tasks.push(task('two')));
  first.refresh();
  assert.deepEqual(first.lists[0].tasks, [task('one'), task('two')]);
});

test('commit reads inside the lock and rejects conflicting changes without writing', async () => {
  const storage = memory();
  const locks = { request: async (name, callback) => {
    assert.equal(name, key);
    await createStore(storage).update(lists => lists[0].tasks.push(task('other')));
    return callback();
  } };
  const store = createStore(storage, locks);
  assert.equal(await store.update(lists => {
    if (lists[0].tasks.length) return false;
    lists[0].tasks.push(task('mine'));
  }), false);
  assert.deepEqual(createStore(storage).lists[0].tasks, [task('other')]);
});

test('migration reads legacy tasks and saves only on an edit', async () => {
  const storage = memory();
  storage.setItem('arfanc-todo-26-12-22', '[{"text":"legacy","done":true}]');
  const store = createStore(storage);
  const id = store.lists[0].tasks[0].id;
  assert.equal(storage.getItem(key), null);
  await store.update(lists => lists[0].tasks.push(task('new')));
  const saved = JSON.parse(storage.getItem(key));
  assert.ok(!('activeId' in saved));
  assert.deepEqual(saved.lists[0].tasks, [{ id, text: 'legacy', done: true }, task('new')]);
});

test('invalid storage or quota errors keep temporary edits without overwriting saved data', async () => {
  const storage = memory();
  storage.setItem(key, 'corrupt');
  const temp = createStore(storage);
  await temp.update(lists => lists[0].tasks.push(task('offline')));
  temp.refresh();
  assert.equal(temp.temporary, true);
  assert.equal(storage.getItem(key), 'corrupt');
  assert.deepEqual(temp.lists[0].tasks, [task('offline')]);
  const full = createStore({ getItem: () => null, setItem() { throw Error('quota'); } });
  await full.update(lists => lists[0].tasks.push(task('not saved')));
  assert.equal(full.temporary, true);
  assert.equal(full.lists[0].tasks.length, 1);
});

test('bad backups are rejected instead of silently dropping items', () => {
  const list = { id: 'a', name: 'A', tasks: [task('a')] };
  for (const lists of [[], [list, list], [{ ...list, tasks: [null] }], [{ ...list, tasks: [task('x'), task('x')] }]]) {
    assert.throws(() => parseLists(JSON.stringify({ lists })));
  }
});
