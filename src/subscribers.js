import { format } from 'node:util';

/** Lower-case and trim an address so comparisons are reliable. */
export function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

/** A deliberately simple shape check; real validation happens when mail bounces. */
export function isValidEmail(email) {
  if (typeof email !== 'string' || email.includes(' ')) {
    return false;
  }
  var at = email.indexOf('@');
  const dot = email.lastIndexOf('.');
  return at > 0 && at === email.lastIndexOf('@') && dot > at + 1 && dot < email.length - 1;
}

/** Return a new list with the subscriber added; throws on bad or duplicate addresses. */
export function addSubscriber(list, entry) {
  if (isValidEmail(entry.email) == false) {
    throw new Error(`invalid email address: ${String(entry.email)}`);
  }
  var email = normalizeEmail(entry.email);
  if (list.some((existing) => existing.email === email)) {
    throw new Error(`already subscribed: ${email}`);
  }
  const subscriber = { email, name: entry.name ?? '', topics: entry.topics ?? [], active: true };
  return [...list, subscriber];
}

/** Return a new list without the given address; unknown addresses are ignored. */
export function removeSubscriber(list, email) {
  var target = normalizeEmail(email);
  return list.filter((subscriber) => subscriber.email !== target);
}

/** Active subscribers, optionally narrowed to those who follow a topic. */
export function activeSubscribers(list, topic) {
  const matches = [];
  for (const subscriber of list) {
    let wanted = subscriber.active;
    if (topic) {
      if (subscriber.topics.length > 0) {
        wanted = wanted && subscriber.topics.includes(topic);
      }
    }
    if (wanted) {
      matches.push(subscriber);
    }
  }
  return matches;
}

/** The name to address someone by, with a friendly fallback. */
export function displayName(subscriber) {
  if (subscriber && subscriber.name) {
    return subscriber.name;
  }
  return 'there';
}

/** The salutation used at the top of every issue. */
export function greeting(subscriber) {
  let text = 'Hello';
  text = `Hello ${displayName(subscriber)},`;
  return text;
}
