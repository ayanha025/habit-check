// apps/habit/src/backup/zip.ts
import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import type { Check, Dump, Goal } from '../domain/types';
import { addDays } from '../domain/dates';
import { CHARACTERS } from '../domain/character';
const isKind = (v: unknown) => typeof v === 'string' && v in CHARACTERS;

export class BackupFormatError extends Error {
  constructor() {
    super('습관 체크 백업 파일이 아니에요.');
    this.name = 'BackupFormatError';
  }
}

export function toZip(d: Dump): Uint8Array {
  const files: Zippable = {
    'data.json': strToU8(JSON.stringify({ version: d.version, goals: d.goals, checks: d.checks, photos: d.photos.map(({ id, type }) => ({ id, type })) })),
  };
  // 사진은 이미 압축된 JPEG 라 다시 압축하지 않는다(level 0)
  for (const p of d.photos) files[`photos/${p.id}.jpg`] = [new Uint8Array(p.data), { level: 0 }];
  return zipSync(files);
}

/** 달력에 있는 날짜인지('2026-02-30' 은 아니다). 잘못된 날짜가 들어오면 연속 계산이 어긋난다 */
const isDate = (v: unknown): v is string => typeof v === 'string' && /^[12]\d{3}-\d{2}-\d{2}$/.test(v) && addDays(v, 0) === v;
const isDay = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 6;
const isStr = (v: unknown): v is string => typeof v === 'string';
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function fromZip(bytes: Uint8Array): Dump {
  let files: Record<string, Uint8Array>;
  let meta: unknown;
  try {
    files = unzipSync(bytes);
    if (!files['data.json']) throw new BackupFormatError();
    meta = JSON.parse(strFromU8(files['data.json']));
  } catch {
    throw new BackupFormatError();
  }
  if (!isObj(meta) || meta.version !== 1 || !Array.isArray(meta.goals) || !Array.isArray(meta.checks) || !Array.isArray(meta.photos)) throw new BackupFormatError();

  const goals: Goal[] = meta.goals.map((g: unknown) => {
    if (!isObj(g) || !isStr(g.id) || !isStr(g.name) || !isKind(g.character) || !isDate(g.createdAt)) throw new BackupFormatError();
    if (!Array.isArray(g.days) || !g.days.every(isDay) || typeof g.photoRequired !== 'boolean' || typeof g.order !== 'number') throw new BackupFormatError();
    return g as Goal;
  });
  const goalIds = new Set(goals.map((g) => g.id));

  const photos = meta.photos.map((p: unknown) => {
    if (!isObj(p) || !isStr(p.id) || !isStr(p.type)) throw new BackupFormatError();
    const f = files[`photos/${p.id}.jpg`];
    if (!f) throw new BackupFormatError();
    return { id: p.id, type: p.type, data: f.slice().buffer as ArrayBuffer };
  });
  const photoIds = new Set(photos.map((p) => p.id));

  const checks: Check[] = meta.checks.map((c: unknown) => {
    if (!isObj(c) || !isStr(c.goalId) || !isDate(c.date) || !isStr(c.checkedAt) || !goalIds.has(c.goalId)) throw new BackupFormatError();
    if (c.photoId !== undefined && (!isStr(c.photoId) || !photoIds.has(c.photoId))) throw new BackupFormatError();
    if ((c.memo !== undefined && !isStr(c.memo)) || (c.link !== undefined && !isStr(c.link))) throw new BackupFormatError();
    return c as Check;
  });
  return { version: 1, goals, checks, photos };
}
