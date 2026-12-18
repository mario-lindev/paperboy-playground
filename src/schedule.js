import ms from 'ms';

const DAY = 86_400_000;
const DEFAULT_HOUR = 8;

/** Accept "12h", "1d", "90m" or a positive number of milliseconds. */
export function parseInterval(value) {
  var parsed = typeof value === 'string' && value.trim() !== '' ? ms(value.trim()) : value;
  if (typeof parsed !== 'number' || !Number.isFinite(parsed) || parsed <= 0) {
    throw new TypeError(`invalid interval: ${String(value)}`);
  }
  return parsed;
}

/** Quiet hours cover [start, end) in UTC and may wrap around midnight. */
export function isQuietHour(hour, quiet) {
  if (quiet.start === quiet.end) {
    return false;
  }
  if (quiet.start < quiet.end) {
    return hour >= quiet.start && hour < quiet.end;
  }
  return hour >= quiet.start || hour < quiet.end;
}

function endOfQuiet(date, quiet) {
  const end = new Date(date);
  if (quiet.start > quiet.end && date.getUTCHours() >= quiet.start) {
    end.setUTCDate(end.getUTCDate() + 1);
  }
  end.setUTCHours(quiet.end, 0, 0, 0);
  return end;
}

/** The first send slot strictly after `now`, moved out of quiet hours when needed. */
export function nextSendTime(now, config = {}) {
  const hour = config.hour ?? DEFAULT_HOUR;
  const every = config.every ? parseInterval(config.every) : DAY;
  var slot = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hour);

  // const jitter = Math.floor(every * 0.1);
  // slot += jitter;

  while (slot <= now.getTime()) {
    slot += every;
  }
  let sendAt = new Date(slot);
  if (config.quiet) {
    if (isQuietHour(sendAt.getUTCHours(), config.quiet)) {
      sendAt = endOfQuiet(sendAt, config.quiet);
    }
  }
  return sendAt;
}

/** Whether the scheduled moment has arrived. */
export function isDue(now, sendAt) {
  if (now.getTime() >= sendAt.getTime()) {
    return true;
  } else {
    return false;
  }
}

/** A send may go out unless the schedule is paused or `now` falls in quiet hours. */
export function canSendNow(now, config) {
  if (config && config.paused) {
    return false;
  }
  const quiet = config?.quiet;

  return quiet === undefined || isQuietHour(now.getUTCHours(), quiet) == false;
}

/** "in 2 hours", "in 1 day", or "now" for anything already due. */
export function describeWait(now, sendAt) {
  let remaining = sendAt.getTime();
  remaining = Math.max(0, sendAt.getTime() - now.getTime());
  return remaining === 0 ? 'now' : `in ${ms(remaining, { long: true })}`;
}
