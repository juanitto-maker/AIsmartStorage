import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadFileTree, SCAN_ERROR_MESSAGE } from './fileSource';
import type { FileNode } from '../types';

const file = (name: string): FileNode => ({
  id: name,
  name,
  path: `/${name}`,
  type: 'file',
  size: 1,
  modifiedAt: new Date(0),
  createdAt: new Date(0),
});

const samples = () => [file('sample.txt')];

test('a build that cannot read a device shows samples, marked as samples', async () => {
  const load = await loadFileTree(
    false,
    async () => {
      throw new Error('must not be called');
    },
    samples
  );

  assert.equal(load.source, 'demo');
  assert.deepEqual(load.files.map((f) => f.name), ['sample.txt']);
  assert.equal(load.error, null);
});

test('a device scan shows the device files', async () => {
  const load = await loadFileTree(true, async () => [file('mine.txt')], samples);

  assert.equal(load.source, 'device');
  assert.deepEqual(load.files.map((f) => f.name), ['mine.txt']);
  assert.equal(load.error, null);
});

test('a failed device scan shows nothing and says so, never samples', async () => {
  const load = await loadFileTree(
    true,
    async () => {
      throw new Error('permission denied');
    },
    samples
  );

  assert.deepEqual(load.files, []);
  assert.equal(load.source, 'device');
  assert.equal(load.error, SCAN_ERROR_MESSAGE);
});
