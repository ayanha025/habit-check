// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppWithStore } from './App';
import { openIdbStore } from './store/idbStore';

beforeEach(() => localStorage.setItem('habit.onboarded', '1'));

describe('App', () => {
  it('아래 메뉴로 화면을 바꾼다', async () => {
    const store = await openIdbStore('app1');
    render(<AppWithStore store={store} today="2026-12-15" />);
    expect(await screen.findByRole('heading', { name: '12월 15일 화요일' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '기록' }));
    expect(screen.getByRole('heading', { name: '기록' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '기록' })).toHaveAttribute('aria-current', 'page');
  });

  it('영어 오류는 그대로 보이지 않고 기본 안내를 보여 준다', async () => {
    const store = await openIdbStore('app-fail-en');
    store.listGoals = async () => {
      throw new Error('Internal error opening backing store');
    };
    render(<AppWithStore store={store} today="2026-12-15" />);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('기록을 불러오지 못했어요');
    expect(alert).toHaveTextContent('잠시 뒤에 다시 시도해 주세요.');
    expect(alert).not.toHaveTextContent('Internal');
  });

  it('처음 불러오기가 실패하면 안내와 다시 시도 버튼을 보여 준다', async () => {
    const store = await openIdbStore('app-fail');
    const real = store.listGoals.bind(store);
    let fail = true;
    store.listGoals = async () => {
      if (fail) throw new Error('저장소를 열 수 없어요');
      return real();
    };
    render(<AppWithStore store={store} today="2026-12-15" />);
    expect(await screen.findByRole('alert')).toHaveTextContent('저장소를 열 수 없어요');
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(await screen.findByRole('heading', { name: '12월 15일 화요일' })).toBeInTheDocument();
  });
});
