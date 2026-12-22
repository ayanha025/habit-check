import { useCallback, useState } from 'react';

/** 이 기기에만 남기는 작은 설정. 저장이 막힌 브라우저(사생활 보호 모드)에서도 앱이 돌아가게 한다 */
export function usePref(key: string): [boolean, (v: boolean) => void] {
  const full = `habit.${key}`;
  const [value, setValue] = useState(() => {
    try {
      return localStorage.getItem(full) === '1';
    } catch {
      return false;
    }
  });
  const set = useCallback(
    (v: boolean) => {
      setValue(v);
      try {
        localStorage.setItem(full, v ? '1' : '0');
      } catch {
        /* 저장 못 해도 이번 실행에서는 기억한다 */
      }
    },
    [full],
  );
  return [value, set];
}
