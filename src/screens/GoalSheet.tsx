import { useLayoutEffect, useRef, useState } from 'react';
import { BottomSheet, Button, Dialog, Switch, TextField } from 'white-ds';
import { useHabit } from '../state/HabitProvider';
import { CHARACTERS, CHARACTER_ORDER, pickCharacter, type CharacterKind } from '../domain/character';
import { newId } from '../store/id';
import type { Goal } from '../domain/types';
import { Mongle } from '../art/Mongle';
import { DAY_NAMES } from '../ui/daysLabel';
import { notifyError, SAVE_FAILED } from '../ui/notify';
import './goals.css';

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

export function GoalSheet({ goal: goalProp, open, onOpenChange, first: firstProp = false }: { goal?: Goal; open: boolean; onOpenChange: (o: boolean) => void; first?: boolean }) {
  const { goals, today, saveGoal, deleteGoal } = useHabit();
  // 열 때의 목표를 닫히는 동안에도 그대로 쓴다(제목 · 버튼이 바뀌어 보이지 않게)
  const [{ goal, first }, setShown] = useState({ goal: goalProp, first: firstProp });
  const [name, setName] = useState('');
  const [character, setCharacter] = useState<CharacterKind>('bread');
  const [days, setDays] = useState<number[]>(ALL_DAYS);
  const [photoRequired, setPhotoRequired] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false); // 같은 틱의 두 번 누름까지 막는다

  useLayoutEffect(() => {
    if (!open) return;
    const goal = goalProp;
    setShown({ goal, first: firstProp });
    setName(goal?.name ?? '');
    setCharacter(goal?.character ?? pickCharacter(goals.map((g) => g.character)));
    setDays(goal?.days ?? ALL_DAYS);
    setPhotoRequired(goal?.photoRequired ?? false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 열 때만 채운다
  }, [open]);

  const valid = name.trim().length > 0 && days.length > 0;
  const toggleDay = (d: number) => setDays((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d].sort()));

  const fail = (e: unknown) => notifyError(e, SAVE_FAILED);

  const save = async () => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    try {
      await saveGoal({
        id: goal?.id ?? newId(),
        name: name.trim(),
        character,
        days,
        photoRequired,
        order: goal?.order ?? Math.max(-1, ...goals.map((g) => g.order)) + 1,
        createdAt: goal?.createdAt ?? today,
      });
      onOpenChange(false);
    } catch (e) {
      fail(e);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!goal || busy.current) return;
    busy.current = true;
    setSaving(true);
    try {
      await deleteGoal(goal.id);
      onOpenChange(false);
    } catch (e) {
      fail(e);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  const nameField = (
    <div className="habit-field">
      <TextField label="목표" placeholder="예) 하루 한 편 글 쓰기" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />
    </div>
  );
  const charField = (
    <fieldset className="habit-field">
      <legend className="habit-field__label">캐릭터 모양</legend>
      <div className="habit-char-pick" role="radiogroup" aria-label="캐릭터 모양">
        {CHARACTER_ORDER.map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={character === k}
            aria-label={CHARACTERS[k].name}
            className="habit-char-pick__item"
            style={{ backgroundColor: CHARACTERS[k].tint }}
            onClick={() => setCharacter(k)}
          >
            <Mongle kind={k} stage={0} shadow={false} size={34} />
          </button>
        ))}
      </div>
      <p className="habit-field__help">이 목표를 완료할 때마다 고른 캐릭터가 자라요</p>
    </fieldset>
  );

  return (
    <>
      <BottomSheet
        title={goal ? '목표 고치기' : first ? '첫 목표를 만들어요' : '목표 만들기'}
        showHandle
        open={open}
        className={first ? 'habit-first-goal-sheet' : undefined}
        onOpenChange={onOpenChange}
        footer={
          goal ? (
            <>
              <Button variant="tertiary" size="lg" onClick={() => setConfirmDelete(true)}>
                목표 삭제
              </Button>
              <Button size="lg" disabled={!valid} loading={saving} onClick={save}>
                저장
              </Button>
            </>
          ) : (
            <Button size="lg" fullWidth disabled={!valid} loading={saving} onClick={save}>
              목표 만들기
            </Button>
          )
        }
      >
        {first && (
          <div className="habit-goal-sheet__intro">
            <div className="habit-goal-sheet__hero" aria-hidden="true">
              <Mongle kind={character} face="happy" size={108} />
            </div>
            <p className="habit-goal-sheet__lead">매일 하고 싶은 일을 목표로 만들어 보세요</p>
          </div>
        )}
        {charField}
        {nameField}

        <fieldset className="habit-field">
          <legend className="habit-field__label">반복 요일</legend>
          <div className="habit-days">
            {ALL_DAYS.map((d) => (
              <button key={d} type="button" role="checkbox" aria-checked={days.includes(d)} aria-label={`${DAY_NAMES[d]}요일`} className="habit-days__item" onClick={() => toggleDay(d)}>
                {DAY_NAMES[d]}
              </button>
            ))}
          </div>
          {days.length === 0 && (
            <p className="habit-field__help" data-error>
              요일을 하나 이상 골라 주세요
            </p>
          )}
        </fieldset>

        <div className="habit-switch-row">
          <div>
            <label htmlFor="habit-photo-required" className="habit-field__label">
              사진으로 인증하기
            </label>
            <span className="habit-field__help">켜면 사진을 올려야 완료돼요</span>
          </div>
          <Switch id="habit-photo-required" checked={photoRequired} onCheckedChange={setPhotoRequired} />
        </div>
      </BottomSheet>
      {goal && (
        <Dialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          tone="danger"
          title={`“${goal.name}” 목표를 삭제할까요?`}
          description="이 목표의 완료 기록과 사진도 함께 지워지고 되돌릴 수 없어요."
          cancelLabel="취소"
          confirmLabel="삭제"
          onConfirm={remove}
        />
      )}
    </>
  );
}
