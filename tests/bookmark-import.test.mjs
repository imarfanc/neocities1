import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collectionFor, parseLinks, visiblePages } from '../ACCOUNTS/arfanc/ARCHIVE/25.7/collections.js';

test('both bundled collections render every link and use their original storage keys', () => {
  for (const [query, prefix] of [['collection=main', 'link-viewer-local-'], ['', 'archived-link-viewer-']]) {
    const collection = collectionFor(new URLSearchParams(query));
    assert.equal(collection.prefix, prefix);
    const file = new URL(`../ACCOUNTS/arfanc/ARCHIVE/_shared/data/${collection.folder}/links.json`, import.meta.url);
    const pages = parseLinks(readFileSync(file, 'utf8'));
    const links = data => data.flatMap(p => p.sections.flatMap(s => s.links));
    assert.equal(links(visiblePages(pages, 'all')).length, links(pages).length);
  }
});

test('duplicate names keep their original indices after filtering and sorting', () => {
  const sections = [2, 0, 1].map(sortOrder => ({ name: 'Same', sortOrder,
    links: sortOrder ? [{ name: 'Link', link: 'https://example.org/' }] : [] }));
  const pages = parseLinks(JSON.stringify([{ sections: [] }, { sections }]));
  for (const view of ['all', 1]) {
    const [page] = visiblePages(pages, view);
    assert.equal(page.pageIndex, 1);
    assert.deepEqual(page.sections.map(s => s.index), [2, 0]);
  }
  assert.equal(pages[1].sections[0].sortOrder, 2);
});

test('imports permit empty libraries but reject invalid links and page shapes', () => {
  assert.deepEqual(parseLinks('[]'), []);
  assert.throws(() => parseLinks('{}'));
  assert.throws(() => parseLinks('[{"sections":[{"name":"x","links":[{"name":"bad","link":"file:///"}]}]}]'));
});
