import { describe, expect, it } from 'vitest';
import { lostWith } from './UncheckDialog';

const c = (x: object) => ({ goalId: 'a', date: '2026-12-15', checkedAt: '', ...x });

describe('lostWith', () => {
  it('같이 지워지는 것을 말로 잇는다', () => {
    expect([c({}), c({ memo: '글' }), c({ link: 'https://a.b' }), c({ photoId: 'p' }), c({ memo: '글', photoId: 'p' })].map(lostWith)).toEqual([null, '메모도', '링크도', '사진도', '메모와 사진도']);
  });
});
