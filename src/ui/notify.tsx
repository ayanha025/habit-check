import { toast } from 'white-ds';
import { CircleAlert } from 'lucide-react';

/** 저장소 · 브라우저가 준 영어 오류는 그대로 보이지 않는다. 앱이 적은 한국어 안내만 보이고, 아니면 기본 문구 */
export const readable = (e: unknown, fallback: string) => (e instanceof Error && /[가-힣]/.test(e.message) ? e.message : fallback);

export const SAVE_FAILED = '저장하지 못했어요. 다시 시도해 주세요.';

/** 알림 높이 48 + 시트와의 간격 16 + 화면 위 여백 24 */
const ROOM = 88;

/** 시트가 열려 있으면 입력칸과 버튼을 가리지 않게 시트 바로 위에, 자리가 없거나 첫 목표 시트(위에 인사가 있음)면 화면 맨 위에 둔다 */
function place() {
  const root = document.documentElement;
  const sheet = document.querySelector<HTMLElement>('.ds-bottom-sheet[data-state="open"]');
  root.removeAttribute('data-toast-place');
  if (!sheet) return;
  const top = sheet.getBoundingClientRect().top;
  if (top < ROOM || sheet.classList.contains('habit-first-goal-sheet')) {
    root.dataset.toastPlace = 'top';
  } else {
    root.dataset.toastPlace = 'above-sheet';
    root.style.setProperty('--habit-toast-bottom', `${Math.round(window.innerHeight - top + 16)}px`);
  }
}

export function notify(message: string) {
  place();
  toast({ message });
}

export function notifyError(e: unknown, fallback: string) {
  place();
  toast({ message: readable(e, fallback), icon: <CircleAlert /> });
}
