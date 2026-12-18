import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { loadStore, recordSent, saveStore, updateStore } from '../src/store.js';

let dir;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'paperboy-'));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('loadStore', () => {
  test('starts from an empty store when there is no file yet', () => {
    assert.deepEqual(loadStore(join(dir, 'store.json')), { version: 1, subscribers: [], sent: [] });
  });

  test('fills in whatever an older file lacks', () => {
    const file = join(dir, 'store.json');
    writeFileSync(file, JSON.stringify({ version: 1, subscribers: [{ email: 'ada@example.org' }] }));
    assert.deepEqual(loadStore(file), { version: 1, subscribers: [{ email: 'ada@example.org' }], sent: [] });
  });
});

describe('saveStore', () => {
  test('writes what loadStore reads back, creating folders on the way', () => {
    const file = join(dir, 'nested', 'deeper', 'store.json');
    const data = { version: 1, subscribers: [{ email: 'ada@example.org' }], sent: [{ issue: 1 }] };
    saveStore(file, data);
    assert.deepEqual(loadStore(file), data);
    assert.ok(readFileSync(file, 'utf8').endsWith('}\n'));
  });

  test('leaves no temporary file behind', () => {
    const file = join(dir, 'store.json');
    saveStore(file, { version: 1, subscribers: [], sent: [] });
    assert.deepEqual(readdirSync(dir), ['store.json']);
  });
});

describe('updateStore', () => {
  test('saves and returns what the change produced', () => {
    const file = join(dir, 'store.json');
    const next = updateStore(file, (data) => ({ ...data, subscribers: [{ email: 'ada@example.org' }] }));
    assert.equal(next.subscribers.length, 1);
    assert.deepEqual(loadStore(file), next);
  });

  test('hands the change a copy it may freely modify', () => {
    const file = join(dir, 'store.json');
    saveStore(file, { version: 1, subscribers: [], sent: [] });
    updateStore(file, (data) => {
      data.sent.push({ issue: 1 });
      return data;
    });
    assert.deepEqual(loadStore(file).sent, [{ issue: 1 }]);
    assert.ok(existsSync(file));
  });
});

describe('recordSent', () => {
  test('appends to the history', () => {
    const file = join(dir, 'store.json');
    recordSent(file, { issue: 1 });
    assert.deepEqual(recordSent(file, { issue: 2 }).sent, [{ issue: 1 }, { issue: 2 }]);
  });

  test('keeps only the fifty most recent entries', () => {
    const file = join(dir, 'store.json');
    for (let issue = 1; issue <= 53; issue += 1) {
      recordSent(file, { issue });
    }
    const { sent } = loadStore(file);
    assert.equal(sent.length, 50);
    assert.deepEqual(sent[0], { issue: 4 });
    assert.deepEqual(sent.at(-1), { issue: 53 });
  });
});
