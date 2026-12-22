import { describe, expect, it } from 'vitest';
import { daysLabel, metaText } from './daysLabel';

describe('daysLabel', () => {
  it('매일 · 평일 · 주말 · 그 밖', () => {
    expect(daysLabel([0, 1, 2, 3, 4, 5, 6])).toBe('매일');
    expect(daysLabel([1, 2, 3, 4, 5])).toBe('월–금만');
    expect(daysLabel([0, 6])).toBe('주말만');
    expect(daysLabel([1, 3, 5])).toBe('월 · 수 · 금');
  });

  it('목표 줄 글: 매일이면 요일 말을 뺀다', () => {
    expect(metaText(9, [0, 1, 2, 3, 4, 5, 6], true)).toBe('9일 연속 완료 · 링크 1개');
    expect(metaText(10, [1, 2, 3, 4, 5], false)).toBe('10일 연속 완료 · 월–금만');
    expect(metaText(3, [0, 1, 2, 3, 4, 5, 6], false)).toBe('3일 연속 완료');
  });
});
