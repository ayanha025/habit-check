import { STAGES, type Stage } from '../domain/stage';
import { SPROUTS, type Part } from './paths';
import { partTransform } from './Mongle';

const MARGIN = 2;

/** 부품 하나가 차지하는 둘레(기울인 타원이면 기울인 만큼). 선은 굵기의 절반을 더한다 */
function partBounds(p: Part) {
  const th = (-(p.rot ?? 0) * Math.PI) / 180;
  const cos = Math.cos(th);
  const sin = Math.sin(th);
  const half = (p.stroke ? p.sw : 0) / 2;
  if (p.fill && !p.stroke) {
    const a = p.w / 2;
    const b = p.h / 2;
    const ex = Math.sqrt(a * a * cos * cos + b * b * sin * sin);
    const ey = Math.sqrt(a * a * sin * sin + b * b * cos * cos);
    const cx = p.x + a * cos - b * sin;
    const cy = p.y + a * sin + b * cos;
    return { x0: cx - ex, y0: cy - ey, x1: cx + ex, y1: cy + ey };
  }
  const xs = [0, p.w, 0, p.w].map((x, i) => p.x + x * cos - [0, 0, p.h, p.h][i] * sin);
  const ys = [0, p.w, 0, p.w].map((x, i) => p.y + x * sin + [0, 0, p.h, p.h][i] * cos);
  return { x0: Math.min(...xs) - half, y0: Math.min(...ys) - half, x1: Math.max(...xs) + half, y1: Math.max(...ys) + half };
}

/** 그 단계 새싹의 둘레를 정사각으로 잡아, 단계마다 자기 칸을 꽉 채운다 */
const BOXES = SPROUTS.map((parts) => {
  const b = parts.map(partBounds);
  const x0 = Math.min(...b.map((v) => v.x0)) - MARGIN;
  const y0 = Math.min(...b.map((v) => v.y0)) - MARGIN;
  const x1 = Math.max(...b.map((v) => v.x1)) + MARGIN;
  const y1 = Math.max(...b.map((v) => v.y1)) + MARGIN;
  const side = Math.max(x1 - x0, y1 - y0);
  return { x: (x0 + x1) / 2 - side / 2, y: (y0 + y1) / 2 - side / 2, side };
});

export function StageIcon({ stage, size = 28, decorative = false }: { stage: Exclude<Stage, 0>; size?: number; decorative?: boolean }) {
  const name = STAGES[stage - 1].name;
  const box = BOXES[stage - 1];
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.side} ${box.side}`}
      width={size}
      height={size}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name })}
    >
      {SPROUTS[stage - 1].map((p, i) => (
        <path
          key={i}
          d={p.d}
          fillRule={p.rule}
          transform={partTransform(p)}
          fill={p.fill ?? 'none'}
          stroke={p.stroke ?? undefined}
          strokeWidth={p.sw ? Math.max(p.sw, 1.5) : undefined}
          strokeLinecap="round"
          opacity={p.opacity}
        />
      ))}
    </svg>
  );
}
