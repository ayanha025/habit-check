import { useEffect, useState } from 'react';
import { BottomSheet, Button, TextField } from 'white-ds';
import { Image as ImageIcon, X } from 'lucide-react';
import type { Goal } from '../domain/types';
import { CHARACTERS } from '../domain/character';
import { useHabit, type StageUp } from '../state/HabitProvider';
import { resizeImage } from '../photo/resize';
import { Mongle } from '../art/Mongle';
import { notifyError, SAVE_FAILED } from '../ui/notify';
import { useUncheck } from '../ui/UncheckDialog';
import './check-sheet.css';

const isLink = (s: string) => /^https?:\/\//i.test(s.trim());

export function CheckSheet({ goal, date, open, onOpenChange, onStageUp }: { goal: Goal; date: string; open: boolean; onOpenChange: (o: boolean) => void; onStageUp: (s: StageUp) => void }) {
  const { checks, check, store } = useHabit();
  const uncheck = useUncheck(() => onOpenChange(false));
  const existing = checks.find((c) => c.goalId === goal.id && c.date === date);
  const [note, setNote] = useState(existing?.link ?? existing?.memo ?? '');
  const [photo, setPhoto] = useState<Blob | null>(null);
  // 저장된 사진을 X 로 지웠는지. 완료를 눌러야 실제로 지워진다
  const [removed, setRemoved] = useState(false);
  const existingPhotoId = removed ? undefined : existing?.photoId;
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const c = CHARACTERS[goal.character];

  // 새로 고른 사진 또는 저장된 사진의 미리보기 주소. 바뀌거나 닫히면 주소를 거둔다
  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    const show = (b: Blob) => {
      url = URL.createObjectURL(b);
      setPreview(url);
    };
    if (photo) show(photo);
    else if (existingPhotoId)
      store.getPhoto(existingPhotoId).then((b) => {
        if (b && !cancelled) show(b);
      });
    else setPreview(null);
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [photo, existingPhotoId, store]);

  const hasPhoto = Boolean(photo || existingPhotoId);
  const canSave = !goal.photoRequired || hasPhoto;

  const pick = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = ''; // 실패한 뒤 같은 사진을 다시 골라도 알 수 있게
    if (!file) return;
    try {
      setPhoto(await resizeImage(file));
    } catch (e) {
      notifyError(e, '사진을 올리지 못했어요. 다시 시도해 주세요.');
    }
  };

  const clearPhoto = () => {
    setPhoto(null);
    setRemoved(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      const data = isLink(note) ? { link: note.trim() } : { memo: note.trim() };
      const r = await check(goal.id, date, data, photo ?? (removed && existing?.photoId ? 'remove' : undefined));
      onOpenChange(false);
      if (r.stageUp) onStageUp(r.stageUp);
    } catch (e) {
      notifyError(e, SAVE_FAILED);
    } finally {
      setSaving(false);
    }
  };

  // 이미 완료한 목표를 고치는 중이면 '완료를 누르면 달성' 안내가 맞지 않는다
  const hint = !goal.photoRequired ? null : !hasPhoto ? '사진을 올려야 목표가 달성돼요' : existing ? null : '완료를 누르면 목표가 달성돼요';
  const title = goal.photoRequired ? '사진으로 완료 인증하기' : '메모 · 링크 남기기';

  return (
    <>
      <BottomSheet
        title={title}
        className={goal.photoRequired ? 'habit-photo-sheet' : undefined}
        showHandle
        open={open}
        onOpenChange={onOpenChange}
        footer={
          <>
            {existing ? (
              <Button variant="tertiary" size="lg" onClick={() => uncheck.request(existing)}>
                완료 취소
              </Button>
            ) : (
              <Button variant="tertiary" size="lg" onClick={() => onOpenChange(false)}>
                취소
              </Button>
            )}
            <Button size="lg" disabled={!canSave} loading={saving} onClick={save}>
              완료
            </Button>
          </>
        }
      >
        <div className="habit-check-goal" style={{ backgroundColor: c.tint }}>
          <span className="habit-check-goal__icon">
            <Mongle kind={goal.character} stage={0} size={28} shadow={false} />
          </span>
          <div>
            <p className="habit-check-goal__name">{goal.name}</p>
            {hint && <p className="habit-check-goal__hint">{hint}</p>}
          </div>
        </div>
        {hasPhoto ? (
          <div className="habit-photo-done">
            {preview && <img className="habit-photo-done__img" src={preview} alt={`${goal.name} 인증 사진`} />}
            <button type="button" className="habit-photo-done__clear" aria-label="사진 지우기" onClick={clearPhoto}>
              <X size={12} strokeWidth={3} aria-hidden="true" />
            </button>
          </div>
        ) : (
          goal.photoRequired && (
            <div className="habit-photo">
              <ImageIcon aria-hidden="true" />
              <p className="habit-photo__title">사진 1장을 넣어 주세요</p>
              <div className="habit-photo__buttons">
                <label className="habit-photo__pick">
                  앨범에서 고르기
                  <input type="file" accept="image/*" className="habit-visually-hidden" onChange={(e) => pick(e.target)} />
                </label>
                <label className="habit-photo__pick">
                  카메라로 찍기
                  <input type="file" accept="image/*" capture="environment" className="habit-visually-hidden" onChange={(e) => pick(e.target)} />
                </label>
              </div>
            </div>
          )
        )}
        <TextField label="메모 · 링크 (선택)" placeholder="링크를 붙여 넣거나 짧게 적어요" value={note} onChange={(e) => setNote(e.target.value)} />
      </BottomSheet>
      {uncheck.dialog}
    </>
  );
}
