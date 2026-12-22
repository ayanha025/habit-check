import type { CharacterKind } from './character';

export type Goal = {
  /** uuid — 2차 서버 · 그룹 공유에서도 그대로 쓴다 */
  id: string;
  name: string;
  /** 목표 캐릭터. 색도 이것으로 정해진다 */
  character: CharacterKind;
  /** 하는 요일 0(일) ~ 6(토) */
  days: number[];
  photoRequired: boolean;
  order: number;
  /** 만든 날 'YYYY-MM-DD'. 이 날 전은 해야 하는 날이 아니다 */
  createdAt: string;
};

export type Check = {
  goalId: string;
  /** 'YYYY-MM-DD'. (goalId, date) 한 쌍에 하나 */
  date: string;
  memo?: string;
  link?: string;
  photoId?: string;
  /** 체크한 시각(ISO) */
  checkedAt: string;
};

export type StoredPhoto = { id: string; type: string; data: ArrayBuffer };

/** 백업 · 서버 옮기기용 전체 자료 */
export type Dump = { version: 1; goals: Goal[]; checks: Check[]; photos: StoredPhoto[] };

export const checkKey = (goalId: string, date: string) => `${goalId}|${date}`;
