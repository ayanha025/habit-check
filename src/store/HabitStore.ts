// apps/habit/src/store/HabitStore.ts
import type { Check, Dump, Goal } from '../domain/types';

/** 화면은 이 창구만 부른다. 1차 = IndexedDB, 2차 = Supabase 구현을 더한다(같은 시험을 통과해야 한다) */
export interface HabitStore {
  listGoals(): Promise<Goal[]>; // order 순
  saveGoal(goal: Goal): Promise<void>; // 같은 id 면 덮어쓴다
  deleteGoal(id: string): Promise<void>; // 그 목표의 체크 · 사진까지
  listChecks(from: string, to: string): Promise<Check[]>; // 날짜 양 끝 포함
  /** 사진 필수 목표는 photo 나 기존 photoId 가 없으면 PhotoRequiredError. photo 'remove' 는 저장된 사진을 지운다 */
  saveCheck(check: Omit<Check, 'photoId'>, photo?: Blob | 'remove'): Promise<Check>;
  deleteCheck(goalId: string, date: string): Promise<void>; // 사진도 지운다
  getPhoto(photoId: string): Promise<Blob | null>;
  dump(): Promise<Dump>;
  restore(dump: Dump): Promise<void>; // 지금 자료를 모두 갈아 끼운다
}

export class PhotoRequiredError extends Error {
  constructor(goalName: string) {
    super(`"${goalName}" 은 사진을 올려야 완료돼요.`);
    this.name = 'PhotoRequiredError';
  }
}
