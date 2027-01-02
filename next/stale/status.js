export const groups = [
  ['us1-api', 'us1-commands', 'us1-sessions'],
  ['ap1-api', 'ap1-commands', 'ap1-sessions'],
  ['console', 'ai', 'packages', 'docs', 'website'],
];
// Names are looked up by these keys, so a cached copy.js can't label one region as another.
export const regionKeys = ['us1', 'ap1', 'shared'];
export const ids = groups.flat();
export const DAY = 86_400_000;
const MINUTE = 60_000;
export const MAX_AGE = 5 * MINUTE;

// The previous status page's record, up to the moment the current checks began.
// It requested these five services about every 10 minutes.
// Remove on 2027-04-01, when no shown day is this old.
const EARLIER = {
  start: '2026-03-20T02:14:12Z',
  end: '2026-12-31T01:01:37.523756Z',
  down: {
    'ap1-api': [],
    'us1-api': [['2026-12-19T03:55:27Z', '2026-12-19T04:01:22Z']],
    console: [['2026-12-19T03:55:12Z', '2026-12-19T04:01:18Z']],
    docs: [],
    website: [],
  },
};

export function timestamp(value) {
  if (typeof value !== 'string') return NaN;
  const match = /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.(\d{1,6}))?Z$/.exec(value);
  if (!match) return NaN;
  const seconds = Date.parse(match[1] + 'Z');
  if (!Number.isFinite(seconds) || new Date(seconds).toISOString().slice(0, 19) !== match[1])
    return NaN;
  return seconds + Number('0.' + (match[2] || '0')) * 1000;
}

function parseItem(raw, start, checked) {
  const since = timestamp(raw?.since);
  if (!(start <= since && since <= checked)) return null;
  const item = { state: raw.state, since, down: [], unknown: [] };
  let active = 'up';
  for (const kind of ['down', 'unknown']) {
    if (!Array.isArray(raw[kind])) return null;
    let last = start;
    for (const span of raw[kind]) {
      if (!Array.isArray(span) || span.length !== 2) return null;
      const a = timestamp(span[0]);
      const b = span[1] === null ? checked : timestamp(span[1]);
      if (!(last <= a && a <= b && b <= checked)) return null;
      if (span[1] === null) {
        if (active !== 'up' || a !== Math.max(since, checked - 91 * DAY)) return null;
        active = kind;
      } else if (b > since) return null;
      item[kind].push([a, b]);
      last = b;
    }
  }
  const intervals = [...item.down, ...item.unknown].sort(([a, b], [c, d]) => a - c || b - d);
  if (intervals.some(([a], i) => i && intervals[i - 1][1] > a)) return null;
  if (
    active === 'up' &&
    since !== (intervals.at(-1)?.[1] ?? start) &&
    (intervals.length || since > checked - 91 * DAY)
  )
    return null;
  return active === raw.state ? item : null;
}

export function parseStatus(raw) {
  const start = timestamp(raw?.started_at);
  const checked = timestamp(raw?.checked_at);
  if (raw?.version !== 1 || !(start <= checked) || !raw.components) return null;
  const items = {};
  for (const id of ids) {
    items[id] = parseItem(raw.components[id], start, checked);
    if (!items[id]) return null;
  }
  const earlier = raw.started_at === EARLIER.end;
  if (earlier)
    for (const [id, down] of Object.entries(EARLIER.down)) {
      items[id].start = timestamp(EARLIER.start);
      items[id].down.unshift(...down.map((span) => span.map(timestamp)));
    }
  return { start, checked, items, earlier };
}

export function parseNotice(raw) {
  const start = timestamp(raw?.start);
  if (
    !Number.isFinite(start) ||
    typeof raw.body_html !== 'string' ||
    !Array.isArray(raw.components) ||
    !raw.components.every((id) => ids.includes(id))
  )
    return null;
  if (raw.type === 'outage') {
    if (typeof raw.title !== 'string' || !raw.title.trim()) return null;
    return { ...raw, start };
  }
  const end = timestamp(raw.end);
  const created_at = timestamp(raw.created_at);
  if (
    raw.type !== 'maintenance' ||
    !(start < end) ||
    !Number.isFinite(created_at) ||
    !raw.components.length
  )
    return null;
  return { ...raw, start, end, created_at };
}

function summarize(states) {
  if (states.every((s) => s === 'unknown')) return 'unknown';
  if (states.includes('down')) return 'down';
  if (states.includes('planned')) return 'planned';
  return states.includes('unknown') ? 'partial' : 'up';
}

export function current(status, lastNotices, now, noticesLoadedAt = now) {
  const notices = lastNotices ?? [];
  const noticesFresh = lastNotices !== null && now - noticesLoadedAt <= MAX_AGE;
  const stale = !status || now - status.checked > MAX_AGE;
  const incidents = notices.filter((n) => n.type === 'outage').sort((a, b) => a.start - b.start);
  const reported = new Set(incidents.flatMap((n) => n.components));
  const upcoming = notices
    .filter((n) => n.type !== 'outage' && n.end > now)
    .sort((a, b) => a.start - b.start);
  const states = {};
  for (const id of ids) {
    if (noticesFresh && reported.has(id)) {
      states[id] = 'down';
      continue;
    }
    const value = stale ? 'unknown' : status.items[id].state;
    const planned =
      noticesFresh && upcoming.some((n) => plannedStart(n) <= now && n.components.includes(id));
    states[id] = value === 'down' && planned ? 'planned' : value;
  }
  const regions = groups.map((group) => {
    const values = group.map((id) => states[id]);
    const result = summarize(values);
    if (result === 'partial') return 'unknown';
    if (result === 'down' && !values.every((v) => v === 'down' || v === 'planned'))
      return 'outageSome';
    return result;
  });
  const down = ids.filter((id) => states[id] === 'down');
  const title = noticesFresh && incidents.length ? 'down' : summarize(Object.values(states));
  const generic = incidents.some((n) => !n.components.length);
  return {
    states,
    regions: generic ? [] : regions,
    down,
    upcoming,
    stale,
    incidents,
    noticesFresh,
    automatic: down.filter((id) => !reported.has(id)),
    generic: noticesFresh && generic,
    noticeTitle:
      noticesFresh && generic && incidents.length === 1 && !down.length ? incidents[0].title : null,
    title: !noticesFresh && title === 'up' ? 'partial' : title,
    restUp:
      noticesFresh &&
      !incidents.length &&
      down.length > 0 &&
      down.length < ids.length &&
      ids.every((id) => ['down', 'up'].includes(states[id])),
  };
}

function clip(spans, from, to) {
  return spans
    .filter(([a, b]) => a < to && (b > from || (a === b && a === from)))
    .map(([a, b]) => [Math.max(from, a), Math.min(to, b)]);
}

function splitDowntime(down, windows) {
  const outages = [],
    planned = [];
  for (let [a, b] of down) {
    for (const [start, end] of windows) {
      if (end <= a || start > b || (start === b && a !== b)) continue;
      if (a < start) outages.push([a, start]);
      planned.push([Math.max(a, start), Math.min(b, end)]);
      if (end >= b) {
        a = null;
        break;
      }
      a = end;
    }
    if (a !== null) outages.push([a, b]);
  }
  return { outages, planned };
}

function duration(spans) {
  // Sum the feed's microseconds before rounding the whole period.
  return spans.reduce((total, [a, b]) => total + Math.round((b - a) * 1000), 0) / 1000;
}

export function totals(spans, showSubminute = false) {
  if (!spans.length) return 0;
  const elapsed = duration(spans);
  if (showSubminute && elapsed < MINUTE) return 'less';
  return Math.ceil(elapsed / MINUTE) || 'less';
}

function plannedStart(n) {
  return Math.max(n.start, n.created_at ?? n.start);
}

export function historyFor(id, status, notices, now, count = 90) {
  const today = Math.floor(now / DAY) * DAY;
  const intervals = notices
    .filter((n) => n.type !== 'outage' && n.components.includes(id))
    .map((n) => [plannedStart(n), n.end])
    .filter(([a, b]) => a < b)
    .sort(([a], [b]) => a - b);
  const windows = [];
  for (const [start, end] of intervals) {
    const last = windows.at(-1);
    if (last && start < last[1]) last[1] = Math.max(last[1], end);
    else windows.push([start, end]);
  }
  const item = status?.items[id];
  const start = item?.start ?? status?.start;
  const gaps = item ? [...item.unknown] : [];
  const stale = status && now - status.checked > MAX_AGE;
  if (stale) gaps.push([status.checked, now]);
  const days = Array.from({ length: count }, (_, i) => {
    const date = today - (count - 1 - i) * DAY;
    const end = date + DAY;
    const maintenance = clip(windows, date, end);
    const unknown = clip(gaps, date, end);
    const down = clip(item?.down ?? [], date, end);
    const { outages, planned } = splitDowntime(down, maintenance);
    const covered = status && start < end && date <= (stale ? now : status.checked);
    const span = covered
      ? duration([[Math.max(date, start), Math.min(end, stale ? now : status.checked)]])
      : 0;
    const missing = duration(unknown);
    const fullyUnknown = unknown.length > 0 && missing >= span;
    const measured = covered && (!fullyUnknown || outages.length > 0 || planned.length > 0);
    let state = 'up';
    if (outages.length) state = duration(outages) < 30 * MINUTE ? 'short' : 'down';
    else if (maintenance.length) state = 'planned';
    else if (fullyUnknown) state = 'unknown';
    else if (missing >= MINUTE) state = 'gap';
    else if (!covered) state = 'none';
    let unchecked = null;
    if (state === 'short' && missing >= MINUTE)
      unchecked = duration([...down, ...unknown]) < span ? 'gap' : 'unknown';
    return { date, state, unchecked, maintenance, unknown, planned, outages, measured };
  });

  return {
    days,
    minutes: days.some((day) => day.measured) ? totals(days.flatMap((d) => d.outages)) : null,
    planned: totals(days.flatMap((d) => d.planned)),
    missing: totals(days.flatMap((d) => d.unknown)),
  };
}
