import { describe, it, expect } from 'vitest';
import { dayOfWeek } from './dates';
import type { Check, Goal } from './types';
import { allDoneStreak, currentStreak, dayProgress, indexChecks, isScheduled, longestAllDoneStreak, longestStreak, rangeStats } from './rules';

const g = (over: Partial<Goal> = {}): Goal => ({ id: 'a', name: 'A', character: 'drop', days: [0, 1, 2, 3, 4, 5, 6], photoRequired: false, order: 0, createdAt: '2026-12-01', ...over });
const c = (goalId: string, ...dates: string[]): Check[] => dates.map((date) => ({ goalId, date, checkedAt: `${date}T21:00:00.000Z` }));
const days = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `2026-12-${String(from + i).padStart(2, '0')}`);

const daily = g({ id: 'daily' });
const weekday = g({ id: 'job', days: [1, 2, 3, 4, 5] }); // 2026-12-12(토) · 13(일) 쉼

describe('isScheduled', () => {
  it('요일과 만든 날을 본다', () => {
    expect(isScheduled(weekday, '2026-12-13')).toBe(false); // 일
    expect(isScheduled(weekday, '2026-12-14')).toBe(true); // 월
    expect(isScheduled(daily, '2026-11-30')).toBe(false); // 만들기 전
  });
});

describe('currentStreak', () => {
  it('오늘 완료면 오늘부터 센다', () => {
    const idx = indexChecks(c('daily', ...days(10, 15)));
    expect(currentStreak(daily, idx, '2026-12-15')).toBe(6);
  });
  it('오늘 아직 미완료면 어제부터 센다(끊기지 않음)', () => {
    const idx = indexChecks(c('daily', ...days(10, 14)));
    expect(currentStreak(daily, idx, '2026-12-15')).toBe(5);
  });
  it('어제 빠뜨렸으면 0', () => {
    const idx = indexChecks(c('daily', ...days(10, 13)));
    expect(currentStreak(daily, idx, '2026-12-15')).toBe(0);
  });
  it('쉬는 날은 건너뛴다', () => {
    // 금 11, 월 14, 화 15 완료 — 토 12 · 일 13 은 쉬는 날
    const idx = indexChecks(c('job', '2026-12-10', '2026-12-11', '2026-12-14', '2026-12-15'));
    expect(currentStreak(weekday, idx, '2026-12-15')).toBe(4);
  });
  it('만든 날 전으로는 가지 않는다', () => {
    const idx = indexChecks(c('daily', ...days(1, 3)));
    expect(currentStreak(daily, idx, '2026-12-03')).toBe(3);
  });
});

describe('currentStreak 가장자리', () => {
  it('오늘 만든 목표를 아직 안 했으면 0', () => {
    expect(currentStreak(g({ createdAt: '2026-12-15' }), indexChecks([]), '2026-12-15')).toBe(0);
  });
  it('요일이 하나도 없으면 0', () => {
    expect(currentStreak(g({ days: [] }), indexChecks(c('a', ...days(10, 15))), '2026-12-15')).toBe(0);
  });
});

describe('longestStreak', () => {
  it('기간 안 가장 긴 이어짐', () => {
    const idx = indexChecks(c('daily', ...days(1, 3), ...days(5, 9)));
    expect(longestStreak(daily, idx, '2026-12-01', '2026-12-15')).toBe(5);
  });
});

describe('dayProgress', () => {
  it('그날 해야 하는 목표 중 몇 개 했나', () => {
    const idx = indexChecks([...c('daily', '2026-12-13', '2026-12-14'), ...c('job', '2026-12-14')]);
    expect(dayProgress([daily, weekday], idx, '2026-12-13')).toEqual({ done: 1, total: 1 }); // 일요일: job 쉼
    expect(dayProgress([daily, weekday], idx, '2026-12-14')).toEqual({ done: 2, total: 2 });
  });
});

describe('allDoneStreak', () => {
  it('모든 목표를 해낸 날이 이어진 수(쉬는 목표는 빼고)', () => {
    const idx = indexChecks([...c('daily', ...days(11, 14)), ...c('job', '2026-12-11', '2026-12-14')]);
    // 11 금(둘 다) · 12 토(daily) · 13 일(daily) · 14 월(둘 다) · 15 오늘 미완료 → 4
    expect(allDoneStreak([daily, weekday], idx, '2026-12-15')).toBe(4);
  });
});

describe('allDoneStreak 만든 날이 다른 목표', () => {
  it('늦게 만든 목표는 만들기 전 날에 영향이 없다', () => {
    const a = g({ id: 'a', createdAt: '2026-12-01' });
    const b = g({ id: 'b', createdAt: '2026-12-10' });
    const idx = indexChecks([...c('a', ...days(1, 14)), ...c('b', ...days(10, 14))]);
    expect(allDoneStreak([a, b], idx, '2026-12-15')).toBe(14);
  });
});

describe('rangeStats', () => {
  it('오늘 미완료는 분모에서 뺀다', () => {
    const idx = indexChecks([...c('daily', ...days(1, 14)), ...c('job', ...days(1, 11).filter((d) => ![0, 6].includes(dayOfWeek(d))))]);
    const s = rangeStats([daily, weekday], idx, '2026-12-01', '2026-12-31', '2026-12-15');
    // daily: 1~14 해야 14, 완료 14 (15 미완료 빠짐). job: 1~14 중 평일 10일(1·2·3·4·7·8·9·10·11·14), 완료 9
    expect(s.perGoal.get('daily')).toEqual({ done: 14, total: 14 });
    expect(s.perGoal.get('job')).toEqual({ done: 9, total: 10 });
    expect(s.total).toEqual({ done: 23, total: 24 });
  });
  it('오늘 완료면 분모 · 분자에 넣는다', () => {
    const idx = indexChecks(c('daily', '2026-12-15'));
    expect(rangeStats([daily], idx, '2026-12-15', '2026-12-15', '2026-12-15').total).toEqual({ done: 1, total: 1 });
  });
  it('기간이 전부 미래면 0', () => {
    const s = rangeStats([daily], indexChecks([]), '2026-12-20', '2026-12-31', '2026-12-15');
    expect(s.total).toEqual({ done: 0, total: 0 });
    expect(s.perGoal.get('daily')).toEqual({ done: 0, total: 0 });
  });
});

describe('longestAllDoneStreak', () => {
  it('모든 목표를 완료한 날이 이어진 가장 긴 수(쉬는 날은 건너뜀)', () => {
    const g = { id: 'a', name: 'a', character: 'drop' as const, days: [1, 2, 3, 4, 5], photoRequired: false, order: 0, createdAt: '2026-12-01' };
    // 12-01 화 ~ 12-05 토. 화 수 목 완료, 금 안 함
    const idx = new Set(['a|2026-12-01', 'a|2026-12-02', 'a|2026-12-03']);
    expect(longestAllDoneStreak([g], idx, '2026-12-01', '2026-12-05')).toBe(3);
  });
});
