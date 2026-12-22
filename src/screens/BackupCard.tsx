import { useRef, useState } from 'react';
import { Button, Dialog } from 'white-ds';
import { useHabit } from '../state/HabitProvider';
import { notify, notifyError } from '../ui/notify';
import { todayString } from '../domain/dates';
import { fromZip, toZip } from '../backup/zip';
import { saveFile } from '../native/saveFile';
import type { Dump } from '../domain/types';

export function BackupCard() {
  const { store, restore } = useHabit();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Dump | null>(null);
  const [lastExport, setLastExport] = useState(() => {
    try {
      return localStorage.getItem('habit.lastExport');
    } catch {
      return null;
    }
  });

  const exportZip = async () => {
    try {
      const day = todayString();
      const zip = toZip(await store.dump()) as Uint8Array<ArrayBuffer>;
      if (!(await saveFile(`습관체크-백업-${day}.zip`, 'application/zip', zip))) return;
      try {
        localStorage.setItem('habit.lastExport', day);
      } catch {
        /* 표시만 못 한다 */
      }
      setLastExport(day);
    } catch (e) {
      notifyError(e, '내보내지 못했어요. 다시 시도해 주세요.');
    }
  };

  const pick = async (file?: File) => {
    if (!file) return;
    try {
      setPending(fromZip(new Uint8Array(await file.arrayBuffer())));
    } catch (e) {
      notifyError(e, '불러오지 못했어요. 다시 시도해 주세요.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const fmt = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일`;

  return (
    <section className="habit-card habit-backup" aria-labelledby="habit-backup-title">
      <h2 id="habit-backup-title" className="habit-num__title">
        백업
      </h2>
      <p className="habit-backup__text">
        기록은 이 휴대폰에만 저장돼요. 휴대폰을 바꾸거나 앱을 지우면 사라지니 가끔 파일로 내보내 두세요.
        <br />
        마지막 내보내기: {lastExport ? fmt(lastExport) : '아직 없음'}
      </p>
      <div className="habit-backup__buttons">
        <Button variant="tertiary" fullWidth onClick={exportZip}>
          내보내기
        </Button>
        <Button variant="tertiary" fullWidth onClick={() => fileRef.current?.click()}>
          불러오기
        </Button>
        <input ref={fileRef} type="file" accept=".zip,application/zip" className="habit-visually-hidden" tabIndex={-1} aria-hidden="true" onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      <Dialog
        open={pending !== null}
        onOpenChange={(o) => !o && setPending(null)}
        tone="danger"
        title="백업으로 바꿀까요?"
        description={pending ? `지금 기록이 모두 지워지고 백업 파일의\n목표 ${pending.goals.length}개 · 완료 ${pending.checks.length}번으로 바뀌어요.` : ''}
        cancelLabel="취소"
        confirmLabel="바꾸기"
        onConfirm={async () => {
          if (!pending) return;
          try {
            await restore(pending);
            setPending(null);
            notify('백업을 불러왔어요.');
          } catch (e) {
            notifyError(e, '불러오지 못했어요. 다시 시도해 주세요.');
          }
        }}
      />
    </section>
  );
}
