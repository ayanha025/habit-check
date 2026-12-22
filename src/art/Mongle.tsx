import type { CSSProperties } from 'react';
import { CHARACTERS, type CharacterKind } from '../domain/character';
import type { Stage } from '../domain/stage';
import { ART_BOX, BODY, FACES, SPROUTS, type Part } from './paths';

export type MongleFace = 'basic' | 'happy' | 'rest' | 'surprised' | 'none';

export interface MongleProps {
  kind: CharacterKind;
  /** 0 = 새싹 없음 */
  stage?: Stage;
  face?: MongleFace;
  shadow?: boolean;
  /** 너비(px). 높이는 비율대로 */
  size?: number;
  /** 주면 그림으로 읽는다. 없으면 장식 */
  label?: string;
  style?: CSSProperties;
  className?: string;
  /** 다른 svg 안에 넣을 때 자리 */
  x?: number;
  y?: number;
}

export function partTransform(p: Part, dx = 0, dy = 0) {
  return `translate(${p.x + dx} ${p.y + dy})${p.rot ? ` rotate(${-p.rot})` : ''}`;
}

function P({ p, fill, dx = 0, dy = 0, part }: { p: Part; fill?: string; dx?: number; dy?: number; part: string }) {
  return (
    <path
      data-part={part}
      d={p.d}
      fillRule={p.rule}
      transform={partTransform(p, dx, dy)}
      fill={fill ?? p.fill ?? 'none'}
      stroke={p.stroke ?? undefined}
      strokeWidth={p.sw || undefined}
      strokeLinecap="round"
      opacity={p.opacity}
    />
  );
}

export function Mongle({ kind, stage = 1, face = 'basic', shadow = true, size = 120, label, style, className, x, y }: MongleProps) {
  const art = BODY[kind];
  const color = CHARACTERS[kind].color;
  const eye = art.face[0];
  const sprout = stage > 0 && face !== 'none' ? SPROUTS[stage - 1] : [];
  const faceParts = face === 'basic' ? art.face : face === 'none' ? [] : FACES[face];
  const fx = face === 'basic' ? 0 : eye.x;
  const fy = face === 'basic' ? 0 : eye.y;
  // 얼굴 없는 몸만 그릴 때는 몸 둘레에 맞춰 잘라 작게 써도 꽉 차게 한다
  const b = face === 'none' && !shadow ? art.body : null;
  const viewBox = b ? `${b.x} ${b.y} ${b.w} ${b.h}` : `0 0 ${ART_BOX.width} ${ART_BOX.height}`;
  const ratio = b ? b.h / b.w : ART_BOX.height / ART_BOX.width;
  return (
    <svg
      viewBox={viewBox}
      x={x}
      y={y}
      width={size}
      height={Math.round(size * ratio)}
      className={className}
      style={style}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {shadow && <P p={art.shadow} part="shadow" />}
      <P p={art.body} fill={color} part="body" />
      {faceParts.map((p, i) => (
        <P key={`f${i}`} p={p} dx={fx} dy={fy} part="face" />
      ))}
      {sprout.map((p, i) => (
        <P key={`s${i}`} p={p} dx={art.stemBase.x} dy={art.stemBase.y} part="sprout" />
      ))}
    </svg>
  );
}
