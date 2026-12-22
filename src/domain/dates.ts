const pad = (n: number) => String(n).padStart(2, '0');
const toUTC = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const fromUTC = (t: Date) => `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;

export function addDays(date: string, days: number): string {
  const t = toUTC(date);
  t.setUTCDate(t.getUTCDate() + days);
  return fromUTC(t);
}
/** 0=일 ~ 6=토 */
export const dayOfWeek = (date: string) => toUTC(date).getUTCDay();
export const todayString = (now: Date = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

/** from ~ to (양 끝 포함) */
export function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/** 'YYYY-MM' 의 첫날 · 끝날 */
export function monthRange(month: string): { from: string; to: string } {
  const [y, m] = month.split('-').map(Number);
  return { from: `${month}-01`, to: fromUTC(new Date(Date.UTC(y, m, 0))) };
}
