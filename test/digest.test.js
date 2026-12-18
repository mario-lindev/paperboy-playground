import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { buildDigest, dayKey, dedupeItems, groupByDay, pickTopStories } from '../src/digest.js';

const story = (title, day, extra = {}) => ({
  id: title.toLowerCase(),
  title,
  url: `https://example.org/${title.toLowerCase()}`,
  topic: 'general',
  publishedAt: `2026-03-0${day}T10:00:00.000Z`,
  score: 0,
  ...extra,
});

describe('dayKey', () => {
  test('is the calendar day of an ISO timestamp', () => {
    assert.equal(dayKey('2026-03-01T23:59:59.000Z'), '2026-03-01');
  });
});

describe('dedupeItems', () => {
  test('keeps the first of two stories with the same address', () => {
    const first = story('Alpha', 1);
    const again = { ...story('Alpha again', 2), url: 'https://EXAMPLE.org/alpha/' };
    assert.deepEqual(dedupeItems([first, again, story('Beta', 2)]).map((item) => item.title), ['Alpha', 'Beta']);
  });
});

describe('groupByDay', () => {
  test('buckets stories per day, oldest day first, keeping their order within a day', () => {
    const groups = groupByDay([story('C', 3), story('A', 1), story('B', 3)]);
    assert.deepEqual(groups.map((group) => group.day), ['2026-03-01', '2026-03-03']);
    assert.deepEqual(groups[1].items.map((item) => item.title), ['C', 'B']);
  });
});

describe('pickTopStories', () => {
  test('prefers the higher score, then the newer story, then the title', () => {
    const picked = pickTopStories([story('Old', 1, { score: 5 }), story('New', 2, { score: 5 }), story('Best', 1, { score: 9 }), story('Also new', 2, { score: 5 })]);
    assert.deepEqual(picked.map((item) => item.title), ['Best', 'Also new', 'New']);
  });

  test('honours the limit', () => {
    const picked = pickTopStories([story('A', 1), story('B', 2), story('C', 3)], { limit: 2 });
    assert.equal(picked.length, 2);
  });

  test('can cap how many stories one topic gets', () => {
    const items = [story('A', 1, { score: 3, topic: 'js' }), story('B', 1, { score: 2, topic: 'js' }), story('C', 1, { score: 1, topic: 'css' })];
    assert.deepEqual(pickTopStories(items, { limit: 2, perTopic: 1 }).map((item) => item.title), ['A', 'C']);
  });

  test('does not reorder the list it was given', () => {
    const items = [story('A', 1, { score: 1 }), story('B', 1, { score: 2 })];
    pickTopStories(items);
    assert.deepEqual(items.map((item) => item.title), ['A', 'B']);
  });
});

describe('buildDigest', () => {
  test('counts unique stories and days in the default title', () => {
    const digest = buildDigest([story('A', 1), story('B', 2), story('A', 1)]);
    assert.equal(digest.title, 'Digest: 2 stories over 2 day(s)');
    assert.equal(digest.total, 2);
    assert.equal(digest.days.length, 2);
    assert.equal(digest.top.length, 2);
  });

  test('uses a given title', () => {
    assert.equal(buildDigest([story('A', 1)], { title: 'Weekly' }).title, 'Weekly');
  });

  test('copes with no stories at all', () => {
    assert.deepEqual(buildDigest([]), { title: 'Digest: 0 stories over 0 day(s)', days: [], top: [], total: 0 });
  });
});
