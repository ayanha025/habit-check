// apps/habit/src/store/idbStore.test.ts
import 'fake-indexeddb/auto';
import { beforeEach, describe, it, expect } from 'vitest';
import type { Goal } from '../domain/types';
import { PhotoRequiredError } from './HabitStore';
import { openIdbStore } from './idbStore';

const goal = (over: Partial<Goal> = {}): Goal => ({ id: 'g1', name: '브런치', character: 'drop', days: [0, 1, 2, 3, 4, 5, 6], photoRequired: false, order: 0, createdAt: '2026-12-01', ...over });
const at = '2026-12-15T12:00:00.000Z';
let n = 0;
const fresh = () => openIdbStore(`habit-test-${n++}`);

describe('idbStore', () => {
  let store: Awaited<ReturnType<typeof fresh>>;
  beforeEach(async () => {
    store = await fresh();
  });

  it('목표를 저장 · 덮어쓰기 · order 순으로 읽는다', async () => {
    await store.saveGoal(goal({ id: 'b', order: 1 }));
    await store.saveGoal(goal({ id: 'a', order: 0 }));
    await store.saveGoal(goal({ id: 'b', order: 1, name: '바뀜' }));
    expect((await store.listGoals()).map((g) => [g.id, g.name])).toEqual([['a', '브런치'], ['b', '바뀜']]);
  });

  it('체크를 날짜 범위로 읽는다(양 끝 포함)', async () => {
    await store.saveGoal(goal());
    for (const date of ['2026-12-01', '2026-12-14', '2026-12-15', '2026-12-16']) await store.saveCheck({ goalId: 'g1', date, checkedAt: at });
    expect((await store.listChecks('2026-12-14', '2026-12-15')).map((c) => c.date)).toEqual(['2026-12-14', '2026-12-15']);
  });

  it('사진 필수 목표는 사진 없이 체크할 수 없다', async () => {
    await store.saveGoal(goal({ photoRequired: true }));
    await expect(store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: at })).rejects.toBeInstanceOf(PhotoRequiredError);
  });

  it("'remove' 는 저장된 사진을 지운다. 사진 필수 목표는 막는다", async () => {
    await store.saveGoal(goal({ photoRequired: true }));
    const saved = await store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: '' }, new Blob(['x']));
    await expect(store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: '' }, 'remove')).rejects.toThrow();
    expect(await store.getPhoto(saved.photoId!)).not.toBeNull();
    await store.saveGoal(goal({ photoRequired: false }));
    const after = await store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: '' }, 'remove');
    expect(after.photoId).toBeUndefined();
    expect(await store.getPhoto(saved.photoId!)).toBeNull();
  });

  it('사진을 붙이면 photoId 가 생기고 다시 읽힌다. 메모만 고칠 땐 사진이 남는다', async () => {
    await store.saveGoal(goal({ photoRequired: true }));
    const saved = await store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: at }, new Blob(['jpg'], { type: 'image/jpeg' }));
    expect(saved.photoId).toBeTruthy();
    const again = await store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: at, memo: '회고 글' });
    expect(again.photoId).toBe(saved.photoId);
    const blob = await store.getPhoto(saved.photoId!);
    expect(blob?.type).toBe('image/jpeg');
    expect(await blob?.text()).toBe('jpg');
  });

  it('체크를 지우면 사진도 지운다', async () => {
    await store.saveGoal(goal());
    const saved = await store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: at }, new Blob(['x'], { type: 'image/jpeg' }));
    await store.deleteCheck('g1', '2026-12-15');
    expect(await store.listChecks('2026-12-01', '2026-12-31')).toEqual([]);
    expect(await store.getPhoto(saved.photoId!)).toBeNull();
  });

  it('목표를 지우면 그 체크 · 사진도 지운다', async () => {
    await store.saveGoal(goal());
    await store.saveGoal(goal({ id: 'g2', order: 1 }));
    const saved = await store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: at }, new Blob(['x'], { type: 'image/jpeg' }));
    await store.saveCheck({ goalId: 'g2', date: '2026-12-15', checkedAt: at });
    await store.deleteGoal('g1');
    expect((await store.listChecks('2026-12-01', '2026-12-31')).map((c) => c.goalId)).toEqual(['g2']);
    expect(await store.getPhoto(saved.photoId!)).toBeNull();
  });

  it('dump → restore 하면 같은 자료가 돌아온다', async () => {
    await store.saveGoal(goal());
    await store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: at, memo: 'm' }, new Blob(['p'], { type: 'image/jpeg' }));
    const dump = await store.dump();
    const other = await fresh();
    await other.saveGoal(goal({ id: 'old' }));
    await other.restore(dump);
    expect(await other.dump()).toEqual(dump);
  });

  it('깨진 dump 로 restore 하면 거부되고 기존 자료는 그대로다', async () => {
    await store.saveGoal(goal());
    await store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: at });
    await expect(store.restore({ version: 1, checks: [], photos: [] } as never)).rejects.toThrow();
    expect((await store.listGoals()).map((g) => g.id)).toEqual(['g1']);
    expect(await store.listChecks('2026-12-01', '2026-12-31')).toHaveLength(1);
  });

  it('이미 있던 체크는 사진 필수를 켠 뒤에도 메모를 고칠 수 있다', async () => {
    await store.saveGoal(goal());
    await store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: at });
    await store.saveGoal(goal({ photoRequired: true }));
    const again = await store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: at, memo: '글' });
    expect(again.memo).toBe('글');
    await expect(store.saveCheck({ goalId: 'g1', date: '2026-12-16', checkedAt: at })).rejects.toBeInstanceOf(PhotoRequiredError);
  });

  it('없는 목표에는 체크할 수 없다', async () => {
    await expect(store.saveCheck({ goalId: 'none', date: '2026-12-15', checkedAt: at })).rejects.toThrow('목표가 없어요');
    expect(await store.listChecks('2026-12-01', '2026-12-31')).toEqual([]);
  });

  it('from 이 to 보다 늦으면 빈 목록', async () => {
    await store.saveGoal(goal());
    await store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: at });
    expect(await store.listChecks('2026-12-16', '2026-12-14')).toEqual([]);
  });

  it('사진을 바꾸면 옛 사진을 지운다', async () => {
    await store.saveGoal(goal());
    const first = await store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: at }, new Blob(['1'], { type: 'image/jpeg' }));
    const second = await store.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: at }, new Blob(['2'], { type: 'image/jpeg' }));
    expect(second.photoId).not.toBe(first.photoId);
    expect(await store.getPhoto(first.photoId!)).toBeNull();
    expect(await (await store.getPhoto(second.photoId!))?.text()).toBe('2');
  });

  it('여러 목표의 체크는 날짜 → goalId 순', async () => {
    await store.saveGoal(goal({ id: 'b' }));
    await store.saveGoal(goal({ id: 'a', order: 1 }));
    for (const [goalId, date] of [['b', '2026-12-15'], ['a', '2026-12-15'], ['b', '2026-12-14']]) await store.saveCheck({ goalId, date, checkedAt: at });
    expect((await store.listChecks('2026-12-01', '2026-12-31')).map((c) => c.date + c.goalId)).toEqual(['2026-12-14b', '2026-12-15a', '2026-12-15b']);
  });

  it('연결이 끊기면 다시 열어 저장한다(한 번에 여러 개여도)', async () => {
    const real = indexedDB.open.bind(indexedDB);
    const opened: IDBDatabase[] = [];
    indexedDB.open = (...a: Parameters<typeof real>) => {
      const r = real(...a);
      r.addEventListener('success', () => opened.push(r.result));
      return r;
    };
    try {
      const s = await fresh();
      await s.saveGoal(goal());
      opened[0].close();
      await Promise.all([s.saveCheck({ goalId: 'g1', date: '2026-12-14', checkedAt: at }), s.saveCheck({ goalId: 'g1', date: '2026-12-15', checkedAt: at })]);
      expect((await s.listChecks('2026-12-01', '2026-12-31')).map((c) => c.date)).toEqual(['2026-12-14', '2026-12-15']);
      expect(opened).toHaveLength(2);
    } finally {
      indexedDB.open = real;
    }
  });
});
