// Figma 몽글이 보드(400:1326)에서 뽑은 그림 자료(12-18). 손으로 고치지 말고
// docs/superpowers/plans/2026-12-18-habit-app-screens.md Task 3 스크립트로 다시 뽑는다.
// 눈 · 볼 · 잎처럼 타원인 부품은 ell() 로 줄여 적는다.
import type { CharacterKind } from '../domain/character';

export type Part = {
  d: string;
  rule: 'evenodd' | 'nonzero';
  /** 그림판(120×144) 안 왼쪽 위 자리 */
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string | null;
  stroke: string | null;
  sw: number;
  /** Figma 회전(도, 반시계). (x, y) 를 축으로 돈다 */
  rot?: number;
  opacity?: number;
};
export type BodyArt = { shadow: Part; body: Part; face: Part[]; stemBase: { x: number; y: number } };

/** 그림판 크기(모든 몸 공통) */
export const ART_BOX = { width: 120, height: 144 };

const ellipseD = (w: number, h: number) => `M ${w} ${h / 2} A ${w / 2} ${h / 2} 0 1 1 0 ${h / 2} A ${w / 2} ${h / 2} 0 1 1 ${w} ${h / 2} Z`;
const ell = (x: number, y: number, w: number, h: number, fill: string, rot?: number): Part => ({ d: ellipseD(w, h), rule: 'nonzero', x, y, w, h, fill, stroke: null, sw: 0, rot });
const path = (x: number, y: number, w: number, h: number, d: string): Part => ({ d, rule: 'nonzero', x, y, w, h, fill: null, stroke: null, sw: 0 });
const line = (x: number, y: number, w: number, h: number, d: string, stroke: string, sw: number): Part => ({ d, rule: 'nonzero', x, y, w, h, fill: null, stroke, sw });

const INK = '#3e3431';
const CHEEK = '#f6afac';
const LEAF = '#e9c878';
const STEM = '#c9a45e';

/** 기본 얼굴: 왼쪽 흰자 왼쪽 위가 (44.16, eyeY) */
const basicFace = (eyeY: number): Part[] => [
  ell(44.16, eyeY, 12.48, 12.48, '#ffffff'),
  ell(48.12, eyeY + 3.6, 6.48, 6.48, INK),
  ell(63.36, eyeY, 12.48, 12.48, '#ffffff'),
  ell(67.32, eyeY + 3.6, 6.48, 6.48, INK),
  ell(51.6, eyeY + 10.8, 24, 19.68, CHEEK),
];

const shadow = (): Part => ({ ...ell(14.4, 132.6, 91.2, 10.8, '#6b7c8c'), opacity: 0.13 });

export const BODY: Record<CharacterKind, BodyArt> = {
  bean: {
    shadow: shadow(),
    body: path(25.9, 36, 68.19, 98.4, 'M 34.1 0 C 60.5 0 67.7 16.8 65.3 40.8 C 62.9 57.6 70.1 67.2 67.7 84 C 65.3 103.2 2.9 103.2 0.5 84 C -1.9 67.2 5.3 57.6 2.9 40.8 C 0.5 16.8 7.7 0 34.1 0 Z'),
    face: basicFace(60.96),
    stemBase: { x: 60, y: 38.4 },
  },
  mochi: {
    shadow: shadow(),
    body: path(9.6, 50.4, 100.8, 86.4, 'M 50.4 0 C 86.4 0 100.8 28.8 100.8 57.6 C 100.8 81.6 81.6 86.4 50.4 86.4 C 19.2 86.4 0 81.6 0 57.6 C 0 28.8 14.4 0 50.4 0 Z'),
    face: basicFace(75.36),
    stemBase: { x: 60, y: 52.8 },
  },
  bread: {
    shadow: shadow(),
    body: path(6, 57.42, 108, 79.38, 'M 54 0.18 C 94.8 -2.22 108 19.38 108 45.78 C 108 74.58 92.4 79.38 54 79.38 C 15.6 79.38 0 74.58 0 45.78 C 0 19.38 13.2 2.58 54 0.18 Z'),
    face: basicFace(82.56),
    stemBase: { x: 60, y: 60 },
  },
  star: {
    shadow: shadow(),
    body: path(8.4, 40.8, 103.2, 96, 'M 51.6 0 C 60 0 63.6 18 73.2 25.2 C 84 32.4 103.2 30 103.2 42 C 103.2 54 87.6 60 85.2 72 C 82.8 86.4 90 96 78 96 C 66 96 60 87.6 51.6 87.6 C 43.2 87.6 37.2 96 25.2 96 C 13.2 96 20.4 86.4 18 72 C 15.6 60 0 54 0 42 C 0 30 19.2 32.4 30 25.2 C 39.6 18 43.2 0 51.6 0 Z'),
    face: basicFace(75.36),
    stemBase: { x: 60, y: 43.2 },
  },
  drop: {
    shadow: shadow(),
    body: path(14.4, 38.4, 91.2, 98.4, 'M 45.6 0 C 60 19.2 91.2 40.8 91.2 64.8 C 91.2 88.8 72 98.4 45.6 98.4 C 19.2 98.4 0 88.8 0 64.8 C 0 40.8 31.2 19.2 45.6 0 Z'),
    face: basicFace(82.56),
    stemBase: { x: 60, y: 40.8 },
  },
  tteok: {
    shadow: shadow(),
    body: path(7, 76.62, 106, 60.18, 'M 53 0.18 C 89 -2.22 108.2 19.38 105.8 43.38 C 104.6 57.78 89 60.18 53 60.18 C 17 60.18 1.4 57.78 0.2 43.38 C -2.2 19.38 17 2.58 53 0.18 Z'),
    face: basicFace(94.56),
    stemBase: { x: 60, y: 79.2 },
  },
};

const stem = (h: number) => line(0, -h, 0, h, `M 0 ${h} L 0 0`, STEM, 2.88);
const leaves = (y1: number, y2: number, w: number, h: number) => [ell(-w - 0.5, y1, w, h, LEAF, 20), ell(1.58 * (w / 18), y2, w, h, LEAF, -20)];

/** SPROUTS[단계-1] = 그 단계의 새싹 부품. 기준점 = 줄기 아래 끝(몸의 stemBase) */
export const SPROUTS: Part[][] = [
  // 1 새싹
  [stem(10.8), ell(-13.52, -10.95, 13.2, 7.68, LEAF, 20), ell(1.11, -16.67, 13.2, 7.68, LEAF, -20)],
  // 2 잎 셋
  [stem(15.6), ...leaves(-14.63, -23.19, 18, 9.6), ell(-4.8, -28.2, 9.6, 15.6, LEAF)],
  // 3 꽃봉오리
  [stem(15.6), ...leaves(-13.43, -20.79, 18, 9.6), ell(-6.6, -27, 13.2, 13.2, CHEEK)],
  // 4 꽃
  [
    stem(15.6),
    ...leaves(-13.43, -20.79, 18, 9.6),
    ell(-5.52, -37.32, 11.04, 11.04, '#fff1bf'),
    ell(1.92, -31.92, 11.04, 11.04, '#fff1bf'),
    ell(-0.96, -23.16, 11.04, 11.04, '#fff1bf'),
    ell(-10.08, -23.16, 11.04, 11.04, '#fff1bf'),
    ell(-12.96, -31.92, 11.04, 11.04, '#fff1bf'),
    ell(-4.32, -28.32, 8.64, 8.64, '#ffc23c'),
  ],
];

const arc = 'M 0 3.6 C 3.2 -1.2 6.4 -1.2 9.6 3.6';
const cheek = ell(7.44, 10.8, 24, 19.68, CHEEK);

/** 기본 얼굴 대신 쓰는 표정. 기준점 = 기본 얼굴의 왼쪽 흰자 왼쪽 위 */
export const FACES: Record<'happy' | 'rest' | 'surprised', Part[]> = {
  happy: [line(1.44, 4.44, 9.6, 3.6, arc, INK, 2.88), line(20.64, 4.44, 9.6, 3.6, arc, INK, 2.88), cheek],
  rest: [line(1.44, 6.24, 9.6, 0, 'M 0 0 L 9.6 0', INK, 2.88), line(20.64, 6.24, 9.6, 0, 'M 0 0 L 9.6 0', INK, 2.88), cheek],
  surprised: [
    ell(-0.96, -0.96, 14.4, 14.4, '#ffffff'),
    ell(4.32, 3.96, 5.76, 5.76, INK),
    ell(18.24, -0.96, 14.4, 14.4, '#ffffff'),
    ell(23.52, 3.96, 5.76, 5.76, INK),
    cheek,
    ell(16.08, 32.16, 6.72, 8.16, INK),
  ],
};
