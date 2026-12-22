import { describe, expect, it } from 'vitest';
import { layoutPile } from './pile';

describe('layoutPile', () => {
  const items = Array.from({ length: 40 }, (_, i) => ({ key: String(i) }));
  it('같은 씨앗이면 같은 자리', () => {
    expect(layoutPile(items, { width: 360, radius: 22, seed: 7 })).toEqual(layoutPile(items, { width: 360, radius: 22, seed: 7 }));
  });
  it('서로 겹치지 않고 바닥(0) 위에 쌓인다', () => {
    const ps = layoutPile(items, { width: 360, radius: 22, seed: 3 });
    for (const p of ps) expect(p.y).toBeLessThanOrEqual(-22 + 1e-6);
    for (let i = 0; i < ps.length; i++)
      for (let j = i + 1; j < ps.length; j++) expect(Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y)).toBeGreaterThanOrEqual(44 - 1e-6);
  });
  it('개수가 많으면 반지름을 줄여 높이 안에 들게 한다', () => {
    const many = Array.from({ length: 300 }, (_, i) => ({ key: String(i) }));
    const ps = layoutPile(many, { width: 360, radius: 22, seed: 1, maxHeight: 260 });
    const top = Math.min(...ps.map((p) => p.y - p.r));
    expect(top).toBeGreaterThanOrEqual(-260);
  });
  it('끝내 높이에 안 들어도 모두 돌려준다', () => {
    const huge = Array.from({ length: 400 }, (_, i) => ({ key: String(i) }));
    expect(layoutPile(huge, { width: 100, radius: 22, seed: 1, maxHeight: 10 })).toHaveLength(400);
  });
});
