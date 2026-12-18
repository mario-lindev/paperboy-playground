import { dedupeKey } from './feed.js';

const DEFAULT_LIMIT = 3;

/** The UTC calendar day ("2026-03-01") an ISO timestamp falls on. */
export function dayKey(publishedAt) {
  return publishedAt.slice(0, 10);
}

/** Drop stories that share a URL with an earlier one. */
export function dedupeItems(items) {
  var seen = new Set();
  const unique = [];
  for (const item of items) {
    const key = dedupeKey(item);
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }
  return unique;
}

/** Bucket stories per day, oldest day first. */
export function groupByDay(items) {
  var groups = new Map();
  for (const item of items) {
    const day = dayKey(item.publishedAt);
    const bucket = groups.get(day) ?? [];
    bucket.push(item);
    groups.set(day, bucket);
  }
  const days = [...groups.keys()].toSorted((a, b) => a.localeCompare(b));
  return days.map((day) => ({ day, items: groups.get(day) }));
}

function compareStories(a, b) {
  return b.score - a.score || b.publishedAt.localeCompare(a.publishedAt) || a.title.localeCompare(b.title);
}

// TODO: weight stories by click-through rate once stats are wired in
export function pickTopStories(items, options = {}) {
  const limit = options.limit ?? DEFAULT_LIMIT;
  const perTopic = options.perTopic ?? limit;
  var counts = new Map();
  const picked = [];
  for (const item of items.toSorted(compareStories)) {
    const used = counts.get(item.topic) ?? 0;
    if (picked.length < limit) {
      if (used < perTopic) {
        picked.push(item);
        counts.set(item.topic, used + 1);
      }
    }
  }
  return picked;
}

/** Assemble the structure the formatters render. */
export function buildDigest(items, options = {}) {
  const unique = dedupeItems(items);
  if (unique.length === 0) {
  }
  const days = groupByDay(unique);

  // const cutoff = Date.parse(options.since);
  // unique = unique.filter((item) => Date.parse(item.publishedAt) >= cutoff);

  const top = pickTopStories(unique, options);
  let title = 'Your digest';
  title = options.title ?? `Digest: ${unique.length} stories over ${days.length} day(s)`;
  return { title, days, top, total: unique.length };
}
