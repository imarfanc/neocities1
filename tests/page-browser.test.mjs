import test from 'node:test';
import assert from 'node:assert/strict';
import { browserState, pageHref, pageModel, selectedPage, updateUrl } from '../_shared/tree.js';

const paths = [
  'a/index.html', 'b/index.html', 'a/test10.html', 'a/test2.html',
  'a/dir10/index.html', 'a/dir2/nested/test.html', 'a/dir2/index.html',
];

test('tree visits nested folders before files and counts all descendants', () => {
  const { pages, tree } = pageModel(paths, { root: 'a', view: 'tree', query: '' });
  assert.deepEqual(pages, [
    'a/dir2/nested/test.html', 'a/dir2/index.html', 'a/dir10/index.html',
    'a/index.html', 'a/test2.html', 'a/test10.html',
  ]);
  assert.equal(tree.folders[0].count, 6);
  assert.equal(tree.folders[0].folders[0].count, 2);
});

test('list groups by folder and naturally sorts files within it', () => {
  const { pages } = pageModel(paths, { root: 'a', view: 'list', query: '' });
  assert.deepEqual(pages, [
    'a/index.html', 'a/test2.html', 'a/test10.html',
    'a/dir2/index.html', 'a/dir2/nested/test.html', 'a/dir10/index.html',
  ]);
});

test('root, mode and query survive navigation to both viewers and back', () => {
  const url = new URL('http://localhost/');
  updateUrl(url, { root: 'b', view: 'tree', query: ' INDEX ' }, true);
  for (const path of ['src/sidebar.html', 'src/viewer.html', '/']) {
    const state = browserState(paths, new URL(path + url.search, url), path === '/');
    assert.equal(state.view, 'tree');
    assert.deepEqual(pageModel(paths, state).pages, ['b/index.html']);
  }
});

test('All and legacy unscoped links can search across roots', () => {
  for (const search of ['?root=&view=list&q=index', '?q=index']) {
    const state = browserState(paths, new URL('http://localhost/' + search));
    assert.equal(pageModel(paths, state).pages.length, 4);
    assert.deepEqual(pageModel(paths, { ...state, query: 'missing' }).pages, []);
  }
});

test('page URLs encode filenames without escaping directory separators', () => {
  assert.equal(pageHref('a b/#1?%.html'), './a%20b/%231%3F%25.html');
});

test('Apps only scopes results and searches manifest titles across viewer links', () => {
  const entries = new Map([['a/index.html', { title: 'To Do One' }]]);
  const url = new URL('http://localhost/');
  updateUrl(url, { root: '', view: 'tree', query: 'to do', apps: true });
  const state = browserState(paths, url);
  assert.equal(state.apps, true);
  assert.deepEqual(pageModel(paths, state, entries).pages, ['a/index.html']);
  assert.deepEqual(pageModel(paths, { ...state, query: '' }, entries).pages, ['a/index.html']);
});

test('account roots and old bookmarks keep canonical URLs and manifest keys', () => {
  const app = 'ACCOUNTS/arfanc/APPS/example/index.html';
  const moved = [app, 'ACCOUNTS/highfill/index.html', 'src/neocities-dashboard.html'];
  const state = browserState(moved, new URL('http://localhost/?root=arfanc&view=tree&apps=1'));
  assert.deepEqual(state.roots, ['arfanc', 'highfill', 'src']);
  const model = pageModel(moved, state, new Map([[app, { title: 'Sample' }]]));
  assert.deepEqual(model.pages, [app]);
  assert.equal(model.tree.folders[0].name, 'arfanc');
  assert.equal(selectedPage(moved, 'arfanc/APPS/example/index.html'), app);
  assert.equal(selectedPage(moved, app), app);
  assert.deepEqual(pageModel(moved, { ...state, view: 'list', root: 'highfill', apps: false }).pages,
    ['ACCOUNTS/highfill/index.html']);
});
