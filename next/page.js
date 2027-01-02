import { serverTime } from './clock.js';
import {
  copy,
  heading,
  maintenanceTime,
  interval,
  maintenanceTitle,
  itemName,
  regionName,
  regionOf,
  dateLabel,
  dateTime,
} from './copy.js';
import {
  groups,
  ids,
  DAY,
  MAX_AGE,
  current,
  historyFor,
  parseStatus,
  parseNotice,
  totals,
} from './status.js';

const $ = (selector) => document.querySelector(selector);
const element = (tag, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};
function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

const requested = new URL(location.href).searchParams.get('lang');
let lang = ['en', 'ko'].includes(requested)
  ? requested
  : navigator.language.startsWith('ko')
    ? 'ko'
    : 'en';
let status = null,
  notices = null,
  noticesLoadedAt = null,
  noticeError = false,
  now = Date.now(),
  lastStatus = null,
  selected = null;
let noticeKey = '';
const rows = new Map();
const phone = matchMedia('(max-width: 800px)');

function renderHeader(result, t) {
  $('.now').dataset.state = result.title;
  setText($('h1'), heading(result, lang));
  setText($('#notice-title'), lang === 'ko' ? (result.noticeTitle ?? '') : '');
  $('#reg').hidden = !result.regions.length;
  setText($('#message'), result.title === 'unknown' ? t.unknownLine : result.restUp ? t.rest : '');
  setText($('#checked'), lastStatus ? t.checked + ' ' + dateTime(lastStatus.checked, lang) : '');
  $('#reg').replaceChildren(
    ...result.regions.map((state, i) => {
      const region = element('div');
      region.dataset.state = state;
      const label = element('span', t[state]);
      label.prepend(element('i'));
      region.append(element('strong', regionName(i, lang)), label);
      return region;
    }),
  );
}

function allowedBody(html) {
  // Template contents stay inert. Copy only allowed nodes into the document.
  const template = element('template');
  template.innerHTML = html;
  function clean(node, parent) {
    if (node.nodeType === Node.TEXT_NODE) {
      parent.append(node.textContent);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const tag = node.localName;
    let target = parent;
    if (['p', 'ul', 'ol', 'li', 'strong', 'em', 'code', 'br'].includes(tag)) {
      target = element(tag);
    } else if (tag === 'a') {
      const href = node.getAttribute('href');
      if (URL.canParse(href) && new URL(href).protocol === 'https:') {
        target = element('a');
        target.href = href;
        target.rel = 'noreferrer';
      }
    } else if (['script', 'style', 'iframe', 'svg', 'math', 'object', 'template'].includes(tag))
      return;
    if (target !== parent) parent.append(target);
    for (const child of node.childNodes) clean(child, target);
  }
  const fragment = document.createDocumentFragment();
  for (const node of template.content.childNodes) clean(node, fragment);
  return fragment;
}

function renderNotices(result, t) {
  const outages = result.incidents.map((n) => [n.title, n.body_html, dateTime(n.start, lang)]);
  for (const id of result.automatic) {
    const region = regionOf(id);
    const name = itemName(id, 'en') + (region === 2 ? '' : ' in ' + regionName(region, 'en'));
    outages.push([name, '', t.since(dateTime(status.items[id].since, lang, false))]);
  }
  const maintenance = result.upcoming.map((n) => [
    maintenanceTitle(n),
    n.body_html,
    maintenanceTime(n, lang),
    n.start <= now ? t.inProgress : t.upcoming,
  ]);
  let warning = '';
  if (noticeError || !result.noticesFresh) {
    warning = t.noticeError;
    if (noticesLoadedAt !== null) warning += ' ' + t.lastLoaded(dateTime(noticesLoadedAt, lang));
  }
  const key = JSON.stringify([lang, outages, maintenance, warning]);
  if (key === noticeKey) return;
  noticeKey = key;
  const container = element('section');
  container.className = 'band notices';
  if (warning) {
    const line = element('p', warning);
    line.className = 'in';
    container.append(line);
  }
  for (const [title, items] of [
    [t.ongoing, outages],
    [t.planned, maintenance],
  ]) {
    if (!items.length) continue;
    const section = element('div');
    section.className = 'in';
    section.append(element('h2', title));
    if (t.note) section.append(element('p', t.note));
    for (const [name, html, when, phase] of items) {
      const article = element('article');
      article.lang = 'en';
      article.append(element('h3', name));
      const time = element('time', when);
      time.lang = lang;
      if (phase) time.prepend(element('span', phase), ' ');
      article.append(time);
      article.append(allowedBody(html));
      section.append(article);
    }
    container.append(section);
  }
  $('#announcements').replaceChildren(...(container.childElementCount ? [container] : []));
}

function setupRows(count) {
  $('#rows').replaceChildren();
  for (const group of groups) {
    $('#rows').append(element('h3'));
    for (const id of group) {
      const row = element('div');
      row.className = 'row';
      row.id = id;
      const bars = element('div');
      bars.setAttribute('role', 'group');
      bars.className = 'bars';
      const buttons = Array.from({ length: count }, (_, index) => {
        const button = element('button');
        button.tabIndex = index === count - 1 ? 0 : -1;
        button.addEventListener('click', () => select(id, index));
        button.addEventListener('keydown', (event) => {
          const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: count - 1 }[
            event.key
          ];
          if (typeof next !== 'number') return;
          event.preventDefault();
          if (buttons[next]) select(id, next);
        });
        bars.append(button);
        return button;
      });
      const label = element('b'),
        total = element('em');
      row.append(label, bars, total);
      $('#rows').append(row);
      rows.set(id, { row, bars, label, buttons, total });
    }
  }
}

function select(id, index, focus = true) {
  const row = rows.get(id);
  if (focus) row.buttons[index].focus();
  selected = { id, date: row.days[index].date };
  renderDetail(copy[lang]);
}

function durationLabel(minutes, t) {
  if (minutes === null) return t.none;
  if (minutes === 0) return t.zero;
  return minutes === 'less' ? t.less : t.duration(minutes);
}

function renderTotal(record, history, t) {
  const { minutes, planned, missing } = history;
  const total = element('span', durationLabel(minutes, t));
  const lines = [total];
  if (missing) lines.push(element('small', t.missing(missing === 'less' ? '< 1' : missing)));
  if (planned) lines.push(element('small', t.plannedTotal(durationLabel(planned, t))));
  record.total.replaceChildren(...lines);
  record.total.classList.toggle('d', !!minutes);
}

function detailContent(record, day, t) {
  const block = element('div');
  const name = element('span', record.name + ', ');
  name.className = 'sr-only';
  block.append(name, element('strong', dateLabel(day.date, lang) + ' UTC'));
  function add(label, spans) {
    if (!spans.length) return;
    const times = spans.map(([a, b]) => interval(a, b, lang)).join(', ');
    const minutes = totals(spans, true);
    const line = element(
      'p',
      label ? label + ' · ' + t.minutes(minutes) : durationLabel(minutes, t),
    );
    line.append(' ', element('span', times));
    block.append(line);
  }
  add(t.down, day.outages);
  add(t.planned, day.maintenance);
  add(null, day.planned);
  add(t.unknown, day.unknown);
  if (day.unknown.length) block.append(element('p', t.explanation));
  if (!day.outages.length && !day.maintenance.length && !day.unknown.length)
    block.append(element('p', day.state === 'up' ? t.up + ' · ' + t.zero : t[day.state]));
  return block;
}

function renderDetail(t) {
  const old = $('.bars [aria-pressed=true]');
  const record = selected && rows.get(selected.id);
  const index = record?.days.findIndex((day) => day.date === selected.date);
  const button = record?.buttons[index];
  if (old && old !== button) old.setAttribute('aria-pressed', 'false');
  if (!button) {
    $('#say')?.remove();
    $('.day-controls')?.remove();
    selected = null;
    return;
  }
  record.bars.querySelector('[tabindex="0"]').tabIndex = -1;
  button.tabIndex = 0;
  button.setAttribute('aria-pressed', 'true');
  const day = record.days[index];
  const content = detailContent(record, day, t);
  const detail = $('#say') ?? element('div');
  detail.id = 'say';
  detail.setAttribute('role', 'status');
  if (detail.parentNode !== record.row) record.row.append(detail);
  if (!content.isEqualNode(detail.firstChild)) detail.replaceChildren(content);
  let controls = $('.day-controls');
  if (!controls) {
    controls = element('div');
    controls.className = 'day-controls';
    for (const step of [-1, 1]) {
      const move = element('button');
      move.onclick = () => {
        const days = rows.get(selected.id).days;
        const next = days.findIndex((d) => d.date === selected.date) + step;
        if (days[next]) select(selected.id, next, false);
      };
      controls.append(move);
    }
  }
  if (controls.parentNode !== record.row) record.row.append(controls);
  const [previous, next] = controls.children;
  setText(previous, t.previous);
  setText(next, t.next);
  previous.disabled = index === 0;
  next.disabled = index === record.days.length - 1;
}

function renderHistory(t, states) {
  const count = phone.matches ? 30 : 90;
  setText($('#period'), t.history(count));
  $('meta[name=description]').content = t.name + '. ' + t.history(count);
  $('#history-error').hidden = !!lastStatus;
  $('#history').hidden = !lastStatus;
  $('#instruction').hidden = !lastStatus;
  if (!lastStatus) return;
  const firstDay = (Math.floor(now / DAY) - count + 1) * DAY;
  const start = lastStatus.start;
  const since = lastStatus.earlier ? t.earlier : t.measured;
  const measured = start > firstDay ? since(dateLabel(start, lang, true)) + ' ' : '';
  setText($('#instruction'), measured + t.select);
  setText($('#ago'), t.ago(count));
  const shown = new Set();
  const rebuild = rows.get(ids[0])?.buttons.length !== count;
  const focused = rebuild && document.activeElement.closest('.row')?.id;
  if (rebuild) setupRows(count);
  document.querySelectorAll('#rows h3').forEach((el, i) => setText(el, regionName(i, lang)));
  for (const id of ids) {
    const record = rows.get(id);
    const history = historyFor(id, lastStatus, notices ?? [], now, count);
    const { days } = history;
    record.days = days;
    const name = itemName(id, lang);
    record.name = regionName(regionOf(id), lang) + ' ' + name;
    const state = states[id];
    record.label.replaceChildren(name);
    if (state !== 'up') {
      const badge = element('span', t[state]);
      badge.dataset.state = state;
      record.label.append(badge);
    }
    record.bars.setAttribute('aria-label', record.name);
    renderTotal(record, history, t);
    days.forEach(({ date, state, unchecked }, i) => {
      shown.add(state);
      if (unchecked) shown.add(unchecked);
      const button = record.buttons[i];
      const description = unchecked ? t[state] + ', ' + t[unchecked].toLowerCase() : t[state];
      const label = dateLabel(date, lang) + ' UTC: ' + description;
      const classes = unchecked ? state + ' ' + unchecked : state;
      if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
      if (button.className !== classes) button.className = classes;
      if (!button.hasAttribute('aria-pressed')) button.setAttribute('aria-pressed', 'false');
    });
  }
  renderLegend(t, shown);
  renderDetail(t);
  if (focused)
    rows.get(focused).bars.querySelector('[tabindex="0"]').focus({ preventScroll: true });
}

function render() {
  const t = copy[lang];
  const result = current(status, notices, now, noticesLoadedAt);
  renderHeader(result, t);
  renderNotices(result, t);
  renderHistory(t, result.states);
}

function language(next) {
  lang = next;
  const url = new URL(location.href);
  url.searchParams.set('lang', lang);
  history.replaceState(null, '', url);
  const t = copy[lang];
  document.documentElement.lang = lang;
  document.body.className = lang;
  document.title = t.name;
  for (const el of document.querySelectorAll('[data-t]')) setText(el, t[el.dataset.t]);
  for (const button of document.querySelectorAll('.lang button'))
    button.setAttribute('aria-pressed', button.lang === lang);
}

function renderLegend(t, shown) {
  $('#key').replaceChildren(
    ...['up', 'short', 'down', 'planned', 'gap', 'unknown', 'none']
      .filter((state) => shown.has(state))
      .map((state) => {
        const entry = element('span', state === 'short' ? t.shortKey : t[state]);
        const swatch = element('i');
        swatch.className = state;
        entry.prepend(swatch);
        return entry;
      }),
  );
}

async function load(url, signal) {
  const response = await fetch(url, {
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    signal,
  });
  if (!response.ok) throw new Error(String(response.status));
  return { data: await response.json(), headers: response.headers };
}

let boundaryTimer;
function scheduleBoundary() {
  clearTimeout(boundaryTimer);
  const boundaries = (notices ?? []).flatMap((n) => [n.start, n.end]);
  if (lastStatus) boundaries.push(lastStatus.checked + MAX_AGE + 1);
  if (noticesLoadedAt !== null) boundaries.push(noticesLoadedAt + MAX_AGE + 1);
  boundaries.push((Math.floor(now / DAY) + 1) * DAY);
  const delay = Math.min(...boundaries.filter((time) => time > now)) - now;
  if (delay > 70000) return;
  const before = performance.now();
  boundaryTimer = setTimeout(() => {
    now += Math.max(delay, performance.now() - before);
    render();
    scheduleBoundary();
  }, Math.ceil(delay));
}

let pending;
async function refresh() {
  pending?.abort();
  const controller = new AbortController();
  pending = controller;
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]);
  const [feed, updates] = await Promise.allSettled([
    load($('meta[name=status]').content, signal),
    load('./notices.json', signal),
  ]);
  if (controller !== pending) return;
  now = feed.value ? serverTime(feed.value.headers, Date.now()) : Date.now();
  status = parseStatus(feed.value?.data);
  if (status) lastStatus = status;
  const list = updates.value?.data;
  const parsed = Array.isArray(list) ? list.map(parseNotice) : null;
  noticeError = !parsed || parsed.includes(null);
  if (!noticeError) {
    notices = parsed;
    noticesLoadedAt = now;
  }
  render();
  scheduleBoundary();
}

language(lang);
phone.addEventListener('change', render);
for (const button of document.querySelectorAll('.lang button'))
  button.onclick = () => {
    language(button.lang);
    render();
  };
refresh();
setInterval(refresh, 60000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refresh();
});
