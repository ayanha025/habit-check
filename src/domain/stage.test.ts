import { describe, expect, it } from 'vitest';
import { nextStage, stageOf, STAGES } from './stage';
import { totalDone } from './stage';

describe('stageOf', () => {
  it('0번은 아직 단계 없음, 1·10·30·100 에서 오른다', () => {
    expect(stageOf(0)).toBe(0);
    expect(stageOf(1)).toBe(1);
    expect(stageOf(9)).toBe(1);
    expect(stageOf(10)).toBe(2);
    expect(stageOf(29)).toBe(2);
    expect(stageOf(30)).toBe(3);
    expect(stageOf(100)).toBe(4);
    expect(stageOf(250)).toBe(4);
  });
  it('단계 이름', () => {
    expect(STAGES.map((s) => s.name)).toEqual(['새싹', '잎 셋', '꽃봉오리', '꽃']);
  });
});

describe('nextStage', () => {
  it('다음 단계와 남은 횟수', () => {
    expect(nextStage(10)).toEqual({ stage: 3, name: '꽃봉오리', left: 20 });
    expect(nextStage(0)).toEqual({ stage: 1, name: '새싹', left: 1 });
    expect(nextStage(100)).toBeNull();
  });
});

describe('totalDone', () => {
  it('그 목표의 체크 수', () => {
    const checks = [
      { goalId: 'a', date: '2026-12-01', checkedAt: '' },
      { goalId: 'a', date: '2026-12-02', checkedAt: '' },
      { goalId: 'b', date: '2026-12-02', checkedAt: '' },
    ];
    expect(totalDone(checks, 'a')).toBe(2);
  });
});
