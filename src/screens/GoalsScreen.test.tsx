// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { fireEvent } from '@testing-library/react';
import { ToastProvider } from 'white-ds';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HabitProvider } from '../state/HabitProvider';
import { openIdbStore } from '../store/idbStore';
import { GoalsScreen } from './GoalsScreen';

async function mount(name: string) {
  const store = await openIdbStore(name);
  render(
    <HabitProvider store={store} today="2026-12-15">
      <GoalsScreen />
    </HabitProvider>,
  );
  return store;
}

describe('GoalsScreen', () => {
  it('목표를 만들면 목록에 나온다(이름 없으면 못 만듦)', async () => {
    const store = await mount('g1');
    await userEvent.click(await screen.findByRole('button', { name: '첫 목표 만들기' }));
    const make = screen.getByRole('button', { name: '목표 만들기' });
    expect(make).toBeDisabled();
    await userEvent.type(screen.getByLabelText('목표'), '책 10쪽 읽기');
    await userEvent.click(screen.getByRole('radio', { name: '별' }));
    await userEvent.click(make);
    expect(await screen.findByText('책 10쪽 읽기')).toBeInTheDocument();
    const [g] = await store.listGoals();
    expect(g).toMatchObject({ name: '책 10쪽 읽기', character: 'star', days: [0, 1, 2, 3, 4, 5, 6], createdAt: '2026-12-15' });
  });

  it('반복 요일을 하나도 안 고르면 저장할 수 없다', async () => {
    await mount('g2');
    await userEvent.click(await screen.findByRole('button', { name: '첫 목표 만들기' }));
    await userEvent.type(screen.getByLabelText('목표'), '걷기');
    for (const d of ['일', '월', '화', '수', '목', '금', '토']) await userEvent.click(screen.getByRole('checkbox', { name: `${d}요일` }));
    expect(screen.getByRole('button', { name: '목표 만들기' })).toBeDisabled();
    expect(screen.getByText('요일을 하나 이상 골라 주세요')).toBeInTheDocument();
  });

  it('요일 글자: 쉬는 요일은 색 없음, 하는 요일은 목표 색, 이번 주에 완료한 요일은 바탕까지', async () => {
    const store = await openIdbStore('g-days');
    await store.saveGoal({ id: 'a', name: '걷기', character: 'drop', days: [1, 2, 3], photoRequired: false, order: 0, createdAt: '2026-12-01' });
    await store.saveCheck({ goalId: 'a', date: '2026-12-14', checkedAt: '' });
    // 지난주에 한 것은 이번 주 표시에 들지 않는다
    await store.saveCheck({ goalId: 'a', date: '2026-12-08', checkedAt: '' });
    render(
      <HabitProvider store={store} today="2026-12-15">
        <GoalsScreen />
      </HabitProvider>,
    );
    const days = (await screen.findByRole('img', { name: /반복 요일 .*이번 주 완료 월$/ })).children;
    const look = [...days].map((d) => [Boolean((d as HTMLElement).style.color), Boolean((d as HTMLElement).style.backgroundColor)]);
    expect(look.slice(0, 4)).toEqual([[false, false], [true, true], [true, false], [true, false]]);
    // 목표가 있으면 떠 있는 추가 단추가 나온다
    expect(screen.getByRole('button', { name: '목표 추가' })).toBeInTheDocument();
  });

  it('목표 삭제는 확인 창을 거친다', async () => {
    const store = await openIdbStore('g3');
    const goal = { id: 'a', name: '걷기', character: 'drop' as const, days: [1], photoRequired: false, order: 0, createdAt: '2026-12-01' };
    await store.saveGoal(goal);
    render(
      <HabitProvider store={store} today="2026-12-15">
        <GoalsScreen />
      </HabitProvider>,
    );
    await userEvent.click(await screen.findByRole('button', { name: '걷기 고치기' }));
    await userEvent.click(screen.getByRole('button', { name: '목표 삭제' }));
    await userEvent.click(await screen.findByRole('button', { name: '삭제' }));
    await waitFor(() => expect(screen.queryByText('걷기')).not.toBeInTheDocument());
    expect(await store.listGoals()).toHaveLength(0);
  });

  it('만들기를 연달아 눌러도 목표는 하나만 생긴다', async () => {
    const store = await openIdbStore('g-double');
    const real = store.saveGoal.bind(store);
    let calls = 0;
    store.saveGoal = async (g) => {
      calls++;
      await new Promise((r) => setTimeout(r, 50));
      return real(g);
    };
    render(
      <HabitProvider store={store} today="2026-12-15">
        <GoalsScreen />
      </HabitProvider>,
    );
    await userEvent.click(await screen.findByRole('button', { name: '첫 목표 만들기' }));
    await userEvent.type(screen.getByLabelText('목표'), '걷기');
    const make = screen.getByRole('button', { name: '목표 만들기' });
    fireEvent.click(make);
    fireEvent.click(make);
    await waitFor(async () => expect(await store.listGoals()).toHaveLength(1));
    await new Promise((r) => setTimeout(r, 100));
    expect(calls).toBe(1);
    expect(await store.listGoals()).toHaveLength(1);
  });

  it('저장이 실패하면 알림을 띄우고 시트는 열어 둔다', async () => {
    const store = await openIdbStore('g-fail');
    store.saveGoal = async () => {
      throw new Error('저장 공간이 가득 찼어요');
    };
    render(
      <ToastProvider>
        <HabitProvider store={store} today="2026-12-15">
          <GoalsScreen />
        </HabitProvider>
      </ToastProvider>,
    );
    await userEvent.click(await screen.findByRole('button', { name: '첫 목표 만들기' }));
    await userEvent.type(screen.getByLabelText('목표'), '걷기');
    await userEvent.click(screen.getByRole('button', { name: '목표 만들기' }));
    expect(await screen.findByText('저장 공간이 가득 찼어요')).toBeInTheDocument();
    expect(screen.getByLabelText('목표')).toBeInTheDocument();
  });
});
