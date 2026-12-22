// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Celebration, celebrationText } from './Celebration';
import { Intro } from './Intro';

describe('celebrationText', () => {
  it('잎 셋이 되면 다음은 꽃봉오리까지 20번', () => {
    expect(celebrationText('AI 인스타', 2, 10)).toEqual({
      title: 'AI 인스타 목표를\n10번 완료했어요!',
      body: '캐릭터가 새싹에서 잎 셋으로 자랐어요.\n20번 더 완료하면 꽃봉오리가 돼요.',
    });
  });
  it('첫 완료는 새싹이 났다고 알린다', () => {
    expect(celebrationText('걷기', 1, 1).body).toBe('캐릭터에 새싹이 났어요.\n9번 더 완료하면 잎 셋이 돼요.');
  });
  it('조사는 받침에 맞춘다(잎 셋으로 · 꽃봉오리로 · 꽃으로)', () => {
    expect(celebrationText('걷기', 2, 10).body).toContain('잎 셋으로');
    expect(celebrationText('걷기', 3, 30).body.split('\n')[0]).toBe('캐릭터가 잎 셋에서 꽃봉오리로 자랐어요.');
    expect(celebrationText('걷기', 4, 100).body).toContain('꽃으로');
  });
  it('꽃이 되면 다음 단계 문장이 없다', () => {
    expect(celebrationText('걷기', 4, 100).body).toBe('캐릭터가 꽃봉오리에서 꽃으로 자랐어요.');
  });
});

describe('Celebration', () => {
  it('대화 상자로 열리고 확인으로 닫는다', async () => {
    const onClose = vi.fn();
    render(<Celebration goal={{ id: 'a', name: '걷기', character: 'mochi', days: [1], photoRequired: false, order: 0, createdAt: '2026-12-01' }} stage={2} total={10} onClose={onClose} />);
    expect(screen.getByRole('dialog', { name: /걷기 목표를/ })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '잎 셋' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('Intro', () => {
  it('확인 · 건너뛰기 모두 끝낸다', async () => {
    const onDone = vi.fn();
    render(<Intro onDone={onDone} />);
    await userEvent.click(screen.getByRole('button', { name: '건너뛰기' }));
    await userEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(onDone).toHaveBeenCalledTimes(2);
  });
});
