// apps/habit/src/store/idbStore.ts
import type { Check, Dump, Goal, StoredPhoto } from '../domain/types';
import { newId } from './id';
import { PhotoRequiredError, type HabitStore } from './HabitStore';

const req = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
const done = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new DOMException('Transaction aborted', 'AbortError'));
  });

/** 되돌리기(abort) 로 생기는 거부는 호출한 쪽에 이미 던진 오류가 있으니 삼킨다 */
function abortQuietly(tx: IDBTransaction, finished: Promise<void>) {
  finished.catch(() => {});
  try {
    tx.abort();
  } catch {
    /* 이미 끝난 트랜잭션 */
  }
}

function open(name: string): Promise<IDBDatabase> {
  const r = indexedDB.open(name, 1);
  let reject!: (e: unknown) => void;
  const promise = new Promise<IDBDatabase>((res, rej) => {
    reject = rej;
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  r.onupgradeneeded = (e) => {
    const db = r.result;
    if (e.oldVersion >= 1) return;
    db.createObjectStore('goals', { keyPath: 'id' });
    const checks = db.createObjectStore('checks', { keyPath: ['goalId', 'date'] });
    checks.createIndex('date', 'date');
    checks.createIndex('goalId', 'goalId');
    db.createObjectStore('photos', { keyPath: 'id' });
  };
  r.onblocked = () => reject(new Error('다른 창에서 앱이 열려 있어 저장소를 열 수 없어요.'));
  return promise;
}

/** 휴대폰이 앱을 뒤에 오래 두면 저장소 연결을 끊는 일이 있다. 그때 나는 오류 */
const isLost = (e: unknown) => e instanceof DOMException && (e.name === 'InvalidStateError' || e.name === 'UnknownError');

/** 연결이 끊겼으면 한 번 다시 열어 같은 일을 다시 한다. 끊긴 저장은 통째로 되돌려지므로 두 번 저장되지 않는다 */
export async function openIdbStore(name = 'habit'): Promise<HabitStore> {
  const connect = async () => {
    const db = await open(name);
    db.onversionchange = () => db.close();
    return { db, ops: operations(db) };
  };
  let current = await connect();
  let reopening: Promise<void> | null = null;
  const reopen = (dead: IDBDatabase) => {
    if (current.db !== dead) return Promise.resolve(); // 다른 호출이 이미 다시 열었다
    reopening ??= connect()
      .then((c) => {
        dead.close();
        current = c;
      })
      .finally(() => (reopening = null));
    return reopening;
  };
  const retry = async <T>(job: (ops: HabitStore) => Promise<T>): Promise<T> => {
    const used = current;
    try {
      return await job(used.ops);
    } catch (e) {
      if (!isLost(e)) throw e;
      await reopen(used.db);
      return job(current.ops);
    }
  };
  return {
    listGoals: () => retry((s) => s.listGoals()),
    saveGoal: (goal) => retry((s) => s.saveGoal(goal)),
    deleteGoal: (id) => retry((s) => s.deleteGoal(id)),
    listChecks: (from, to) => retry((s) => s.listChecks(from, to)),
    saveCheck: (check, photo) => retry((s) => s.saveCheck(check, photo)),
    deleteCheck: (goalId, date) => retry((s) => s.deleteCheck(goalId, date)),
    getPhoto: (photoId) => retry((s) => s.getPhoto(photoId)),
    dump: () => retry((s) => s.dump()),
    restore: (dump) => retry((s) => s.restore(dump)),
  };
}

function operations(db: IDBDatabase): HabitStore {
  return {
    async listGoals() {
      const goals = await req(db.transaction('goals').objectStore('goals').getAll() as IDBRequest<Goal[]>);
      return goals.sort((a, b) => a.order - b.order);
    },

    async saveGoal(goal) {
      const tx = db.transaction('goals', 'readwrite');
      tx.objectStore('goals').put(goal);
      await done(tx);
    },

    async deleteGoal(id) {
      const tx = db.transaction(['goals', 'checks', 'photos'], 'readwrite');
      const finished = done(tx);
      try {
        const checks = (await req(tx.objectStore('checks').index('goalId').getAll(id))) as Check[];
        for (const c of checks) {
          tx.objectStore('checks').delete([c.goalId, c.date]);
          if (c.photoId) tx.objectStore('photos').delete(c.photoId);
        }
        tx.objectStore('goals').delete(id);
      } catch (e) {
        abortQuietly(tx, finished);
        throw e;
      }
      await finished;
    },

    async listChecks(from, to) {
      if (from > to) return [];
      const range = IDBKeyRange.bound(from, to);
      const checks = (await req(db.transaction('checks').objectStore('checks').index('date').getAll(range))) as Check[];
      return checks.sort((a, b) => (a.date === b.date ? a.goalId.localeCompare(b.goalId) : a.date.localeCompare(b.date)));
    },

    async saveCheck(input, photo) {
      // Blob 을 읽는 건 트랜잭션 밖에서(await 가 트랜잭션을 닫는다)
      const photoData = photo && photo !== 'remove' ? { type: photo.type, data: await photo.arrayBuffer() } : null;
      const tx = db.transaction(['goals', 'checks', 'photos'], 'readwrite');
      const finished = done(tx);
      try {
        const goal = (await req(tx.objectStore('goals').get(input.goalId))) as Goal | undefined;
        if (!goal) throw new Error('목표가 없어요');
        const prev = (await req(tx.objectStore('checks').get([input.goalId, input.date]))) as Check | undefined;
        let photoId = prev?.photoId;
        if (photoData) {
          if (photoId) tx.objectStore('photos').delete(photoId);
          photoId = newId();
          const stored: StoredPhoto = { id: photoId, ...photoData };
          tx.objectStore('photos').put(stored);
        } else if (photo === 'remove') {
          if (goal.photoRequired) throw new PhotoRequiredError(goal.name);
          if (photoId) tx.objectStore('photos').delete(photoId);
          photoId = undefined;
        }
        // 새 체크만 막는다. 이미 있던 체크의 메모 · 링크는 사진 없이도 고칠 수 있다
        if (goal.photoRequired && !photoId && !prev) throw new PhotoRequiredError(goal.name);
        const check: Check = { ...input, ...(photoId ? { photoId } : {}) };
        tx.objectStore('checks').put(check);
        await finished;
        return check;
      } catch (e) {
        abortQuietly(tx, finished);
        throw e;
      }
    },

    async deleteCheck(goalId, date) {
      const tx = db.transaction(['checks', 'photos'], 'readwrite');
      const prev = (await req(tx.objectStore('checks').get([goalId, date]))) as Check | undefined;
      if (prev?.photoId) tx.objectStore('photos').delete(prev.photoId);
      tx.objectStore('checks').delete([goalId, date]);
      await done(tx);
    },

    async getPhoto(photoId) {
      const p = (await req(db.transaction('photos').objectStore('photos').get(photoId))) as StoredPhoto | undefined;
      return p ? new Blob([p.data], { type: p.type }) : null;
    },

    async dump() {
      const tx = db.transaction(['goals', 'checks', 'photos']);
      const [goals, checks, photos] = await Promise.all([
        req(tx.objectStore('goals').getAll() as IDBRequest<Goal[]>),
        req(tx.objectStore('checks').getAll() as IDBRequest<Check[]>),
        req(tx.objectStore('photos').getAll() as IDBRequest<StoredPhoto[]>),
      ]);
      return {
        version: 1,
        goals: goals.sort((a, b) => a.order - b.order),
        checks: checks.sort((a, b) => (a.date + a.goalId).localeCompare(b.date + b.goalId)),
        photos: photos.sort((a, b) => a.id.localeCompare(b.id)),
      };
    },

    async restore(d: Dump) {
      const tx = db.transaction(['goals', 'checks', 'photos'], 'readwrite');
      const finished = done(tx);
      try {
        for (const s of ['goals', 'checks', 'photos'] as const) tx.objectStore(s).clear();
        d.goals.forEach((g) => tx.objectStore('goals').put(g));
        d.checks.forEach((c) => tx.objectStore('checks').put(c));
        d.photos.forEach((p) => tx.objectStore('photos').put(p));
      } catch (e) {
        abortQuietly(tx, finished);
        throw e;
      }
      await finished;
    },
  };
}
