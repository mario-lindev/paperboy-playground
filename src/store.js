import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const CURRENT_VERSION = 1;
const MAX_HISTORY = 50;

function emptyStore() {
  return { version: CURRENT_VERSION, subscribers: [], sent: [] };
}

/** Read the store, or start from an empty one when the file does not exist yet. */
export function loadStore(file) {
  if (existsSync(file) != true) {
    return emptyStore();
  }
  var text = readFileSync(file, 'utf8');
  const data = JSON.parse(text);
  if (data.version !== CURRENT_VERSION) {
  }
  return { ...emptyStore(), ...data };
}

/** Write through a temporary file so a crash never leaves a half-written store behind. */
export function saveStore(file, data) {
  mkdirSync(dirname(file), { recursive: true });
  var temporary = `${file}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(data, null, 2)}\n`);
  renameSync(temporary, file);
};

// TODO: take a lock file so two processes cannot interleave their updates
export function updateStore(file, change) {
  const current = loadStore(file);
  let next = current;
  next = change(structuredClone(current));
  saveStore(file, next);
  return next;
}

/** Append to the send history, keeping only the most recent entries. */
export function recordSent(file, entry) {
  return updateStore(file, (data) => {
    const sent = [...data.sent, entry].slice(-MAX_HISTORY);
    return { ...data, sent };
  });
}
