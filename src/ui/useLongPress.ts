import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';

const HOLD_MS = 500;
const MOVE_PX = 10;

/**
 * 길게 누르면 action. 짧게 눌러도(키보드 · 화면 읽기 포함) 같은 action 을 부른다 — 길게 누르기만으로는 쓸 수 없는 사람이 있어서다.
 * 길게 눌러 이미 부른 뒤 따라오는 click 은 무시하고, 스크롤로 움직이면 취소한다.
 */
export function useLongPress(action: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const start = useRef({ x: 0, y: 0 });
  const fired = useRef(false);
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => cancel, []);
  return {
    onPointerDown: (e: PointerEvent) => {
      fired.current = false;
      if (e.button !== 0) return;
      start.current = { x: e.clientX, y: e.clientY };
      cancel();
      timer.current = setTimeout(() => {
        fired.current = true;
        action();
      }, HOLD_MS);
    },
    onPointerMove: (e: PointerEvent) => {
      if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > MOVE_PX) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    // 안드로이드 크롬은 길게 누르면 메뉴를 띄우고 click 을 보내지 않는다
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    onClick: (e: MouseEvent) => {
      cancel();
      // detail 0 은 키보드 · 화면 읽기로 누른 것이라 길게 누르기 뒤에 따라온 click 이 아니다
      if (fired.current && e.detail !== 0) {
        fired.current = false;
        return;
      }
      action();
    },
  };
}
