// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, waitFor } from '@testing-library/react';
import { HabitProvider, useHabit, type HabitApi } from './HabitProvider';
import { openIdbStore } from '../store/idbStore';
import type { Goal } from '../domain/types';

const goal = (id: string, extra: Partial<Goal> = {}): Goal => ({
  id, name: id, character: 'drop', days: [0, 1, 2, 3, 4, 5, 6], photoRequired: false, order: 0, createdAt: '2026-12-01', ...extra,
});

async function setup(name: string) {
  const store = await openIdbStore(name);
  let api!: HabitApi;
  function Probe() {
    api = useHabit();
    return null;
  }
  render(
    <HabitProvider store={store} today="2026-12-15">
      <Probe />
    </HabitProvider>,
  );
  await waitFor(() => expect(api.ready).toBe(true));
  return () => api;
}

describe('HabitProvider', () => {
  it('목표를 저장하면 목록에 나온다', async () => {
    const api = await setup('p1');
    await act(() => api().saveGoal(goal('a')));
    expect(api().goals.map((g) => g.id)).toEqual(['a']);
  });

  it('체크하면 단계가 오른 것을 알려 준다(첫 체크 = 새싹)', async () => {
    const api = await setup('p2');
    await act(() => api().saveGoal(goal('a')));
    let res: Awaited<ReturnType<HabitApi['check']>> | undefined;
    await act(async () => {
      res = await api().check('a', '2026-12-15');
    });
    expect(res).toEqual({ stageUp: { goalId: 'a', stage: 1, total: 1 } });
    expect(api().checks).toHaveLength(1);
  });

  it('체크를 지우면 목록에서 빠진다', async () => {
    const api = await setup('p3');
    await act(() => api().saveGoal(goal('a')));
    await act(async () => {
      await api().check('a', '2026-12-15');
    });
    await act(() => api().uncheck('a', '2026-12-15'));
    expect(api().checks).toHaveLength(0);
  });

  it('목표를 지우면 그 체크도 빠진다', async () => {
    const api = await setup('p4');
    await act(() => api().saveGoal(goal('a')));
    await act(async () => {
      await api().check('a', '2026-12-14');
    });
    await act(() => api().deleteGoal('a'));
    expect(api().goals).toHaveLength(0);
    expect(api().checks).toHaveLength(0);
  });
});

describe('HabitProvider 보강', () => {
  afterEach(() => vi.useRealTimers());

  it('앱을 켜 둔 채 자정이 지나면 오늘이 바뀐다', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(new Date(2026, 11, 15, 23, 59, 0));
    const store = await openIdbStore('p-midnight');
    let api!: HabitApi;
    function Probe() {
      api = useHabit();
      return null;
    }
    render(
      <HabitProvider store={store}>
        <Probe />
      </HabitProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(api.today).toBe('2026-12-15');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(90_000);
    });
    expect(api.today).toBe('2026-12-16');
  });

  it('창이 다시 보이면 오늘을 다시 읽는다', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 15, 12, 0, 0));
    const store = await openIdbStore('p-visible');
    let api!: HabitApi;
    function Probe() {
      api = useHabit();
      return null;
    }
    render(
      <HabitProvider store={store}>
        <Probe />
      </HabitProvider>,
    );
    expect(api.today).toBe('2026-12-15');
    vi.setSystemTime(new Date(2026, 11, 17, 8, 0, 0));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(api.today).toBe('2026-12-17');
  });

  it('여러 번 다시 보여도 자정 타이머는 하나뿐이다', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(new Date(2026, 11, 15, 12, 0, 0));
    const store = await openIdbStore('p-timer');
    render(
      <HabitProvider store={store}>
        <i />
      </HabitProvider>,
    );
    const before = vi.getTimerCount();
    act(() => {
      for (let i = 0; i < 5; i++) window.dispatchEvent(new Event('focus'));
    });
    expect(vi.getTimerCount()).toBeLessThanOrEqual(before);
  });

  it('처음 불러오기가 실패하면 error 를 알리고 retry 로 다시 시도한다', async () => {
    const store = await openIdbStore('p-fail');
    const real = store.listGoals.bind(store);
    let fail = true;
    store.listGoals = async () => {
      if (fail) throw new Error('열 수 없어요');
      return real();
    };
    let api!: HabitApi;
    function Probe() {
      api = useHabit();
      return null;
    }
    render(
      <HabitProvider store={store} today="2026-12-15">
        <Probe />
      </HabitProvider>,
    );
    await waitFor(() => expect(api.ready).toBe(true));
    expect(api.error?.message).toBe('열 수 없어요');
    fail = false;
    await act(async () => {
      api.retry();
    });
    await waitFor(() => expect(api.error).toBeNull());
    expect(api.ready).toBe(true);
  });

  it('같은 목표를 동시에 두 번 체크해도 단계 오름은 한 번뿐', async () => {
    const api = await setup('p-double');
    await act(() => api().saveGoal(goal('a')));
    for (let i = 1; i <= 9; i++) await act(async () => void (await api().check('a', `2026-11-${String(i).padStart(2, '0')}`)));
    const res: Awaited<ReturnType<HabitApi['check']>>[] = [];
    await act(async () => {
      res.push(...(await Promise.all([api().check('a', '2026-12-15'), api().check('a', '2026-12-15')])));
    });
    expect(res.filter((r) => r.stageUp)).toHaveLength(1);
    expect(api().checks).toHaveLength(10);
  });
});
