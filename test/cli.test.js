import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { OPTIONS, parseArgs, planCommand, usage } from '../src/cli.js';

const ESCAPE = String.fromCodePoint(27);

describe('parseArgs', () => {
  test('splits the command from the other positionals', () => {
    const parsed = parseArgs(['subscribe', 'ada@example.org', 'Ada']);
    assert.equal(parsed.command, 'subscribe');
    assert.deepEqual(parsed.positionals, ['ada@example.org', 'Ada']);
    assert.deepEqual(parsed.flags, {});
    assert.deepEqual(parsed.errors, []);
  });

  test('reads long options with the value after a space or an equals sign', () => {
    assert.deepEqual(parseArgs(['digest', '--format', 'markdown', '--store=data/store.json']).flags, { format: 'markdown', store: 'data/store.json' });
  });

  test('reads short options, alone or bundled', () => {
    assert.deepEqual(parseArgs(['digest', '-c', '-n', '5']).flags, { color: true, limit: 5 });
    assert.deepEqual(parseArgs(['digest', '-cd']).flags, { color: true, 'dry-run': true });
    assert.deepEqual(parseArgs(['digest', '-cn', '3']).flags, { color: true, limit: 3 });
  });

  test('turns a boolean off with the no- prefix', () => {
    assert.deepEqual(parseArgs(['digest', '--no-color']).flags, { color: false });
  });

  test('collects a list option across repeats and commas', () => {
    assert.deepEqual(parseArgs(['digest', '-t', 'js, css', '--topic=node']).flags, { topic: ['js', 'css', 'node'] });
  });

  test('treats everything after a double dash, and a lone dash, as positionals', () => {
    assert.deepEqual(parseArgs(['digest', '-', '--', '--format', '-x']).positionals, ['-', '--format', '-x']);
  });

  test('collects problems without throwing', () => {
    assert.deepEqual(parseArgs(['digest', '--bogus', '-z']).errors, ['unknown option: --bogus', 'unknown option: -z']);
    assert.deepEqual(parseArgs(['digest', '--limit', 'many']).errors, ['option --limit expects a number, got "many"']);
    assert.deepEqual(parseArgs(['digest', '--format', 'pdf']).errors, ['option --format must be one of: text, markdown']);
    assert.deepEqual(parseArgs(['digest', '--store']).errors, ['option --store needs a value']);
    assert.deepEqual(parseArgs(['digest', '--color=yes']).errors, ['option --color does not take a value']);
    assert.deepEqual(parseArgs(['digest', '--no-limit']).errors, ['option --limit cannot be negated']);
  });

  test('does not take the next option as a value', () => {
    const parsed = parseArgs(['digest', '--store', '--color']);
    assert.deepEqual(parsed.errors, ['option --store needs a value']);
    assert.deepEqual(parsed.flags, { color: true });
  });

  test('accepts another table of options', () => {
    const parsed = parseArgs(['run', '-v'], { verbose: { type: 'boolean', alias: 'v' } });
    assert.deepEqual(parsed.flags, { verbose: true });
    assert.deepEqual(parsed.errors, []);
  });
});

describe('planCommand', () => {
  test('shows help when asked, or when no command was given', () => {
    assert.deepEqual(planCommand(parseArgs(['--help'])), { action: 'help', exitCode: 0, errors: [] });
    assert.deepEqual(planCommand(parseArgs([])), { action: 'help', exitCode: 0, errors: [] });
  });

  test('runs a known command', () => {
    assert.deepEqual(planCommand(parseArgs(['stats'])), { action: 'stats', exitCode: 0, errors: [] });
  });

  test('reports an unknown command and option problems with exit code 2', () => {
    assert.deepEqual(planCommand(parseArgs(['publish'])), { action: 'error', exitCode: 2, errors: ['unknown command: publish'] });
    assert.deepEqual(planCommand(parseArgs(['digest', '--bogus'])), { action: 'error', exitCode: 2, errors: ['unknown option: --bogus'] });
    assert.equal(planCommand(parseArgs(['--help', '--bogus'])).exitCode, 2);
  });
});

describe('usage', () => {
  test('names every command and option', () => {
    const text = usage();
    for (const command of ['digest', 'subscribe', 'unsubscribe', 'stats']) {
      assert.ok(text.includes(command), command);
    }
    for (const [name, option] of Object.entries(OPTIONS)) {
      assert.ok(text.includes(`-${option.alias}, --${name} (${option.type})`), name);
    }
  });

  test('is plain unless colours are asked for', () => {
    assert.ok(!usage().includes(ESCAPE));
    assert.ok(usage(true).includes(ESCAPE));
  });
});
