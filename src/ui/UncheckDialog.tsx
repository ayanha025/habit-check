import { useCallback, useState } from 'react';
import { Dialog } from 'white-ds';
import { useHabit } from '../state/HabitProvider';
import type { Check } from '../domain/types';
import { notifyError, SAVE_FAILED } from './notify';

/** 완료를 취소하면 같이 지워지는 것. '메모와 사진도' 처럼 읽는다. 없으면 null */
export function lostWith(check: Check): string | null {
  const note = check.link ? '링크' : check.memo ? '메모' : '';
  if (note && check.photoId) return `${note}와 사진도`;
  return note ? `${note}도` : check.photoId ? '사진도' : null;
}

/** 완료 취소. 남긴 메모 · 링크 · 사진이 있으면 먼저 묻고, 없으면 바로 취소한다 */
export function useUncheck(onDone?: () => void) {
  const { uncheck } = useHabit();
  const [asked, setAsked] = useState<Check | null>(null);
  const [open, setOpen] = useState(false);

  const run = useCallback(
    async (c: Check) => {
      try {
        await uncheck(c.goalId, c.date);
        onDone?.();
      } catch (e) {
        notifyError(e, SAVE_FAILED);
      }
    },
    [uncheck, onDone],
  );
  const request = (c: Check) => {
    if (!lostWith(c)) return run(c);
    setAsked(c);
    setOpen(true);
  };
  const dialog = asked && (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      tone="danger"
      title="완료를 취소할까요?"
      description={`남긴 ${lostWith(asked)} 함께 지워지고 되돌릴 수 없어요.`}
      cancelLabel="그대로 두기"
      confirmLabel="완료 취소"
      onConfirm={() => run(asked)}
    />
  );
  return { request, dialog };
}
