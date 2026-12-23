// With ./serve.py running: node --test tests/preview.mjs (same PORT as the server).
import test from 'node:test';
import assert from 'node:assert/strict';

const base = `http://127.0.0.1:${process.env.PORT || 8055}`;
const preview = 'neocities1 preview';

async function get(path) {
  const response = await fetch(base + path);
  assert.equal(response.status, 200, path);
  assert.equal(response.headers.get('X-Preview'), preview);
  return response;
}

test('plain and extended catalogs agree and exclude preview tools', async () => {
  const paths = await (await get('/_pages.json')).json();
  const data = await (await get('/_pages.json?check=1&metadata=1')).json();
  assert.deepEqual(data.paths, paths);
  assert.equal(data.launchers.preview, preview);
  assert.equal(typeof data.launchers.grokIcon, 'boolean');
  assert.ok(data.launchers.agent && data.launchers.ide);
  assert.ok(Array.isArray(data.manifests) && data.icons);
  assert.ok(paths.length > 0);
  assert.ok(paths.every(path => path.startsWith('ACCOUNTS/') || path === 'src/neocities-dashboard.html'));
  assert.ok(!paths.some(path => path.split('/').some(part => part.startsWith('.') || part === 'node_modules')));
  for (const manifest of data.manifests) await get('/' + manifest);
  await get('/_shared/vendor/js-yaml/js-yaml.min.js');
  await get('/_shared/fonts.css');
});

test('moved bookmarks redirect with query strings intact', async () => {
  const paths = await (await get('/_pages.json')).json();
  const page = paths.find(path => path.startsWith('ACCOUNTS/') && path.endsWith('/index.html'));
  assert.ok(page);
  const url = page.split('/').map(encodeURIComponent).join('/') + '?page=2';
  const old = url.slice('ACCOUNTS/'.length);
  for (const path of [old]) {
    const response = await fetch(base + '/' + path, { redirect: 'manual' });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('Location'), '/' + url);
  }
  await get('/' + url);
});

test('hidden files stay private and launch requests require preview headers', async () => {
  for (const path of ['/.vscode/AGENTS.md', '/serve.py']) {
    assert.equal((await fetch(base + path)).status, 404);
  }
  for (const path of ['/_open-agent', '/_open-ide']) {
    const response = await fetch(base + path, { method: 'POST', headers: { Origin: base } });
    assert.equal(response.status, 403);
  }
});
