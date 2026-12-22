// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HabitProvider, useHabit } from '../state/HabitProvider';
import { openIdbStore } from '../store/idbStore';
import { CheckSheet } from './CheckSheet';

// jsdom 의 Blob 에는 arrayBuffer 가 없어서 채운 Blob 을 돌려준다
vi.mock('../photo/resize', () => ({
  resizeImage: async (b: Blob) => Object.assign(b, { arrayBuffer: async () => new ArrayBuffer(3) }),
}));

// jsdom 에는 사진 미리보기 주소 만들기가 없다
URL.createObjectURL = () => 'blob:test';
URL.revokeObjectURL = () => {};

async function mount(name: string, photoRequired: boolean, onOpenChange: (o: boolean) => void = () => {}) {
  const store = await openIdbStore(name);
  const goal = { id: 'a', name: '인스타', character: 'mochi' as const, days: [0, 1, 2, 3, 4, 5, 6], photoRequired, order: 0, createdAt: '2026-12-01' };
  await store.saveGoal(goal);
  let count = 0;
  function Count() {
    count = useHabit().checks.length;
    return null;
  }
  render(
    <HabitProvider store={store} today="2026-12-15">
      <CheckSheet goal={goal} date="2026-12-15" open onOpenChange={onOpenChange} onStageUp={() => {}} />
      <Count />
    </HabitProvider>,
  );
  return () => count;
}

describe('CheckSheet', () => {
  it('넣은 사진은 X 로 지우고 다시 넣을 수 있다', async () => {
    await mount('c-clear', true);
    const pick = async () => userEvent.upload(await screen.findByLabelText('앨범에서 고르기'), new File(['x'], 'a.png', { type: 'image/png' }));
    await pick();
    expect(await screen.findByRole('img', { name: '인스타 인증 사진' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '완료' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: '사진 지우기' }));
    expect(screen.getByRole('button', { name: '완료' })).toBeDisabled();
    await pick();
    expect(await screen.findByRole('img', { name: '인스타 인증 사진' })).toBeInTheDocument();
  });

  it('사진 필수면 사진 넣기 전에는 완료를 누를 수 없다', async () => {
    const count = await mount('c1', true);
    const done = await screen.findByRole('button', { name: '완료' });
    expect(done).toBeDisabled();
    const file = new File([new Uint8Array([1, 2, 3])], 'a.jpg', { type: 'image/jpeg' });
    await userEvent.upload(screen.getByLabelText('앨범에서 고르기'), file);
    await waitFor(() => expect(done).toBeEnabled());
    await userEvent.click(done);
    await waitFor(() => expect(count()).toBe(1));
  });

  it('메모와 링크를 남기고 완료한다', async () => {
    const count = await mount('c2', false);
    await userEvent.type(await screen.findByLabelText('메모 · 링크 (선택)'), 'https://example.com');
    await userEvent.click(screen.getByRole('button', { name: '완료' }));
    await waitFor(() => expect(count()).toBe(1));
  });

  it('취소는 기록 없이 시트만 닫는다', async () => {
    const changes: boolean[] = [];
    const count = await mount('c3', false, (o) => changes.push(o));
    await userEvent.click(await screen.findByRole('button', { name: '취소' }));
    expect(changes).toEqual([false]);
    expect(count()).toBe(0);
  });
});
