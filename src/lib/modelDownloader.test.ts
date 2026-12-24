import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { MODEL_REGISTRY, getModel, type ModelInfo } from './modelRegistry';
import {
  downloadModel,
  getModelBlob,
  isModelInstalled,
  isModelCached,
  ModelChecksumError,
  type DownloadProgress,
} from './modelDownloader';

// Small stand-ins for the browser storage the downloader uses
const cached = new Map<string, Blob>();
const stored = new Map<string, string>();

Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  },
  caches: {
    open: async () => ({
      match: async (key: string) => {
        const blob = cached.get(key);
        return blob ? new Response(blob) : undefined;
      },
      put: async (key: string, response: Response) => {
        cached.set(key, await response.blob());
      },
      delete: async (key: string) => cached.delete(key),
    }),
  },
});

// A tiny "model" whose checksum is known: SHA-256 of the text "abc"
const fake: ModelInfo = {
  ...getModel('smollm2-135m')!,
  id: 'test-model',
  size: 3,
  url: 'https://example.invalid/model-pinned.gguf',
  legacyUrls: ['https://example.invalid/model-old.gguf'],
  sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
};
MODEL_REGISTRY[fake.id] = fake;

function serve(text: string) {
  globalThis.fetch = async () => new Response(text);
}

beforeEach(() => {
  cached.clear();
  stored.clear();
});

test('the text model is pinned to one revision and has a checksum', () => {
  const model = getModel('smollm2-135m')!;
  assert.match(model.url, /\/resolve\/[0-9a-f]{40}\//);
  assert.match(model.sha256 ?? '', /^[0-9a-f]{64}$/);
});

test('a download that matches the checksum is stored and can be loaded', async () => {
  serve('abc');
  assert.equal(await downloadModel(fake.id), true);
  assert.equal(isModelInstalled(fake.id), true);
  assert.equal(await (await getModelBlob(fake.id))!.text(), 'abc');
});

test('a download that does not match is not stored', async () => {
  serve('abd');
  const updates: DownloadProgress[] = [];
  assert.equal(await downloadModel(fake.id, (p) => updates.push(p)), false);
  assert.equal(cached.size, 0);
  assert.equal(isModelInstalled(fake.id), false);
  assert.match(updates.at(-1)!.error ?? '', /checksum/);
});

test('a changed cached file is refused before loading, and removed', async () => {
  serve('abc');
  await downloadModel(fake.id);
  cached.set(fake.url, new Blob(['abX']));

  await assert.rejects(getModelBlob(fake.id), ModelChecksumError);
  assert.equal(await isModelCached(fake.id), false);
  assert.equal(isModelInstalled(fake.id), false);
});

test('a copy cached by an older version is verified, not downloaded again', async () => {
  cached.set(fake.legacyUrls![0], new Blob(['abc']));
  assert.equal(await (await getModelBlob(fake.id))!.text(), 'abc');
});

test('a model without a checksum is not downloaded', async () => {
  let fetched = false;
  globalThis.fetch = async () => {
    fetched = true;
    return new Response('abc');
  };
  assert.equal(await downloadModel('whisper-tiny'), false);
  assert.equal(fetched, false);
});
