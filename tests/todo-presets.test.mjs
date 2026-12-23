import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import yaml from '../ACCOUNTS/arfanc/_shared/vendor/js-yaml/js-yaml.min.js';
import { parsePresets, uniqueName } from '../ACCOUNTS/arfanc/APPS/26.12.22/style-test1/todo1/src/js/presets.js';

test('bundled YAML contains usable lists', () => {
  const file = new URL('../ACCOUNTS/arfanc/APPS/26.12.22/style-test1/todo1/data/seed/lists.yaml', import.meta.url);
  const presets = parsePresets(readFileSync(file, 'utf8'), yaml);
  assert.ok(presets.every(preset => preset.name && preset.tasks.length));
});

test('invalid YAML or empty task descriptions are rejected', () => {
  for (const data of ['[', '{}', '[]', '- name: Test\n  tasks: [" "]']) {
    assert.throws(() => parsePresets(data, yaml));
  }
});

test('repeated presets use the first available name', () => {
  assert.equal(uniqueName('Today', [{ name: 'today' }, { name: 'Today (2)' }]), 'Today (3)');
});
