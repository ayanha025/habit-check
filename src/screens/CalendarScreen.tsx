import { useState, type CSSProperties } from 'react';
import { Button, Calendar, Chip, ProgressRing, Tooltip } from 'white-ds';
import { Check as CheckMark } from 'lucide-react';
import { useHabit, type StageUp } from '../state/HabitProvider';
import { Screen } from '../ui/Screen';
import { Mongle } from '../art/Mongle';
import { CHARACTERS } from '../domain/character';
import { dayProgress, indexChecks, isScheduled } from '../domain/rules';
import { dayOfWeek, monthRange } from '../domain/dates';
import { DAY_NAMES } from '../ui/daysLabel';
import { notifyError, SAVE_FAILED } from '../ui/notify';
import { useUncheck } from '../ui/UncheckDialog';
import { usePref } from '../state/usePrefs';
import { CheckSheet } from './CheckSheet';
import { GoalSheet } from './GoalSheet';
import type { Goal } from '../domain/types';
import './calendar.css';

const dayTitle = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일 ${DAY_NAMES[dayOfWeek(d)]}요일`;
/** 안내 말풍선 꼭지가 고른 날 바로 아래를 가리키게 하는 자리: 몇째 줄 · 몇째 칸 */
const cellOf = (d: string) => {
  const col = dayOfWeek(d);
  return { '--habit-tip-col': col, '--habit-tip-row': Math.floor((Number(d.slice(8)) - 1 + dayOfWeek(`${d.slice(0, 7)}-01`)) / 7) } as CSSProperties;
};

export function CalendarScreen({ onStageUp }: { onStageUp: (s: StageUp) => void }) {
  const { goals, checks, today, check } = useHabit();
  const uncheck = useUncheck();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [picked, setPicked] = useState<string | null>(null);
  const [day, setDay] = useState<string>(today);
  const [sheet, setSheet] = useState<Goal | null>(null);
  const [creating, setCreating] = useState(false);
  const [tipSeen, setTipSeen] = usePref('ringTipSeen');
  const idx = indexChecks(checks);
  const { from, to } = monthRange(month);
  const one = goals.find((g) => g.id === picked) ?? null;
  const doneDays = (g: Goal) => checks.filter((c) => c.goalId === g.id && c.date >= from && c.date <= to).length;
  const isDone = (g: Goal, d: string) => idx.has(`${g.id}|${d}`);

  const label = (d: string) => {
    if (d > today) return undefined;
    if (one) return isScheduled(one, d) ? (isDone(one, d) ? '완료' : '안 함') : '쉬는 날';
    const p = dayProgress(goals, idx, d);
    return p.total ? `${p.total}개 중 ${p.done}개 완료` : '쉬는 날';
  };

  const dayGoals = goals.filter((g) => isScheduled(g, day) && (!one || g.id === one.id));
  const dayDone = dayGoals.filter((g) => isDone(g, day)).length;

  const toggle = async (g: Goal) => {
    const existing = checks.find((x) => x.goalId === g.id && x.date === day);
    if (existing) return uncheck.request(existing);
    try {
      if (g.photoRequired) return setSheet(g);
      const r = await check(g.id, day);
      if (r.stageUp) onStageUp(r.stageUp);
    } catch (e) {
      notifyError(e, SAVE_FAILED);
    }
  };

  return (
    <Screen title="달력" className="habit-calendar-screen">
      {goals.length > 0 && (
        <>
          <div className="habit-chips" role="group" aria-label="목표 고르기">
            <span className="habit-chips__item">
              <Chip variant="choice" size="sm" selected={!picked} onSelectedChange={() => setPicked(null)}>
                전체
              </Chip>
            </span>
            {goals.map((g) => (
              <span key={g.id} className="habit-chips__item">
                <Chip variant="choice" size="sm" selected={picked === g.id} onSelectedChange={(s) => setPicked(s ? g.id : null)}>
                  <span className="habit-chips__label">{g.name}</span>
                </Chip>
              </span>
            ))}
          </div>

          <section className="habit-card habit-month-counts" aria-label="이번 달 목표별 완료일">
            {goals.map((g) => (
              <div key={g.id} className="habit-month-counts__item" data-dim={(one && one.id !== g.id) || undefined}>
                <span className="habit-month-counts__icon">
                  <Mongle kind={g.character} stage={0} shadow={false} size={28} />
                </span>
                <strong>{doneDays(g)}일</strong>
                <span className="habit-month-counts__name">{g.name}</span>
              </div>
            ))}
          </section>
        </>
      )}

      <section className="habit-card habit-calendar" data-mode={one ? 'one' : 'all'} style={one ? ({ '--habit-sel': CHARACTERS[one.character].tint } as CSSProperties) : undefined}>
        <Calendar
          month={month}
          onMonthChange={setMonth}
          today={today}
          max={today}
          value={day}
          onValueChange={setDay}
          getDayLabel={label}
          renderDayBackdrop={
            one
              ? undefined
              : (d) => {
                  if (d > today) return null;
                  const due = goals.filter((g) => isScheduled(g, d));
                  return due.length ? <ProgressRing size="sm" thickness={2.5} decorative segments={due.map((g) => ({ color: CHARACTERS[g.character].color, done: isDone(g, d) }))} /> : null;
                }
          }
          renderDay={one ? (d) => (d <= today && isScheduled(one, d) && isDone(one, d) ? <Mongle kind={one.character} stage={0} shadow={false} size={16} /> : null) : undefined}
        />
        {!one && !tipSeen && goals.length > 0 && day.startsWith(month) && (
          <div className="habit-ring-tip" style={cellOf(day)}>
            <Tooltip
              content="날짜 둘레 색은 그날 완료한 목표예요"
              side="bottom"
              className="habit-ring-tip__bubble"
              showClose
              closeLabel="안내 닫기"
              defaultOpen
              onOpenChange={(o) => !o && setTipSeen(true)}
            >
              <button type="button" className="habit-ring-tip__anchor" aria-label="달력 고리 안내" />
            </Tooltip>
          </div>
        )}
      </section>

      <section className="habit-card habit-day" aria-labelledby="habit-day-title">
        <div className="habit-day__head">
          <h2 id="habit-day-title" className="habit-day__title">
            {dayTitle(day)}
          </h2>
          {dayGoals.length > 0 && <span className="habit-day__badge">{one ? (dayDone ? '완료' : '안 함') : `${dayDone}개 완료`}</span>}
        </div>
        {goals.length === 0 ? (
          <>
            <p className="habit-day__empty">{'아직 목표가 없어요.\n목표를 만들면 완료한 날이 달력에 표시돼요.'}</p>
            <Button size="lg" fullWidth onClick={() => setCreating(true)}>
              첫 목표 만들기
            </Button>
          </>
        ) : (
          dayGoals.length === 0 && <p className="habit-day__empty">이날은 쉬는 날이에요.</p>
        )}
        {dayGoals.length > 0 && (
          <ul className="habit-day__list">
            {dayGoals.map((g) => {
              const c = checks.find((x) => x.goalId === g.id && x.date === day);
              const done = Boolean(c);
              return (
                <li key={g.id} className="habit-day__row">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={done}
                    aria-label={`${g.name} 완료`}
                    className="habit-day__check"
                    style={{ '--habit-check': CHARACTERS[g.character].color } as CSSProperties}
                    onClick={() => toggle(g)}
                  >
                    <CheckMark size={12} strokeWidth={3.5} aria-hidden="true" />
                  </button>
                  <button type="button" className="habit-day__text" onClick={() => setSheet(g)}>
                    <span className="habit-day__name">{g.name}</span>
                    {(c?.memo || c?.link) && <span className="habit-day__memo">{c.memo ?? c.link}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <GoalSheet open={creating} onOpenChange={setCreating} first={goals.length === 0} />
      {uncheck.dialog}
      {sheet && <CheckSheet goal={sheet} date={day} open onOpenChange={(o) => !o && setSheet(null)} onStageUp={onStageUp} />}
    </Screen>
  );
}
