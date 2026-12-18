import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { isHealthy, rate, summarize, topLinks } from '../src/stats.js';

const EVENTS = [
  { type: 'delivered', subscriber: 'ada' },
  { type: 'delivered', subscriber: 'bob' },
  { type: 'delivered', subscriber: 'cyd' },
  { type: 'delivered', subscriber: 'dee' },
  { type: 'open', subscriber: 'ada' },
  { type: 'open', subscriber: 'ada' },
  { type: 'open', subscriber: 'bob' },
  { type: 'click', subscriber: 'ada', url: 'https://example.org/b' },
  { type: 'click', subscriber: 'ada', url: 'https://example.org/a' },
  { type: 'click', subscriber: 'bob', url: 'https://example.org/b' },
  { type: 'click', subscriber: 'bob' },
];

describe('rate', () => {
  test('rounds to four decimals', () => {
    assert.equal(rate(1, 3), 0.3333);
    assert.equal(rate(2, 3), 0.6667);
    assert.equal(rate(1, 4), 0.25);
  });

  test('is zero when there is nothing to divide by', () => {
    assert.equal(rate(5, 0), 0);
  });
});

describe('summarize', () => {
  test('counts each subscriber once per kind of event', () => {
    assert.deepEqual(summarize(EVENTS), { delivered: 4, opens: 2, clicks: 2, openRate: 0.5, clickRate: 0.5, clickToOpenRate: 1 });
  });

  test('is all zeros for no events', () => {
    assert.deepEqual(summarize([]), { delivered: 0, opens: 0, clicks: 0, openRate: 0, clickRate: 0, clickToOpenRate: 0 });
  });
});

describe('topLinks', () => {
  test('ranks links by clicks, then alphabetically, and ignores clicks without a link', () => {
    assert.deepEqual(topLinks(EVENTS), [
      { url: 'https://example.org/b', clicks: 2 },
      { url: 'https://example.org/a', clicks: 1 },
    ]);
  });

  test('breaks ties alphabetically and honours the limit', () => {
    const events = ['c', 'a', 'b'].map((name) => ({ type: 'click', subscriber: 'ada', url: `https://example.org/${name}` }));
    assert.deepEqual(topLinks(events, 2).map((link) => link.url), ['https://example.org/a', 'https://example.org/b']);
  });
});

describe('isHealthy', () => {
  test('needs deliveries and an open rate at or above the minimum', () => {
    assert.equal(isHealthy({ delivered: 10, openRate: 0.2 }), true);
    assert.equal(isHealthy({ delivered: 10, openRate: 0.19 }), false);
    assert.equal(isHealthy({ delivered: 0, openRate: 1 }), false);
  });

  test('takes another minimum', () => {
    assert.equal(isHealthy({ delivered: 10, openRate: 0.3 }, 0.5), false);
    assert.equal(isHealthy({ delivered: 10, openRate: 0.5 }, 0.5), true);
  });
});
