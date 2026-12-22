// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveFile } from './saveFile';
import { installBack } from './back';

afterEach(() => {
  delete window.HabitAndroid;
  document.body.innerHTML = '';
});

describe('saveFile (안드로이드 앱)', () => {
  const app = (result: 'saved' | 'cancelled' | 'failed') => {
    const got: number[] = [];
    window.HabitAndroid = {
      write: vi.fn((b: string, first: boolean) => {
        if (first) got.length = 0;
        for (const c of atob(b)) got.push(c.charCodeAt(0));
        return true;
      }),
      save: () => window.habitSaved!(result),
    };
    return got;
  };

  it('큰 파일을 나눠 보내도 그대로 이어진다', async () => {
    const got = app('saved');
    const bytes = Uint8Array.from({ length: 1_700_001 }, (_, i) => (i * 7) % 256);
    expect(await saveFile('a.zip', 'application/zip', bytes)).toBe(true);
    expect(window.HabitAndroid!.write).toHaveBeenCalledTimes(3);
    expect(got.length).toBe(bytes.length);
    expect(got.every((b, i) => b === bytes[i])).toBe(true);
  });

  it('취소하면 false, 실패하면 오류', async () => {
    app('cancelled');
    expect(await saveFile('a.zip', 'application/zip', new Uint8Array([1]))).toBe(false);
    app('failed');
    await expect(saveFile('a.zip', 'application/zip', new Uint8Array([1]))).rejects.toThrow();
  });
});

describe('saveFile (아이폰 홈 화면 앱)', () => {
  const phone = (share: () => Promise<void>) => vi.stubGlobal('navigator', { standalone: true, canShare: () => true, share });
  afterEach(() => vi.unstubAllGlobals());

  it('공유 창으로 저장하고, 닫으면 false', async () => {
    const share = vi.fn(async () => {});
    phone(share);
    expect(await saveFile('a.zip', 'application/zip', new Uint8Array([1]))).toBe(true);
    expect(share).toHaveBeenCalledTimes(1);
    phone(async () => {
      throw new DOMException('', 'AbortError');
    });
    expect(await saveFile('a.zip', 'application/zip', new Uint8Array([1]))).toBe(false);
  });
});

describe('뒤로 가기', () => {
  it('열린 창이 있으면 Escape 를 보내고 탭은 그대로 둔다', () => {
    const home = vi.fn(() => true);
    const off = installBack(home);
    document.body.innerHTML = '<div role="dialog"></div>';
    const key = vi.fn();
    window.addEventListener('keydown', key, { once: true });
    expect(window.habitBack!()).toBe(true);
    expect(key.mock.calls[0][0].key).toBe('Escape');
    expect(home).not.toHaveBeenCalled();
    off();
    expect(window.habitBack).toBeUndefined();
  });

  it('첫 인사와 홈에서는 앱이 물러나게 둔다', () => {
    installBack(() => false);
    document.body.innerHTML = '<div role="dialog" class="habit-intro"></div>';
    expect(window.habitBack!()).toBe(false);
  });
});
