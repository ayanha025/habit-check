// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HabitProvider } from '../state/HabitProvider';
import { openIdbStore } from '../store/idbStore';
import { GoalSheet } from './GoalSheet';
import { CHARACTERS } from '../domain/character';

describe('GoalSheet (첫 목표)', () => {
  it('위쪽 캐릭터 그림이 고른 캐릭터로 바뀐다', async () => {
    const store = await openIdbStore('gs-first');
    render(
      <HabitProvider store={store} today="2026-12-15">
        <GoalSheet open onOpenChange={() => {}} first />
      </HabitProvider>,
    );
    const hero = () => document.querySelector('.habit-goal-sheet__hero [data-part="body"]');
    await screen.findByText('매일 하고 싶은 일을 목표로 만들어 보세요');
    expect(hero()).toHaveAttribute('fill', CHARACTERS.bread.color);
    await userEvent.click(screen.getByRole('radio', { name: '별' }));
    expect(hero()).toHaveAttribute('fill', CHARACTERS.star.color);
  });
});
