// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Mongle } from './Mongle';
import { StageIcon } from './StageIcon';
import { CHARACTERS } from '../domain/character';

describe('Mongle', () => {
  it('몸을 캐릭터 색으로 칠하고 장식으로 숨긴다', () => {
    const { container } = render(<Mongle kind="drop" size={48} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('[data-part="body"]')!.getAttribute('fill')).toBe(CHARACTERS.drop.color);
  });
  it('face="none" 이면 얼굴 · 그림자 · 새싹이 없다', () => {
    const { container } = render(<Mongle kind="bread" face="none" stage={0} shadow={false} />);
    expect(container.querySelectorAll('path')).toHaveLength(1);
  });
  it('label 을 주면 그림으로 읽힌다', () => {
    const { getByRole } = render(<Mongle kind="mochi" label="찹쌀 캐릭터" />);
    expect(getByRole('img', { name: '찹쌀 캐릭터' })).toBeTruthy();
  });
  it('단계만큼 새싹 부품을 그린다', () => {
    const a = render(<Mongle kind="bean" stage={1} />).container.querySelectorAll('[data-part="sprout"]').length;
    const b = render(<Mongle kind="bean" stage={4} />).container.querySelectorAll('[data-part="sprout"]').length;
    expect(b).toBeGreaterThan(a);
  });
});

describe('StageIcon', () => {
  it('단계 이름을 읽는다', () => {
    const { getByRole } = render(<StageIcon stage={3} />);
    expect(getByRole('img', { name: '꽃봉오리' })).toBeTruthy();
  });
});
