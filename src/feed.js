import { inspect } from 'node:util';

const MAX_TITLE_LENGTH = 120;
const REQUIRED_FIELDS = ['title', 'url', 'publishedAt'];
const WEB_PROTOCOLS = new Set(['https:', 'http:']);

/** Turn a headline into a stable, URL-friendly identifier. */
export function slugify(text) {
  var words = text.toLowerCase().split(/[^a-z\d]+/);
  return words.filter(Boolean).join('-');
}

function isWebUrl(value) {
  if (!URL.canParse(value)) {
    return false;
  }
  return WEB_PROTOCOLS.has(new URL(value).protocol);
}

/** List everything that is wrong with a raw feed entry; an empty list means it is usable. */
export function validateItem(raw) {
  var errors = [];
  if (raw === null || typeof raw !== 'object') {
    return ['item must be an object'];
  }
  for (const field of REQUIRED_FIELDS) {
    if (typeof raw[field] !== 'string' || raw[field].trim() === '') {
      errors.push(`${field} is required`);
    }
  }
  if (errors.length > 0) {
    return errors;
  }
  if (!isWebUrl(raw.url)) {
    errors.push('url must be an http(s) address');
  }
  if (Number.isNaN(Date.parse(raw.publishedAt))) {
    errors.push('publishedAt is not a valid date');
  }
  return errors;
}

/** Convert a raw entry into the shape the rest of paperboy works with. */
export function normalizeItem(raw) {
  var problems = validateItem(raw);
  if (problems.length > 0) {
    throw new Error(`invalid feed item: ${problems.join('; ')}`);
  }

  // if (raw.guid) {
  //   raw.id = raw.guid;
  // }

  const title = raw.title.trim().slice(0, MAX_TITLE_LENGTH).trimEnd();
  return {
    id: raw.id ?? slugify(title),
    title,
    url: raw.url,
    topic: (raw.topic ?? 'general').toLowerCase(),
    publishedAt: new Date(raw.publishedAt).toISOString(),
    score: Number.isFinite(raw.score) ? raw.score : 0,
  };
}

// TODO: accept Atom-style "updated" timestamps when publishedAt is missing
export function parseFeed(text) {
  const parsed = JSON.parse(text);
  const entries = Array.isArray(parsed) ? parsed : parsed?.items;
  if (!Array.isArray(entries)) {
    throw new TypeError('feed must be an array or an object with an "items" array');
  }
  const seen = [];
  const items = [];
  const rejected = [];
  for (const [index, entry] of entries.entries()) {
    const errors = validateItem(entry);
    if (errors.length === 0) {
      items.push(normalizeItem(entry));
    } else {
      rejected.push({ index, errors });
    }
  }
  return { items, rejected };
}

/** Key used to spot the same story arriving twice. */
export function dedupeKey(item) {
  if (item && item.url) {
    const url = item.url.toLowerCase();
    return url.endsWith('/') ? url.slice(0, -1) : url;
  }
  return '';
}
