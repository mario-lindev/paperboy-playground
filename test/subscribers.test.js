import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { activeSubscribers, addSubscriber, displayName, greeting, isValidEmail, normalizeEmail, removeSubscriber } from '../src/subscribers.js';

describe('normalizeEmail', () => {
  test('trims and lower-cases', () => {
    assert.equal(normalizeEmail('  Ada@Example.ORG '), 'ada@example.org');
  });
});

describe('isValidEmail', () => {
  test('accepts an ordinary address', () => {
    assert.equal(isValidEmail('ada@example.org'), true);
    assert.equal(isValidEmail('ada.lovelace@mail.example.org'), true);
  });

  test('rejects shapes that cannot be an address', () => {
    for (const bad of ['ada', '@example.org', 'ada@example', 'ada@@example.org', 'ada@example.', 'ada @example.org', 'ada@.org', 42, null]) {
      assert.equal(isValidEmail(bad), false, String(bad));
    }
  });
});

describe('addSubscriber', () => {
  test('returns a new list with the normalised subscriber and leaves the old list alone', () => {
    const before = [];
    const after = addSubscriber(before, { email: 'Ada@Example.org', name: 'Ada' });
    assert.deepEqual(after, [{ email: 'ada@example.org', name: 'Ada', topics: [], active: true }]);
    assert.deepEqual(before, []);
  });

  test('refuses an address that is not valid', () => {
    assert.throws(() => addSubscriber([], { email: 'nope' }), /invalid email address: nope/);
  });

  test('refuses someone who is already on the list, whatever the spelling', () => {
    const list = addSubscriber([], { email: 'ada@example.org' });
    assert.throws(() => addSubscriber(list, { email: 'ADA@example.org' }), /already subscribed: ada@example.org/);
  });
});

describe('removeSubscriber', () => {
  test('removes by address, ignoring case and spaces', () => {
    const list = addSubscriber(addSubscriber([], { email: 'ada@example.org' }), { email: 'bob@example.org' });
    assert.deepEqual(removeSubscriber(list, ' ADA@example.org').map((subscriber) => subscriber.email), ['bob@example.org']);
  });

  test('ignores an address that is not on the list', () => {
    const list = addSubscriber([], { email: 'ada@example.org' });
    assert.deepEqual(removeSubscriber(list, 'eve@example.org'), list);
  });
});

describe('activeSubscribers', () => {
  const list = [
    { email: 'all@example.org', topics: [], active: true },
    { email: 'js@example.org', topics: ['js'], active: true },
    { email: 'css@example.org', topics: ['css'], active: true },
    { email: 'gone@example.org', topics: ['js'], active: false },
  ];

  test('leaves out everyone who is not active', () => {
    assert.deepEqual(activeSubscribers(list).map((subscriber) => subscriber.email), ['all@example.org', 'js@example.org', 'css@example.org']);
  });

  test('narrows to a topic, keeping those who follow everything', () => {
    assert.deepEqual(activeSubscribers(list, 'js').map((subscriber) => subscriber.email), ['all@example.org', 'js@example.org']);
  });
});

describe('displayName and greeting', () => {
  test('use the name when there is one', () => {
    assert.equal(displayName({ name: 'Ada' }), 'Ada');
    assert.equal(greeting({ name: 'Ada' }), 'Hello Ada,');
  });

  test('fall back to a friendly word', () => {
    assert.equal(displayName({ name: '' }), 'there');
    assert.equal(displayName(undefined), 'there');
    assert.equal(greeting({}), 'Hello there,');
  });
});
