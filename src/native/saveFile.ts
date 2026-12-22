/** 안드로이드 앱(android/MainActivity)이 넣어 주는 창구. 브라우저에는 없다 */
interface HabitAndroid {
  write(base64: string, first: boolean): boolean;
  save(name: string): void;
}
declare global {
  interface Window {
    HabitAndroid?: HabitAndroid;
    habitSaved?: (result: 'saved' | 'cancelled' | 'failed') => void;
  }
}

const CHUNK = 3 * 256 * 1024; // 3의 배수라야 나눠 보내도 base64 가 이어진다

function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** 파일로 저장한다. 사용자가 저장 위치 고르기를 취소하면 false */
export async function saveFile(name: string, type: string, bytes: Uint8Array<ArrayBuffer>): Promise<boolean> {
  const app = window.HabitAndroid;
  if (!app) {
    // 아이폰 홈 화면 앱은 내려받기가 막히는 일이 있어 공유 창(파일에 저장)을 쓴다
    if ((navigator as { standalone?: boolean }).standalone) {
      const files = [new File([bytes], name, { type })];
      if (navigator.canShare?.({ files })) {
        try {
          await navigator.share({ files });
          return true;
        } catch (e) {
          if ((e as Error).name === 'AbortError') return false;
        }
      }
    }
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(URL.revokeObjectURL, 1000, url);
    return true;
  }
  for (let i = 0; i < bytes.length; i += CHUNK) {
    if (!app.write(toBase64(bytes.subarray(i, i + CHUNK)), i === 0)) throw new Error('write failed');
  }
  const result = await new Promise<string>((resolve) => {
    window.habitSaved = resolve;
    app.save(name);
  });
  if (result === 'failed') throw new Error('save failed');
  return result === 'saved';
}
