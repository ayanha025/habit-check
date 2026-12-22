import type { Check } from './types';

/** 1번 새싹 → 10번 잎 셋 → 30번 꽃봉오리 → 100번 꽃 (스펙 12-18) */
export const STAGES = [
  { stage: 1, name: '새싹', at: 1 },
  { stage: 2, name: '잎 셋', at: 10 },
  { stage: 3, name: '꽃봉오리', at: 30 },
  { stage: 4, name: '꽃', at: 100 },
] as const;

export type Stage = 0 | 1 | 2 | 3 | 4;

export function stageOf(done: number): Stage {
  let s: Stage = 0;
  for (const st of STAGES) if (done >= st.at) s = st.stage;
  return s;
}

export function nextStage(done: number): { stage: Stage; name: string; left: number } | null {
  const n = STAGES.find((st) => done < st.at);
  return n ? { stage: n.stage, name: n.name, left: n.at - done } : null;
}

export const stageName = (s: Stage) => (s === 0 ? '씨앗' : STAGES[s - 1].name);

export const totalDone = (checks: readonly Check[], goalId: string) => checks.reduce((n, c) => (c.goalId === goalId ? n + 1 : n), 0);
