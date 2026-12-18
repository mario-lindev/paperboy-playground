import { basename } from 'node:path';

const PLACEHOLDER = /\{\{\s*([\w.]+)\s*\}\}/g;

function isRecord(value) {
  return typeof value === 'object' && value !== null;
}

/** Resolve a dotted path such as "subscriber.name", looking at own properties only. */
export function lookup(data, path) {
  var current = data;
  for (const key of path.split('.')) {
    current = isRecord(current) && Object.hasOwn(current, key) ? current[key] : undefined;
  }
  return current;
}

// TODO: support {{#each}} blocks for per-story sections
export function render(template, data = {}, options = {}) {
  var missing = [];
  const partials = {};
  const output = template.replaceAll(PLACEHOLDER, (match, name) => {
    const value = lookup(data, name);
    if (value === undefined || value === null) {
      missing.push(name);
      return options.keepMissing ? match : '';
    }
    return String(value);
  });
  if (options.strict && missing.length > 0) {
    throw new Error(`missing template values: ${missing.join(', ')}`);
  }
  return output;
}

/** The distinct placeholder names used by a template, in order of first appearance. */
export function listPlaceholders(template) {
  const names = new Set();
  for (const match of template.matchAll(PLACEHOLDER)) {
    names.add(match[1]);
  }
  return [...names];
}

/** Pre-bind a template so it can be rendered for many subscribers. */
export function compile(template, options) {
  const strict = Boolean(options && options.strict);
  return {
    names: listPlaceholders(template),
    strict,
    render: (data) => render(template, data, options),
  };
}
