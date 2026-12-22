export type PilePoint<T> = { item: T; x: number; y: number; r: number; rot: number };

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 바닥(y=0) 위로 하나씩 떨어뜨려 쌓는다. 원으로 부딪힘을 계산하고(겹치지 않음), 떨어뜨릴 자리는 여러 곳을 시험해 가장 낮은 곳을 고른다.
 * y 는 원 중심(음수 = 바닥 위). maxHeight 를 넘으면 반지름을 줄여 다시 쌓고, 끝내 안 들어가면 마지막 배치를 돌려준다.
 */
export function layoutPile<T>(items: T[], opt: { width: number; radius: number; seed: number; maxHeight?: number }): PilePoint<T>[] {
  let r = opt.radius;
  let placed: PilePoint<T>[] = [];
  for (let tries = 0; tries < 8; tries++) {
    const rand = rng(opt.seed);
    placed = [];
    const restY = (x: number) => {
      let y = -r;
      for (const p of placed) {
        const dx = Math.abs(x - p.x);
        if (dx < 2 * r) y = Math.min(y, p.y - Math.sqrt(4 * r * r - dx * dx));
      }
      return y;
    };
    for (const item of items) {
      let bestX = r;
      let bestY = -Infinity;
      for (let k = 0; k < 24; k++) {
        const x = r + rand() * (opt.width - 2 * r);
        const y = restY(x);
        if (y > bestY) {
          bestY = y;
          bestX = x;
        }
      }
      placed.push({ item, x: bestX, y: bestY, r, rot: (rand() - 0.5) * 50 });
    }
    const top = placed.length ? Math.min(...placed.map((p) => p.y - p.r)) : 0;
    if (!opt.maxHeight || -top <= opt.maxHeight) return placed;
    r *= 0.85;
  }
  return placed; // 끝내 안 들어가도 마지막 배치를 그대로 쓴다
}
