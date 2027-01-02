import { DAY, groups, regionKeys } from './status.js';

export const copy = {
  en: {
    name: 'Alpacon status',
    upTitle: 'Alpacon is up and running',
    plannedTitle: 'Planned maintenance in progress',
    partialTitle: "We can't check part of Alpacon right now",
    unknownTitle: "We can't check Alpacon right now",
    unknownLine: "We can't load our checks, so we don't know Alpacon's current state.",
    rest: 'Everything else is working.',
    checked: 'Last checked',
    history: (days) => 'Last ' + days + ' days',
    ago: (days) => days + ' days ago',
    today: 'Today',
    short: 'Short outage',
    shortKey: 'Short outage (under 30 min)',
    underMinute: ' (under a minute)',
    inProgress: 'In progress',
    upcoming: 'Upcoming',
    since: (time) => 'Since ' + time,
    minutes: (m) => (m === 'less' ? 'Less than 1 min' : m + ' min'),
    historyError: "We can't load the history right now.",
    select: 'Select a day to see what happened.',
    footer: 'Your servers keep running, even when Alpacon is down',
    help: "When the service is back, the agent on each server reconnects on its own. New sessions, commands and approvals wait until then. If it's urgent, use direct SSH or your cloud provider's console, if you kept them.",
    regions: {
      us1: 'United States (US1)',
      ap1: 'Asia Pacific (AP1)',
      shared: 'Shared services',
    },
    items: [
      'API',
      'Commands',
      'Terminal, files and tunnels',
      'Console',
      'AI services',
      'Installs and updates',
      'Documentation',
      'Website',
    ],
    sessions: 'server connections',
    several: 'several services',
    multiple: "Part of Alpacon isn't working",
    up: 'Working',
    down: 'Outage',
    planned: 'Planned maintenance',
    plannedTotal: (duration) => 'Planned: ' + duration,
    unknown: 'Not checked',
    gap: 'Partly not checked',
    less: 'Less than 1 min down',
    none: 'Not measured',
    outageSome: 'Partial outage',
    ongoing: 'Ongoing outage',
    previous: 'Previous day',
    next: 'Next day',
    noticeError: "We can't load maintenance and outage notices right now.",
    lastLoaded: (time) => 'Last loaded ' + time + '.',
    measured: (date) => 'Measured since ' + date + '.',
    earlier: (date) =>
      'Before ' + date + ', we checked only five of these services, about every 10 minutes.',
    from: 'We check from the United States, so a short outage may not have reached other places.',
    zero: 'No downtime',
    duration: (m) => m + ' min down',
    missing: (m) => m + ' min not checked',
    explanation: "We couldn't check during this time, so we don't know whether it was working.",
  },
  ko: {
    name: 'Alpacon 서비스 상태',
    upTitle: 'Alpacon은 정상입니다',
    plannedTitle: '예정된 점검을 진행하고 있습니다',
    partialTitle: '일부 상태를 확인하지 못하고 있습니다',
    unknownTitle: '지금 상태를 확인하지 못하고 있습니다',
    unknownLine: '확인 결과를 불러오지 못해 Alpacon의 지금 상태를 알 수 없습니다.',
    rest: '다른 기능은 정상입니다.',
    checked: '마지막 확인',
    history: (days) => '최근 ' + days + '일',
    ago: (days) => days + '일 전',
    today: '오늘',
    short: '짧은 장애',
    shortKey: '짧은 장애(30분 미만)',
    underMinute: '(1분 미만)',
    inProgress: '진행 중',
    upcoming: '예정',
    since: (time) => time + '부터',
    minutes: (m) => (m === 'less' ? '1분 미만' : m + '분'),
    historyError: '지금은 기록을 불러올 수 없습니다.',
    select: '날짜를 누르면 그날의 기록을 볼 수 있습니다.',
    footer: 'Alpacon이 멈춰도 고객님의 서버는 멈추지 않습니다',
    help: '서비스가 복구되면 서버의 에이전트가 자동으로 다시 연결합니다. 새 세션과 명령, 승인은 복구된 뒤에 처리됩니다. 급할 때는 따로 남겨 둔 SSH나 클라우드 콘솔로 접속하세요.',
    regions: {
      us1: '미국(US1)',
      ap1: '아시아 태평양(AP1)',
      shared: '공통 서비스',
    },
    items: [
      'API',
      '명령 실행',
      '웹 터미널·파일 전송·터널',
      '콘솔',
      'AI 서비스',
      '설치·업데이트',
      '문서',
      '홈페이지',
    ],
    sessions: '서버 연결',
    several: '여러 기능',
    multiple: '일부 기능에 문제가 있습니다',
    up: '정상',
    down: '장애',
    planned: '예정된 점검',
    plannedTotal: (duration) => '점검: ' + duration,
    unknown: '확인 못 함',
    gap: '일부 확인 못 함',
    less: '1분 미만 중단',
    none: '측정 전',
    outageSome: '일부 장애',
    ongoing: '진행 중인 장애',
    previous: '이전 날짜',
    next: '다음 날짜',
    noticeError: '지금은 점검과 장애 공지를 불러올 수 없습니다.',
    lastLoaded: (time) => '마지막으로 불러온 시각은 ' + time + '입니다.',
    measured: (date) => date + '부터 측정했습니다.',
    earlier: (date) => date + ' 전에는 일부 서비스만 10분 정도마다 확인했습니다.',
    note: '공지는 영어로 제공하며, 시각은 UTC입니다.',
    from: '확인은 미국에서 합니다. 짧은 장애는 다른 나라에는 없었을 수 있습니다.',
    zero: '중단 없음',
    duration: (m) => m + '분 중단',
    missing: (m) => m + '분 확인 못 함',
    explanation:
      '이 시간에는 저희가 상태를 확인하지 못했습니다. 정상이었는지 장애였는지 알 수 없습니다.',
  },
};

export const regionOf = (id) => groups.findIndex((group) => group.includes(id));
export const regionName = (region, lang) => copy[lang].regions[regionKeys[region]];
export function itemName(id, lang, sentence = false) {
  const region = regionOf(id);
  const t = copy[lang];
  const index = groups[region].indexOf(id) + (region === 2 ? 3 : 0);
  if (sentence && index === 2) return t.sessions;
  const name = t.items[index];
  return sentence && lang === 'en' && index !== 0 && id !== 'ai' ? name.toLowerCase() : name;
}
export function outageSubject(down, lang) {
  const t = copy[lang];
  const region = regionOf(down[0]);
  const names = down.map((id) => itemName(id, lang, true));
  const subject = names.length > 2 ? t.several : names.join(lang === 'en' ? ' and ' : ', ');
  if (region === 2) return subject;
  if (lang === 'en') return subject + ' in ' + regionName(region, lang);
  const wordJoiner = String.fromCodePoint(0x2060);
  return regionName(region, lang) + wordJoiner + '의 ' + subject;
}
export function heading({ title, down, generic, noticeTitle }, lang) {
  const t = copy[lang];
  if (title !== 'down') return t[title + 'Title'];
  if (noticeTitle && lang === 'en') return noticeTitle;
  if (generic || new Set(down.map(regionOf)).size > 1) return t.multiple;
  const subject = outageSubject(down, lang);
  return lang === 'en' ? 'Outage: ' + subject : subject + '에 장애가 발생했습니다';
}
export function dateLabel(ms, lang, year = false) {
  const d = new Date(ms);
  if (lang === 'ko')
    return (
      (year ? d.getUTCFullYear() + '년 ' : '') +
      (d.getUTCMonth() + 1) +
      '월 ' +
      d.getUTCDate() +
      '일'
    );
  return d.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'long',
    day: 'numeric',
    year: year ? 'numeric' : undefined,
  });
}
export const clock = (ms) => new Date(ms).toISOString().slice(11, 16);

export function dateTime(ms, lang, year = true) {
  return (
    dateLabel(ms, lang, year && lang === 'en') + (lang === 'ko' ? ' ' : ', ') + clock(ms) + ' UTC'
  );
}

export function maintenanceTitle({ components }) {
  return [
    ...new Set(
      components.map((id) =>
        regionOf(id) === 2 ? itemName(id, 'en') : regionName(regionOf(id), 'en'),
      ),
    ),
  ].join(', ');
}

export function interval(start, end, lang) {
  const first = clock(start);
  const last = end > start && end % DAY === 0 ? '24:00' : clock(end);
  return first === last ? first + copy[lang].underMinute : first + '–' + last;
}

export function maintenanceTime({ start, end }, lang) {
  const separator = lang === 'ko' ? ' ' : ', ';
  const day = dateLabel(start, lang) + separator;
  if (Math.floor(start / DAY) === Math.floor(end / DAY))
    return day + interval(start, end, lang) + ' UTC';
  return day + clock(start) + '–' + dateTime(end, lang, false);
}
