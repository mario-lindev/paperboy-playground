import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { dedupeKey, normalizeItem, parseFeed, slugify, validateItem } from '../src/feed.js';

const GOOD = { title: '  Node 24 lands  ', url: 'https://example.org/node-24', publishedAt: '2026-03-01T09:30:00Z' };

describe('slugify', () => {
  test('keeps letters and digits and joins them with dashes', () => {
    assert.equal(slugify('Hello, World! 2026'), 'hello-world-2026');
  });

  test('drops leading and trailing separators', () => {
    assert.equal(slugify('  --What now?  '), 'what-now');
  });
});

describe('validateItem', () => {
  test('accepts a complete entry', () => {
    assert.deepEqual(validateItem(GOOD), []);
  });

  test('rejects anything that is not an object', () => {
    assert.deepEqual(validateItem(null), ['item must be an object']);
    assert.deepEqual(validateItem('story'), ['item must be an object']);
  });

  test('names every required field that is missing or blank', () => {
    assert.deepEqual(validateItem({ title: ' ', url: 'https://example.org' }), ['title is required', 'publishedAt is required']);
  });

  test('rejects addresses that are not http or https', () => {
    assert.deepEqual(validateItem({ ...GOOD, url: 'ftp://example.org/file' }), ['url must be an http(s) address']);
    assert.deepEqual(validateItem({ ...GOOD, url: 'not a url' }), ['url must be an http(s) address']);
  });

  test('rejects a date nobody can parse', () => {
    assert.deepEqual(validateItem({ ...GOOD, publishedAt: 'yesterday-ish' }), ['publishedAt is not a valid date']);
  });
});

describe('normalizeItem', () => {
  test('trims the title, fills the defaults and writes the date as ISO', () => {
    assert.deepEqual(normalizeItem(GOOD), {
      id: 'node-24-lands',
      title: 'Node 24 lands',
      url: 'https://example.org/node-24',
      topic: 'general',
      publishedAt: '2026-03-01T09:30:00.000Z',
      score: 0,
    });
  });

  test('keeps a given id and score and lower-cases the topic', () => {
    const item = normalizeItem({ ...GOOD, id: 'n24', score: 7, topic: 'Runtime' });
    assert.equal(item.id, 'n24');
    assert.equal(item.score, 7);
    assert.equal(item.topic, 'runtime');
  });

  test('cuts very long titles at 120 characters', () => {
    const item = normalizeItem({ ...GOOD, title: 'x'.repeat(300) });
    assert.equal(item.title.length, 120);
  });

  test('refuses an invalid entry and says why', () => {
    assert.throws(() => normalizeItem({ title: 'No link' }), /invalid feed item: url is required; publishedAt is required/);
  });
});

describe('parseFeed', () => {
  test('reads a plain array', () => {
    const { items, rejected } = parseFeed(JSON.stringify([GOOD]));
    assert.equal(items.length, 1);
    assert.deepEqual(rejected, []);
  });

  test('reads an object with an items array and reports the entries it had to skip', () => {
    const { items, rejected } = parseFeed(JSON.stringify({ items: [GOOD, { title: 'broken' }, GOOD] }));
    assert.equal(items.length, 2);
    assert.deepEqual(rejected, [{ index: 1, errors: ['url is required', 'publishedAt is required'] }]);
  });

  test('refuses any other shape', () => {
    assert.throws(() => parseFeed('{"stories": []}'), TypeError);
    assert.throws(() => parseFeed('42'), TypeError);
  });
});

describe('dedupeKey', () => {
  test('ignores case and one trailing slash', () => {
    assert.equal(dedupeKey({ url: 'https://Example.org/Story/' }), 'https://example.org/story');
    assert.equal(dedupeKey({ url: 'https://example.org/story' }), 'https://example.org/story');
  });

  test('is empty when there is no address', () => {
    assert.equal(dedupeKey({}), '');
    assert.equal(dedupeKey(undefined), '');
  });
});
