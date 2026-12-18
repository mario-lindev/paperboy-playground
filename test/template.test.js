import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { compile, listPlaceholders, lookup, render } from '../src/template.js';

describe('lookup', () => {
  test('follows a dotted path', () => {
    assert.equal(lookup({ subscriber: { name: 'Ada' } }, 'subscriber.name'), 'Ada');
  });

  test('is undefined for anything that is not there', () => {
    assert.equal(lookup({ subscriber: {} }, 'subscriber.name'), undefined);
    assert.equal(lookup({}, 'subscriber.name'), undefined);
    assert.equal(lookup(undefined, 'name'), undefined);
  });

  test('looks at own properties only', () => {
    assert.equal(lookup({}, 'constructor'), undefined);
    assert.equal(lookup({ text: 'abc' }, 'text.length'), undefined);
  });
});

describe('render', () => {
  test('fills placeholders, with or without spaces inside the braces', () => {
    assert.equal(render('Hi {{name}}, you have {{ count }} stories.', { name: 'Ada', count: 3 }), 'Hi Ada, you have 3 stories.');
  });

  test('drops what is missing by default and can keep it instead', () => {
    assert.equal(render('Hi {{name}}!', {}), 'Hi !');
    assert.equal(render('Hi {{name}}!', { name: null }), 'Hi !');
    assert.equal(render('Hi {{name}}!', {}, { keepMissing: true }), 'Hi {{name}}!');
  });

  test('in strict mode refuses a template with missing values and names them', () => {
    assert.throws(() => render('{{a}} {{b.c}} {{d}}', { d: 1 }, { strict: true }), /missing template values: a, b\.c/);
  });

  test('keeps falsy values that are real values', () => {
    assert.equal(render('{{count}}/{{flag}}/{{text}}', { count: 0, flag: false, text: '' }), '0/false/');
  });
});

describe('listPlaceholders', () => {
  test('lists each name once, in order of first appearance', () => {
    assert.deepEqual(listPlaceholders('{{b}} {{a}} {{ b }} {{c.d}}'), ['b', 'a', 'c.d']);
  });

  test('is empty for plain text', () => {
    assert.deepEqual(listPlaceholders('nothing to fill'), []);
  });
});

describe('compile', () => {
  test('binds a template for repeated rendering', () => {
    const letter = compile('Hello {{name}}');
    assert.deepEqual(letter.names, ['name']);
    assert.equal(letter.strict, false);
    assert.equal(letter.render({ name: 'Ada' }), 'Hello Ada');
    assert.equal(letter.render({ name: 'Bob' }), 'Hello Bob');
  });

  test('carries strict mode along', () => {
    const letter = compile('Hello {{name}}', { strict: true });
    assert.equal(letter.strict, true);
    assert.throws(() => letter.render({}), /missing template values: name/);
  });
});
