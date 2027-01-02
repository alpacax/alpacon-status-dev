export function serverTime(headers, localTime) {
  const date = Date.parse(headers.get('Date'));
  const age = headers.get('Age') ?? '0';
  const time = date + Number(age) * 1000;
  return /^\d+$/.test(age) && Number.isFinite(new Date(time).getTime()) ? time : localTime;
}
