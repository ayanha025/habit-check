import { describe, it, expect } from 'vitest';
import { addDays, dayOfWeek, eachDay, monthRange, todayString } from './dates';

describe('habit dates', () => {
  it('addDays · dayOfWeek', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(dayOfWeek('2026-12-15')).toBe(2);
  });
  it('eachDay 는 양 끝 포함', () => {
    expect(eachDay('2026-12-30', '2027-01-01')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
    expect(eachDay('2026-12-02', '2026-12-01')).toEqual([]);
  });
  it('monthRange', () => {
    expect(monthRange('2026-02')).toEqual({ from: '2026-02-01', to: '2026-02-28' });
    expect(monthRange('2024-02')).toEqual({ from: '2024-02-01', to: '2024-02-29' });
  });
  it('todayString 은 이 기기 시간대', () => {
    expect(todayString(new Date(2026, 0, 1, 0, 1))).toBe('2026-01-01');
  });
});
