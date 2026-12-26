// apps/habit/src/backup/zip.test.ts
import { strToU8, zipSync } from 'fflate';
import { describe, it, expect } from 'vitest';
import type { Dump } from '../domain/types';
import { BackupFormatError, fromZip, toZip } from './zip';

const bytes = (s: string) => new TextEncoder().encode(s).buffer as ArrayBuffer;
const dump: Dump = {
  version: 1,
  goals: [{ id: 'g1', name: '브런치', character: 'drop', days: [1, 2], photoRequired: true, order: 0, createdAt: '2026-12-01' }],
  checks: [{ goalId: 'g1', date: '2026-12-15', checkedAt: '2026-12-15T12:00:00.000Z', photoId: 'p1', memo: '글' }],
  photos: [{ id: 'p1', type: 'image/jpeg', data: bytes('JPEGDATA') }],
};

describe('backup zip', () => {
  it('내보낸 뒤 불러오면 같다(사진 포함)', () => {
    const back = fromZip(toZip(dump));
    expect(back.goals).toEqual(dump.goals);
    expect(back.checks).toEqual(dump.checks);
    expect(back.photos[0].id).toBe('p1');
    expect(back.photos[0].type).toBe('image/jpeg');
    expect(new TextDecoder().decode(back.photos[0].data)).toBe('JPEGDATA');
  });
  it('우리 백업이 아니면 BackupFormatError', () => {
    expect(() => fromZip(new Uint8Array([1, 2, 3]))).toThrow(BackupFormatError);
  });

  const zipOf = (meta: unknown, files: Record<string, Uint8Array> = {}) => zipSync({ 'data.json': strToU8(typeof meta === 'string' ? meta : JSON.stringify(meta)), ...files });
  const good = () => JSON.parse(JSON.stringify({ version: 1, goals: dump.goals, checks: dump.checks, photos: [{ id: 'p1', type: 'image/jpeg' }] }));
  const photoFile = { 'photos/p1.jpg': new Uint8Array([1]) };

  it('모양이 틀린 백업은 모두 BackupFormatError', () => {
    expect(() => fromZip(zipOf(good(), photoFile))).not.toThrow();
    const bad: [string, unknown][] = [
      ['깨진 JSON', '{not json'],
      ['version 2', { ...good(), version: 2 }],
      ['null', null],
      ['photos 없음', { ...good(), photos: undefined }],
      ['goals 가 배열 아님', { ...good(), goals: {} }],
      ['목표 필드 틀림', { ...good(), goals: [{ ...dump.goals[0], days: ['x'] }] }],
      ['목표 order 없음', { ...good(), goals: [{ ...dump.goals[0], order: undefined }] }],
      ['없는 목표를 가리키는 체크', { ...good(), checks: [{ ...dump.checks[0], goalId: 'zzz' }] }],
      ['없는 사진을 가리키는 체크', { ...good(), checks: [{ ...dump.checks[0], photoId: 'p9' }] }],
      ['체크 필드 틀림', { ...good(), checks: [{ ...dump.checks[0], date: 5 }] }],
      ['없는 날짜의 체크', { ...good(), checks: [{ ...dump.checks[0], date: '2026-02-30' }] }],
      ['만든 날이 날짜가 아님', { ...good(), goals: [{ ...dump.goals[0], createdAt: '' }] }],
      ['없는 요일', { ...good(), goals: [{ ...dump.goals[0], days: [7] }] }],
      ['사진 type 없음', { ...good(), photos: [{ id: 'p1' }] }],
    ];
    for (const [, meta] of bad) expect(() => fromZip(zipOf(meta, photoFile))).toThrow(BackupFormatError);
  });
  it('사진 파일이 빠졌으면 BackupFormatError', () => {
    expect(() => fromZip(zipOf(good()))).toThrow(BackupFormatError);
  });
});
