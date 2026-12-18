import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { canSendNow, describeWait, isDue, isQuietHour, nextSendTime, parseInterval } from '../src/schedule.js';

const at = (text) => new Date(text);
const NIGHT = { start: 22, end: 6 };

describe('parseInterval', () => {
  test('reads short forms and plain milliseconds', () => {
    assert.equal(parseInterval('12h'), 43_200_000);
    assert.equal(parseInterval(' 90m '), 5_400_000);
    assert.equal(parseInterval('1d'), 86_400_000);
    assert.equal(parseInterval(1500), 1500);
  });

  test('refuses anything that is not a positive length of time', () => {
    for (const bad of ['', 'soon', 0, -5, Number.NaN, null, undefined]) {
      assert.throws(() => parseInterval(bad), TypeError);
    }
  });
});

describe('isQuietHour', () => {
  test('covers a simple range, start included and end excluded', () => {
    const lunch = { start: 12, end: 14 };
    assert.equal(isQuietHour(11, lunch), false);
    assert.equal(isQuietHour(12, lunch), true);
    assert.equal(isQuietHour(13, lunch), true);
    assert.equal(isQuietHour(14, lunch), false);
  });

  test('covers a range that wraps around midnight', () => {
    assert.equal(isQuietHour(23, NIGHT), true);
    assert.equal(isQuietHour(3, NIGHT), true);
    assert.equal(isQuietHour(6, NIGHT), false);
    assert.equal(isQuietHour(21, NIGHT), false);
  });

  test('means no quiet time at all when start and end are the same', () => {
    assert.equal(isQuietHour(9, { start: 9, end: 9 }), false);
  });
});

describe('nextSendTime', () => {
  test('is today at eight (UTC) when that is still ahead', () => {
    assert.equal(nextSendTime(at('2026-03-01T07:00:00Z')).toISOString(), '2026-03-01T08:00:00.000Z');
  });

  test('is strictly after now: at eight sharp it is tomorrow', () => {
    assert.equal(nextSendTime(at('2026-03-01T08:00:00Z')).toISOString(), '2026-03-02T08:00:00.000Z');
  });

  test('honours the configured hour and interval', () => {
    assert.equal(nextSendTime(at('2026-03-01T09:00:00Z'), { every: '12h' }).toISOString(), '2026-03-01T20:00:00.000Z');
    assert.equal(nextSendTime(at('2026-03-01T09:00:00Z'), { hour: 17 }).toISOString(), '2026-03-01T17:00:00.000Z');
  });

  test('moves a slot in quiet hours to the end of them', () => {
    assert.equal(nextSendTime(at('2026-03-01T12:00:00Z'), { hour: 23, quiet: NIGHT }).toISOString(), '2026-03-02T06:00:00.000Z');
    assert.equal(nextSendTime(at('2026-03-01T01:00:00Z'), { hour: 3, quiet: NIGHT }).toISOString(), '2026-03-01T06:00:00.000Z');
  });

  test('leaves a slot outside quiet hours where it is', () => {
    assert.equal(nextSendTime(at('2026-03-01T07:00:00Z'), { quiet: NIGHT }).toISOString(), '2026-03-01T08:00:00.000Z');
  });
});

describe('isDue', () => {
  test('is true from the scheduled moment on', () => {
    const sendAt = at('2026-03-01T08:00:00Z');
    assert.equal(isDue(at('2026-03-01T07:59:59Z'), sendAt), false);
    assert.equal(isDue(at('2026-03-01T08:00:00Z'), sendAt), true);
    assert.equal(isDue(at('2026-03-01T09:00:00Z'), sendAt), true);
  });
});

describe('canSendNow', () => {
  test('is false while paused', () => {
    assert.equal(canSendNow(at('2026-03-01T12:00:00Z'), { paused: true }), false);
  });

  test('is false in quiet hours and true outside them', () => {
    assert.equal(canSendNow(at('2026-03-01T23:30:00Z'), { quiet: NIGHT }), false);
    assert.equal(canSendNow(at('2026-03-01T12:00:00Z'), { quiet: NIGHT }), true);
  });

  test('is true when nothing is configured', () => {
    assert.equal(canSendNow(at('2026-03-01T12:00:00Z'), {}), true);
    assert.equal(canSendNow(at('2026-03-01T12:00:00Z'), undefined), true);
  });
});

describe('describeWait', () => {
  test('says now for anything already due', () => {
    assert.equal(describeWait(at('2026-03-01T09:00:00Z'), at('2026-03-01T08:00:00Z')), 'now');
    assert.equal(describeWait(at('2026-03-01T08:00:00Z'), at('2026-03-01T08:00:00Z')), 'now');
  });

  test('spells out the wait otherwise', () => {
    assert.equal(describeWait(at('2026-03-01T06:00:00Z'), at('2026-03-01T08:00:00Z')), 'in 2 hours');
    assert.equal(describeWait(at('2026-03-01T08:00:00Z'), at('2026-03-02T08:00:00Z')), 'in 1 day');
  });
});
