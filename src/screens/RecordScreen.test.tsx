// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HabitProvider } from '../state/HabitProvider';
import { openIdbStore } from '../store/idbStore';
import { RecordScreen } from './RecordScreen';

async function mount(name: string, dates = ['2026-12-12', '2026-12-13', '2026-12-14']) {
  const store = await openIdbStore(name);
  await store.saveGoal({ id: 'a', name: '브런치 글', character: 'drop', days: [0, 1, 2, 3, 4, 5, 6], photoRequired: false, order: 0, createdAt: '2026-12-01' });
  for (const d of dates) await store.saveCheck({ goalId: 'a', date: d, checkedAt: '' });
  render(
    <HabitProvider store={store} today="2026-12-15">
      <RecordScreen />
    </HabitProvider>,
  );
}

describe('RecordScreen', () => {
  it('모아 보기: 이번 달 완료 횟수와 연속', async () => {
    await mount('r1');
    expect(await screen.findByText('12월에 목표를 완료한 횟수')).toBeInTheDocument();
    // 자료가 들어온 뒤(연속 문구가 3일로 바뀐 뒤)에 큰 숫자를 본다. 목표별 칩의 수도 3 이라 '3' 은 둘이다
    expect(await screen.findByText('현재 3일 연속 달성')).toBeInTheDocument();
    expect(screen.getAllByText('3')).toHaveLength(2);
  });
  it('숫자로 보기: 달성률 분수와 목표별 막대', async () => {
    await mount('r2');
    await userEvent.click(await screen.findByRole('radio', { name: '숫자로 보기' }));
    await screen.findByRole('progressbar', { name: '브런치 글 달성률' });
    expect(document.querySelector('.habit-num-rate__donut')?.textContent).toBe('3/14');
    expect(screen.getByRole('progressbar', { name: '브런치 글 달성률' })).toHaveAttribute('aria-valuenow', '21');
  });
  it('아직 완료한 기록이 없으면 두 보기 모두 빈 화면', async () => {
    await mount('r-empty', []);
    expect(await screen.findByText('첫 완료를 기다리고 있어요')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: '숫자로 보기' }));
    expect(screen.getByText('아직 완료한 기록이 없어요')).toBeInTheDocument();
  });
  it('지난달로 넘긴다', async () => {
    await mount('r3');
    await userEvent.click(await screen.findByRole('button', { name: '이전 달' }));
    expect(screen.getByText('11월에 목표를 완료한 횟수')).toBeInTheDocument();
  });
  it('지난달의 달성률은 그 달 이름으로 부른다', async () => {
    await mount('r4');
    await userEvent.click(await screen.findByRole('radio', { name: '숫자로 보기' }));
    expect(await screen.findByText('이번 달 달성률')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '이전 달' }));
    expect(screen.getByText('11월 달성률')).toBeInTheDocument();
  });
});
