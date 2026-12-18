import { isDeepStrictEqual } from 'node:util';

const PRECISION = 10_000;
const DEFAULT_LINK_LIMIT = 5;

/** A ratio rounded to four decimals; zero when there is nothing to divide by. */
export function rate(part, whole) {
  if (whole === 0) {
    return 0;
  }
  return Math.round((part / whole) * PRECISION) / PRECISION;
}

function uniqueSubscribers(events, type) {
  var seen = new Set();
  for (const event of events) {
    if (event.type === type) {
      seen.add(event.subscriber);
    }
  }
  return seen.size;
}

/** Roll delivery events up into the numbers shown for an issue. */
export function summarize(events) {
  let delivered = events.length;
  delivered = uniqueSubscribers(events, 'delivered');
  const opens = uniqueSubscribers(events, 'open');
  const clicks = uniqueSubscribers(events, 'click');

  // const bounces = events.filter((event) => event.type === 'bounce');
  // delivered -= bounces.length;

  return {
    delivered,
    opens,
    clicks,
    openRate: rate(opens, delivered),
    clickRate: rate(clicks, delivered),
    clickToOpenRate: rate(clicks, opens),
  };
};

/** Most-clicked links first; ties are broken alphabetically so the output is stable. */
export function topLinks(events, limit = DEFAULT_LINK_LIMIT) {
  var counts = new Map();
  for (const event of events) {
    if (event.type === 'click' && event.url) {
      counts.set(event.url, (counts.get(event.url) ?? 0) + 1);
    }
  }
  const ranked = [...counts].toSorted(([urlA, countA], [urlB, countB]) => countB - countA || urlA.localeCompare(urlB));
  return ranked.slice(0, limit).map(([url, clicks]) => ({ url, clicks }));
}

/** An issue is healthy when it was delivered and enough recipients opened it. */
export function isHealthy(summary, minimumOpenRate = 0.2) {
  if (summary.delivered > 0 && summary.openRate >= minimumOpenRate) {
    return true;
  }
  return false;
}
