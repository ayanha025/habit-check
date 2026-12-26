import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Check, Dump, Goal } from '../domain/types';
import { stageOf, totalDone, type Stage } from '../domain/stage';
import { todayString } from '../domain/dates';
import type { HabitStore } from '../store/HabitStore';

export type StageUp = { goalId: string; stage: Exclude<Stage, 0>; total: number };

export interface HabitApi {
  ready: boolean;
  /** 처음 불러오기에 실패했을 때의 오류 */
  error: Error | null;
  retry(): void;
  today: string;
  goals: Goal[];
  checks: Check[];
  store: HabitStore;
  saveGoal(goal: Goal): Promise<void>;
  deleteGoal(id: string): Promise<void>;
  /** 완료로 저장(있으면 메모 · 링크 · 사진을 고친다). photo 'remove' 는 저장된 사진을 지운다. 단계가 오르면 stageUp 을 돌려준다 */
  check(goalId: string, date: string, data?: { memo?: string; link?: string }, photo?: Blob | 'remove'): Promise<{ stageUp?: StageUp }>;
  uncheck(goalId: string, date: string): Promise<void>;
  restore(dump: Dump): Promise<void>;
}

const Ctx = createContext<HabitApi | null>(null);

export function useHabit(): HabitApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useHabit 은 HabitProvider 안에서만 써요.');
  return v;
}

const ALL = ['0000-01-01', '9999-12-31'] as const;

export function HabitProvider({ store, today: todayProp, children }: { store: HabitStore; today?: string; children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [checks, setChecks] = useState<Check[]>([]);
  const [clock, setClock] = useState(() => todayString());
  const today = todayProp ?? clock;
  const checksRef = useRef<Check[]>([]);
  const inFlight = useRef(new Set<string>());

  // 자정을 넘기거나 앱이 다시 보이면 오늘을 새로 읽는다(날짜를 직접 준 시험에서는 고정)
  useEffect(() => {
    if (todayProp) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => setClock(todayString());
    const schedule = () => {
      clearTimeout(timer); // 다시 보일 때마다 겹쳐 쌓이지 않게
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(() => {
        refresh();
        schedule();
      }, next.getTime() - now.getTime() + 50);
    };
    const onVisible = () => document.visibilityState === 'visible' && (refresh(), schedule());
    const onFocus = () => (refresh(), schedule());
    schedule();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
    };
  }, [todayProp]);

  const reload = useCallback(async () => {
    const [g, c] = await Promise.all([store.listGoals(), store.listChecks(...ALL)]);
    checksRef.current = c;
    setGoals(g);
    setChecks(c);
  }, [store]);

  const load = useCallback(() => {
    setError(null);
    setReady(false);
    reload()
      .catch((e: unknown) => setError(e instanceof Error ? e : new Error(String(e))))
      .finally(() => setReady(true));
  }, [reload]);

  useEffect(() => {
    load();
  }, [load]);

  const api = useMemo<HabitApi>(
    () => ({
      ready,
      error,
      retry: load,
      today,
      goals,
      checks,
      store,
      async saveGoal(goal) {
        await store.saveGoal(goal);
        await reload();
      },
      async deleteGoal(id) {
        await store.deleteGoal(id);
        await reload();
      },
      async check(goalId, date, data = {}, photo) {
        const key = `${goalId}|${date}`;
        if (inFlight.current.has(key)) return {};
        inFlight.current.add(key);
        try {
          const before = totalDone(checksRef.current, goalId);
          const existed = checksRef.current.some((c) => c.goalId === goalId && c.date === date);
          await store.saveCheck({ goalId, date, memo: data.memo || undefined, link: data.link || undefined, checkedAt: new Date().toISOString() }, photo);
          await reload();
          const after = existed ? before : before + 1;
          const s = stageOf(after);
          return s > stageOf(before) && s > 0 ? { stageUp: { goalId, stage: s as Exclude<Stage, 0>, total: after } } : {};
        } finally {
          inFlight.current.delete(key);
        }
      },
      async uncheck(goalId, date) {
        await store.deleteCheck(goalId, date);
        await reload();
      },
      async restore(dump) {
        await store.restore(dump);
        await reload();
      },
    }),
    [ready, error, load, today, goals, checks, store, reload],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
