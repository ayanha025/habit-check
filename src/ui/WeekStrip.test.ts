import { describe, expect, it } from 'vitest';
import { weekDays } from './WeekStrip';

describe('weekDays', () => {
  it('보통은 일~토', () => {
    const d = weekDays('2026-12-15');
    expect([d[0], d[6]]).toEqual(['2026-12-13', '2026-12-19']);
  });
  it('토요일이면 월~일로 밀어 오늘 오른쪽에 하루를 남긴다', () => {
    const d = weekDays('2026-12-19');
    expect([d[0], d[5], d[6]]).toEqual(['2026-12-14', '2026-12-19', '2026-12-20']);
  });
});
