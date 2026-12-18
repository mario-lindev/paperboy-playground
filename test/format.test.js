import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { renderMarkdown, renderText, truncate } from '../src/format.js';

const item = (title, topic = 'general') => ({ title, topic, url: `https://example.org/${title.toLowerCase().replaceAll(' ', '-')}` });
const DIGEST = {
  title: 'Weekly digest',
  top: [item('Big news', 'js')],
  days: [
    { day: '2026-03-01', items: [item('Big news', 'js'), item('Small news')] },
    { day: '2026-03-02', items: [item('Late news')] },
  ],
  total: 3,
};
const ESCAPE = String.fromCodePoint(27);

describe('truncate', () => {
  test('leaves short text alone', () => {
    assert.equal(truncate('short', 10), 'short');
    assert.equal(truncate('exactly10!', 10), 'exactly10!');
  });

  test('shortens long text to the limit and marks the cut', () => {
    const cut = truncate('a rather long headline', 12);
    assert.equal(cut, 'a rather...');
    assert.ok(cut.length <= 12);
  });
});

describe('renderText', () => {
  test('lists the top stories, then every day with its stories and links', () => {
    assert.deepEqual(renderText(DIGEST).split('\n'), [
      'Weekly digest',
      '-'.repeat(40),
      '',
      'Top stories',
      '1. Big news [js]',
      '',
      '2026-03-01',
      '  - Big news',
      '    https://example.org/big-news',
      '  - Small news',
      '    https://example.org/small-news',
      '',
      '2026-03-02',
      '  - Late news',
      '    https://example.org/late-news',
      '',
    ]);
  });

  test('leaves the top stories section out when there are none', () => {
    assert.ok(!renderText({ ...DIGEST, top: [] }).includes('Top stories'));
  });

  test('is plain by default and styled only on request', () => {
    assert.ok(!renderText(DIGEST).includes(ESCAPE));
    assert.ok(renderText(DIGEST, { color: true }).includes(ESCAPE));
  });

  test('shortens headlines to the given width', () => {
    const text = renderText({ ...DIGEST, top: [], days: [{ day: '2026-03-01', items: [item('An extremely long headline indeed')] }] }, { width: 16 });
    assert.ok(text.includes('  - An extremely...'));
  });
});

describe('renderMarkdown', () => {
  test('writes headings, numbered top stories, linked stories and the count', () => {
    assert.equal(
      renderMarkdown(DIGEST),
      [
        '# Weekly digest',
        '',
        '## Top stories',
        '',
        '1. [Big news](https://example.org/big-news)',
        '',
        '## 2026-03-01',
        '',
        '- [Big news](https://example.org/big-news) (js)',
        '- [Small news](https://example.org/small-news) (general)',
        '',
        '## 2026-03-02',
        '',
        '- [Late news](https://example.org/late-news) (general)',
        '',
        '_3 stories in this issue._',
        '',
      ].join('\n'),
    );
  });
});
