// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HabitProvider } from '../state/HabitProvider';
import { openIdbStore } from '../store/idbStore';
import { CalendarScreen } from './CalendarScreen';

beforeEach(() => localStorage.clear());

async function mount(name: string) {
  const store = await openIdbStore(name);
  await store.saveGoal({ id: 'a', name: '브런치 글', character: 'drop', days: [0, 1, 2, 3, 4, 5, 6], photoRequired: false, order: 0, createdAt: '2026-12-01' });
  await store.saveCheck({ goalId: 'a', date: '2026-12-03', checkedAt: '' });
  render(
    <HabitProvider store={store} today="2026-12-15">
      <CalendarScreen onStageUp={() => {}} />
    </HabitProvider>,
  );
}

describe('CalendarScreen', () => {
  it('날짜 이름에 그날 완료 수를 붙여 읽는다', async () => {
    await mount('cal1');
    expect(await screen.findByRole('button', { name: /12월 3일 목요일, 1개 중 1개 완료/ })).toBeInTheDocument();
  });

  it('첫 실행 말풍선은 닫으면 다시 안 나온다', async () => {
    await mount('cal2');
    expect(await screen.findByText('날짜 둘레 색은 그날 완료한 목표예요')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '안내 닫기' }));
    expect(localStorage.getItem('habit.ringTipSeen')).toBe('1');
  });

  it('날짜를 누르면 그날 목록이 나오고 지난 날짜도 완료로 바꿀 수 있다', async () => {
    await mount('cal3');
    await userEvent.click(await screen.findByRole('button', { name: /12월 10일/ }));
    expect(screen.getByRole('heading', { name: '12월 10일 목요일' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: '브런치 글 완료' }));
    // 저장이 끝나야 체크가 바뀐다(느린 환경에서는 바뀌기 전에 찾아지므로 기다린다)
    await waitFor(() => expect(screen.getByRole('checkbox', { name: '브런치 글 완료' })).toBeChecked());
  });

  it('목표를 하나 고르면 그 목표만 날짜 목록에 나오고 날짜 이름이 완료/안 함으로 바뀐다', async () => {
    await mount('cal4');
    const chips = await screen.findByRole('group', { name: '목표 고르기' });
    // 목표 칩은 자료를 불러온 뒤에 생긴다
    await userEvent.click(await within(chips).findByRole('button', { name: '브런치 글' }));
    expect(await screen.findByRole('button', { name: /12월 3일 목요일, 완료/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /12월 4일 금요일, 안 함/ })).toBeInTheDocument();
  });
});
