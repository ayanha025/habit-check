// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ToastProvider } from 'white-ds';
import { HabitProvider } from '../state/HabitProvider';
import { openIdbStore } from '../store/idbStore';
import { TodayScreen } from './TodayScreen';

// jsdom 에 PointerEvent 가 없으면 좌표 · 단추 값이 빠진다
if (!('PointerEvent' in window)) Object.assign(window, { PointerEvent: MouseEvent });
else if (new PointerEvent('pointerdown', { button: 0, clientX: 5 }).clientX !== 5) window.PointerEvent = MouseEvent as unknown as typeof PointerEvent;

async function renderWith(name: string, goals: { id: string; name: string; photoRequired?: boolean }[]) {
  const store = await openIdbStore(name);
  for (const [i, g] of goals.entries())
    await store.saveGoal({ id: g.id, name: g.name, character: 'drop', days: [0, 1, 2, 3, 4, 5, 6], photoRequired: g.photoRequired ?? false, order: i, createdAt: '2026-12-01' });
  const ups: unknown[] = [];
  render(
    <HabitProvider store={store} today="2026-12-15">
      <TodayScreen onStageUp={(s) => ups.push(s)} />
    </HabitProvider>,
  );
  return ups;
}

describe('TodayScreen', () => {
  it('목표가 없으면 빈 화면과 첫 목표 만들기 버튼', async () => {
    await renderWith('t0', []);
    expect(await screen.findByText('아직 목표가 없어요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '첫 목표 만들기' })).toBeInTheDocument();
  });

  it('목표가 없으면 떠 있는 목표 추가 버튼은 없다', async () => {
    await renderWith('t0-add', []);
    await screen.findByText('아직 목표가 없어요');
    expect(screen.queryByRole('button', { name: '목표 추가' })).not.toBeInTheDocument();
  });

  it('목표 추가 버튼을 누르면 새 목표 만들기 창이 열리고, 만들면 목록에 더해진다', async () => {
    await renderWith('t-add', [{ id: 'a', name: '글 쓰기' }]);
    await userEvent.click(await screen.findByRole('button', { name: '목표 추가' }));
    const sheet = await screen.findByRole('dialog');
    await userEvent.type(within(sheet).getByRole('textbox', { name: '목표' }), '물 마시기');
    await userEvent.click(within(sheet).getByRole('button', { name: '목표 만들기' }));
    expect(await screen.findByRole('checkbox', { name: '물 마시기 완료' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('완료 버튼을 누르면 N / M 완료가 오르고 첫 체크는 단계 오름', async () => {
    const ups = await renderWith('t1', [{ id: 'a', name: '글 쓰기' }, { id: 'b', name: '걷기' }]);
    expect(await screen.findByText('아직 완료한 목표가 없어요')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: '글 쓰기 완료' }));
    await waitFor(() => expect(screen.getByText('오늘 목표 1개를 완료했어요')).toBeInTheDocument());
    expect(screen.getByRole('checkbox', { name: '글 쓰기 완료' })).toBeChecked();
    expect(ups).toHaveLength(1);
  });

  it('오늘 할 목표가 없으면 쉬는 날과 다음 요일을 알려 준다', async () => {
    const store = await openIdbStore('t-rest');
    // 12-15 는 화요일. 월 · 목만 하는 목표
    await store.saveGoal({ id: 'a', name: '걷기', character: 'drop', days: [1, 4], photoRequired: false, order: 0, createdAt: '2026-12-01' });
    render(
      <HabitProvider store={store} today="2026-12-15">
        <TodayScreen onStageUp={() => {}} />
      </HabitProvider>,
    );
    expect(await screen.findByText('오늘은 쉬는 날이에요')).toBeInTheDocument();
    expect(screen.getByText(/다음 목표는 목요일에 있어요/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: '오늘 진행' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '목표 추가' })).toBeInTheDocument();
  });

  it('목표 줄은 길게 눌러도, 짧게 눌러도 메모 시트를 연다. 움직이면 열지 않는다', async () => {
    await renderWith('t-long', [{ id: 'a', name: '글 쓰기' }]);
    const row = await screen.findByRole('button', { name: /글 쓰기/ });
    vi.useFakeTimers();
    try {
      fireEvent.pointerDown(row, { button: 0, clientX: 10, clientY: 10 });
      fireEvent.pointerMove(row, { clientX: 10, clientY: 40 });
      act(() => vi.advanceTimersByTime(600));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      fireEvent.pointerDown(row, { button: 0, clientX: 10, clientY: 10 });
      act(() => vi.advanceTimersByTime(600));
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
    await userEvent.click(screen.getByRole('button', { name: '취소' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(row);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('사진 필수 목표의 완료 버튼은 사진 시트를 연다', async () => {
    await renderWith('t2', [{ id: 'a', name: '인스타', photoRequired: true }]);
    await userEvent.click(await screen.findByRole('checkbox', { name: '인스타 완료' }));
    expect(await screen.findByRole('dialog', { name: '사진으로 완료 인증하기' })).toBeInTheDocument();
  });

  it('완료 저장이 실패하면 알림을 띄운다', async () => {
    const store = await openIdbStore('t-fail');
    await store.saveGoal({ id: 'a', name: '글 쓰기', character: 'drop', days: [0, 1, 2, 3, 4, 5, 6], photoRequired: false, order: 0, createdAt: '2026-12-01' });
    store.saveCheck = async () => {
      throw new Error('디스크 오류');
    };
    render(
      <ToastProvider>
        <HabitProvider store={store} today="2026-12-15">
          <TodayScreen onStageUp={() => {}} />
        </HabitProvider>
      </ToastProvider>,
    );
    await userEvent.click(await screen.findByRole('checkbox', { name: '글 쓰기 완료' }));
    expect(await screen.findByText('디스크 오류')).toBeInTheDocument();
  });

  describe('지난 날 보기', () => {
    const goal = { character: 'drop' as const, photoRequired: false, order: 0, createdAt: '2026-12-01' };
    async function renderPast(name: string, days = [0, 1, 2, 3, 4, 5, 6], createdAt = '2026-12-01') {
      const store = await openIdbStore(name);
      await store.saveGoal({ ...goal, id: 'a', name: '글 쓰기', days, createdAt });
      await store.saveCheck({ goalId: 'a', date: '2026-12-14', checkedAt: '2026-12-14T09:00:00Z', memo: '회고 글' });
      render(
        <HabitProvider store={store} today="2026-12-15">
          <TodayScreen onStageUp={() => {}} />
        </HabitProvider>,
      );
      await screen.findByRole('button', { name: /^일/ }); // 목표를 다 불러온 뒤
      return store;
    }
    const day = (n: string) => screen.getByRole('button', { name: new RegExp(`^(일|월|오늘)\\s*${n}`) });

    it('지난 날을 누르면 그날 목록과 메모가 나오고, 오늘을 누르면 돌아온다', async () => {
      await renderPast('p1');
      await userEvent.click(day('14'));
      expect(screen.getByRole('heading', { name: '12월 14일 월요일' })).toBeInTheDocument();
      expect(screen.getByText('이날 목표 1개를 모두 완료했어요')).toBeInTheDocument();
      expect(screen.getByText('회고 글')).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: '글 쓰기 완료' })).toBeChecked();
      await userEvent.click(day('15'));
      expect(screen.getByRole('heading', { name: '12월 15일 화요일' })).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: '글 쓰기 완료' })).not.toBeChecked();
    });

    it('지난 날에 체크하면 그날로 저장되고 오늘은 그대로다', async () => {
      const store = await renderPast('p2');
      await userEvent.click(day('13'));
      expect(screen.getByText('완료하지 않았어요')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('checkbox', { name: '글 쓰기 완료' }));
      expect(await screen.findByText('완료했어요')).toBeInTheDocument();
      expect((await store.listChecks('2026-12-01', '2026-12-31')).map((c) => c.date).sort()).toEqual(['2026-12-13', '2026-12-14']);
    });

    it('앞으로 올 날은 누를 수 없다', async () => {
      await renderPast('p3');
      expect(screen.queryByRole('button', { name: /^수/ })).not.toBeInTheDocument();
    });

    it('지난 쉬는 날과 목표를 만들기 전 날을 구분해 알려 준다', async () => {
      await renderPast('p4', [1, 2], '2026-12-01');
      await userEvent.click(day('13'));
      expect(screen.getByText('이날은 쉬는 날이에요')).toBeInTheDocument();
    });

    it('목표를 만들기 전 날', async () => {
      await renderPast('p5', [0, 1, 2, 3, 4, 5, 6], '2026-12-14');
      await userEvent.click(day('13'));
      expect(screen.getByText('이날은 목표가 없었어요')).toBeInTheDocument();
    });
  });

  describe('완료 취소', () => {
    async function renderDone(name: string, memo?: string) {
      const store = await openIdbStore(name);
      await store.saveGoal({ id: 'a', name: '글 쓰기', character: 'drop', days: [0, 1, 2, 3, 4, 5, 6], photoRequired: false, order: 0, createdAt: '2026-12-01' });
      await store.saveCheck({ goalId: 'a', date: '2026-12-15', checkedAt: '', memo });
      render(
        <HabitProvider store={store} today="2026-12-15">
          <TodayScreen onStageUp={() => {}} />
        </HabitProvider>,
      );
      await userEvent.click(await screen.findByRole('checkbox', { name: '글 쓰기 완료' }));
      return () => store.listChecks('2026-12-15', '2026-12-15');
    }

    it('남긴 메모가 있으면 먼저 묻고, 그대로 두기를 누르면 남는다', async () => {
      const saved = await renderDone('u1', '회고 글');
      expect(await screen.findByText('남긴 메모도 함께 지워지고 되돌릴 수 없어요.')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: '그대로 두기' }));
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
      expect((await saved())[0].memo).toBe('회고 글');
    });

    it('완료 취소를 누르면 지운다', async () => {
      const saved = await renderDone('u2', '회고 글');
      await userEvent.click(await screen.findByRole('button', { name: '완료 취소' }));
      await waitFor(async () => expect(await saved()).toEqual([]));
    });

    it('남긴 것이 없으면 묻지 않고 바로 취소한다', async () => {
      const saved = await renderDone('u3');
      await waitFor(async () => expect(await saved()).toEqual([]));
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });
  });
});
