// apps/habit/src/photo/resize.test.ts
import { describe, it, expect } from 'vitest';
import { fitSize } from './resize';

describe('fitSize', () => {
  it('긴 변을 1280 에 맞추고 비율을 지킨다', () => {
    expect(fitSize(4032, 3024)).toEqual({ width: 1280, height: 960 });
    expect(fitSize(1170, 2532)).toEqual({ width: 591, height: 1280 });
  });
  it('작으면 그대로', () => {
    expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 });
  });
});
