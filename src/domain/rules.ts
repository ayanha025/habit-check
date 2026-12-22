import { addDays, dayOfWeek, eachDay } from './dates';
import { checkKey, type Check, type Goal } from './types';

export type CheckIndex = ReadonlySet<string>;
export type Count = { done: number; total: number };

export const indexChecks = (checks: Check[]): CheckIndex => new Set(checks.map((c) => checkKey(c.goalId, c.date)));
const done = (idx: CheckIndex, goal: Goal, date: string) => idx.has(checkKey(goal.id, date));

export function isScheduled(goal: Goal, date: string): boolean {
  return date >= goal.createdAt && goal.days.includes(dayOfWeek(date));
}

/** 내일부터 7일 안에서 목표가 하나라도 있는 첫날 */
export function nextScheduledDay(goals: Goal[], today: string): string | null {
  return eachDay(addDays(today, 1), addDays(today, 7)).find((d) => goals.some((g) => isScheduled(g, d))) ?? null;
}

/** 오늘이 해야 하는 날인데 아직 안 했으면 어제부터 센다 */
function streakFrom(today: string, isDayCounted: (d: string) => boolean | null, earliest: string): number {
  let n = 0;
  let d = today;
  if (isDayCounted(d) === false) d = addDays(d, -1);
  for (; d >= earliest; d = addDays(d, -1)) {
    const r = isDayCounted(d);
    if (r === null) continue; // 셀 날이 아님(쉬는 날)
    if (!r) break;
    n++;
  }
  return n;
}

export function currentStreak(goal: Goal, idx: CheckIndex, today: string): number {
  return streakFrom(today, (d) => (isScheduled(goal, d) ? done(idx, goal, d) : null), goal.createdAt);
}

export function dayProgress(goals: Goal[], idx: CheckIndex, date: string): Count {
  const due = goals.filter((g) => isScheduled(g, date));
  return { done: due.filter((g) => done(idx, g, date)).length, total: due.length };
}

export function allDoneStreak(goals: Goal[], idx: CheckIndex, today: string): number {
  if (goals.length === 0) return 0;
  const earliest = goals.map((g) => g.createdAt).sort()[0];
  return streakFrom(
    today,
    (d) => {
      const p = dayProgress(goals, idx, d);
      return p.total === 0 ? null : p.done === p.total;
    },
    earliest,
  );
}

export function longestStreak(goal: Goal, idx: CheckIndex, from: string, to: string): number {
  let best = 0;
  let run = 0;
  for (const d of eachDay(from, to)) {
    if (!isScheduled(goal, d)) continue;
    run = done(idx, goal, d) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** 기간(오늘까지) 달성 수. 오늘은 완료한 것만 넣는다 */
export function rangeStats(goals: Goal[], idx: CheckIndex, from: string, to: string, today: string): { perGoal: Map<string, Count>; total: Count } {
  const perGoal = new Map<string, Count>();
  const total: Count = { done: 0, total: 0 };
  const end = to < today ? to : today;
  for (const g of goals) {
    const count: Count = { done: 0, total: 0 };
    for (const d of eachDay(from, end)) {
      if (!isScheduled(g, d)) continue;
      const ok = done(idx, g, d);
      if (d === today && !ok) continue;
      count.total++;
      if (ok) count.done++;
    }
    perGoal.set(g.id, count);
    total.done += count.done;
    total.total += count.total;
  }
  return { perGoal, total };
}

export function longestAllDoneStreak(goals: Goal[], idx: CheckIndex, from: string, to: string): number {
  let best = 0;
  let run = 0;
  for (const d of eachDay(from, to)) {
    const p = dayProgress(goals, idx, d);
    if (p.total === 0) continue;
    run = p.done === p.total ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
