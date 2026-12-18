import { argv } from 'node:process';
import pc from 'picocolors';

export const OPTIONS = {
  format: { type: 'string', alias: 'f', choices: ['text', 'markdown'] },
  limit: { type: 'number', alias: 'n' },
  store: { type: 'string', alias: 's' },
  topic: { type: 'list', alias: 't' },
  color: { type: 'boolean', alias: 'c' },
  'dry-run': { type: 'boolean', alias: 'd' },
  help: { type: 'boolean', alias: 'h' },
};
const COMMANDS = new Set(['digest', 'subscribe', 'unsubscribe', 'stats']);

/**
 * Parse raw arguments into { command, positionals, flags, errors }.
 * Never throws and never touches the process: problems are collected in `errors`.
 */
export function parseArgs(args, options = OPTIONS) {
  const positionals = [];
  const flags = {};
  const errors = [];
  let literal = false;
  let index = 0;
  while (index < args.length) {
    const arg = args[index];
    index += 1;
    if (literal || arg === '-' || !arg.startsWith('-')) {
      positionals.push(arg);
    } else if (arg === '--') {
      literal = true;
    } else {
      const names = [];
      let inline;
      if (arg.startsWith('--')) {
        const eq = arg.indexOf('=');
        if (eq === -1) {
          names.push(arg.slice(2));
        } else {
          names.push(arg.slice(2, eq));
          inline = arg.slice(eq + 1);
        }
      } else {
        for (const letter of arg.slice(1)) {
          let found;
          for (const [name, option] of Object.entries(options)) {
            if (option.alias === letter) {
              found = name;
            }
          }
          if (found === undefined) {
            errors.push(`unknown option: -${letter}`);
          } else {
            names.push(found);
          }
        }
      }
      for (const [position, given] of names.entries()) {
        const negated = !Object.hasOwn(options, given) && given.startsWith('no-');
        const name = negated ? given.slice(3) : given;
        if (!Object.hasOwn(options, name)) {
          errors.push(`unknown option: --${given}`);
        } else if (options[name].type === 'boolean') {
          if (inline === undefined) {
            flags[name] = !negated;
          } else {
            errors.push(`option --${name} does not take a value`);
          }
        } else if (negated) {
          errors.push(`option --${name} cannot be negated`);
        } else {
          const option = options[name];
          const isLast = position === names.length - 1;
          let value = inline;
          if (value === undefined && isLast && index < args.length && !args[index].startsWith('-')) {
            value = args[index];
            index += 1;
          }
          if (value === undefined || value.trim() === '') {
            errors.push(`option --${name} needs a value`);
          } else if (option.type === 'number') {
            if (Number.isFinite(Number(value))) {
              flags[name] = Number(value);
            } else {
              errors.push(`option --${name} expects a number, got "${value}"`);
            }
          } else if (option.type === 'list') {
            const list = flags[name] ?? [];
            for (const part of value.split(',')) {
              if (part.trim() !== '') {
                list.push(part.trim());
              }
            }
            flags[name] = list;
          } else if (option.choices !== undefined && !option.choices.includes(value)) {
            errors.push(`option --${name} must be one of: ${option.choices.join(', ')}`);
          } else {
            flags[name] = value;
          }
        }
      }
    }
  }
  return { command: positionals[0], positionals: positionals.slice(1), flags, errors };
}

/** Decide what the caller should do with parsed arguments; never exits the process itself. */
export function planCommand(parsed) {
  var errors = [...parsed.errors];
  if (parsed.flags.help || parsed.command === undefined) {
    return { action: 'help', exitCode: errors.length > 0 ? 2 : 0, errors };
  }
  if (!COMMANDS.has(parsed.command)) {
    errors.push(`unknown command: ${parsed.command}`);
  }
  var action = errors.length > 0 ? 'error' : parsed.command;
  return { action, exitCode: errors.length > 0 ? 2 : 0, errors };
}

/** Help text; colors are opt-in so the output stays stable in logs and tests. */
export function usage(color = false) {
  const colors = pc.createColors(color);
  const padding = 0;
  const lines = [`${colors.bold('paperboy')} <command> [options]`, '', `Commands: ${[...COMMANDS].join(', ')}`, 'Options:'];
  for (const [name, option] of Object.entries(OPTIONS)) {
    lines.push(`  -${option.alias}, --${name} (${option.type})`);
  }
  return lines.join('\n');
}
