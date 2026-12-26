import { useState, type CSSProperties } from 'react';
import { Button } from 'white-ds';
import { Check as CheckMark } from 'lucide-react';
import { useHabit, type StageUp } from '../state/HabitProvider';
import { Screen } from '../ui/Screen';
import { AddGoalButton } from '../ui/AddGoalButton';
import { WeekStrip, weekDays } from '../ui/WeekStrip';
import { SleepyEmpty } from '../ui/SleepyEmpty';
import { notifyError, SAVE_FAILED } from '../ui/notify';
import { useUncheck } from '../ui/UncheckDialog';
import { useLongPress } from '../ui/useLongPress';
import { Mongle } from '../art/Mongle';
import { FlameIcon } from '../art/icons';
import { CHARACTERS } from '../domain/character';
import { currentStreak, dayProgress, indexChecks, isScheduled, nextScheduledDay, type CheckIndex } from '../domain/rules';
import { dayOfWeek } from '../domain/dates';
import { stageOf, totalDone } from '../domain/stage';
import { DAY_NAMES, metaText } from '../ui/daysLabel';
import { CheckSheet } from './CheckSheet';
import { GoalSheet } from './GoalSheet';
import type { Check, Goal } from '../domain/types';
import './today.css';

const dateTitle = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일 ${DAY_NAMES[dayOfWeek(d)]}요일`;

const summaryText = (done: number, total: number, past: boolean) =>
  done === 0 ? (past ? '이날 완료한 목표가 없어요' : '아직 완료한 목표가 없어요') : `${past ? '이날' : '오늘'} 목표 ${done}개를 ${done === total ? '모두 ' : ''}완료했어요`;

/** 지난 날의 목표 줄: 연속 일수 대신 그날 남긴 것 */
const pastText = (check?: Check) => (check ? check.memo || check.link || '완료했어요' : '완료하지 않았어요');

function GoalRow({ goal, idx, today, past, check, onOpen, onToggle }: { goal: Goal; idx: CheckIndex; today: string; past: boolean; check?: Check; onOpen: () => void; onToggle: () => void }) {
  const c = CHARACTERS[goal.character];
  const streak = currentStreak(goal, idx, today);
  const press = useLongPress(onOpen);
  return (
    <li className="habit-card habit-goal-row">
      <button type="button" className="habit-goal-row__main" {...press}>
        <span className="habit-goal-row__icon" style={{ backgroundColor: c.tint }}>
          <Mongle kind={goal.character} stage={0} size={34} shadow={false} />
        </span>
        <span className="habit-goal-row__text">
          <span className="habit-goal-row__name">{goal.name}</span>
          {past ? (
            <span className="habit-goal-row__note">{pastText(check)}</span>
          ) : (
            <span className="habit-goal-row__meta" data-active={streak > 0 || undefined}>
              <FlameIcon size={14} />
              {metaText(streak, goal.days, Boolean(check?.link))}
            </span>
          )}
        </span>
      </button>
      <button
        type="button"
        role="checkbox"
        aria-checked={Boolean(check)}
        aria-label={`${goal.name} 완료`}
        className="habit-goal-row__check"
        style={{ '--habit-check': c.color } as CSSProperties}
        onClick={onToggle}
      >
        <CheckMark size={14} strokeWidth={4} aria-hidden="true" />
      </button>
    </li>
  );
}

export function TodayScreen({ onStageUp }: { onStageUp: (s: StageUp) => void }) {
  const { goals, checks, today, check } = useHabit();
  const uncheck = useUncheck();
  const [sheetGoal, setSheetGoal] = useState<Goal | null>(null);
  const [creating, setCreating] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  // 고른 지난 날. 자정이 지나 이번 주에서 벗어나면 오늘로 돌아온다
  const day = picked && picked < today && weekDays(today).includes(picked) ? picked : today;
  const past = day !== today;
  const idx = indexChecks(checks);
  const due = goals.filter((g) => isScheduled(g, day));
  const progress = dayProgress(goals, idx, day);
  const isDone = (g: Goal) => idx.has(`${g.id}|${day}`);

  const toggle = async (g: Goal) => {
    const existing = checks.find((x) => x.goalId === g.id && x.date === day);
    if (existing) return uncheck.request(existing);
    try {
      if (g.photoRequired) return setSheetGoal(g);
      const r = await check(g.id, day);
      if (r.stageUp) onStageUp(r.stageUp);
    } catch (e) {
      notifyError(e, SAVE_FAILED);
    }
  };

  if (goals.length === 0) {
    return (
      <Screen title={dateTitle(today)} className="habit-today">
        <WeekStrip today={today} allDone={() => false} dim />
        <SleepyEmpty
          title="아직 목표가 없어요"
          description={'목표를 만들고 매일 완료 체크를 해 보세요.\n완료할 때마다 목표 캐릭터가 조금씩 자라요.'}
          action={
            <Button size="lg" fullWidth onClick={() => setCreating(true)}>
              첫 목표 만들기
            </Button>
          }
        />
        <GoalSheet open={creating} onOpenChange={setCreating} first />
      </Screen>
    );
  }

  const week = (
    <WeekStrip
      today={today}
      selected={day}
      onSelect={(d) => setPicked(d === today ? null : d)}
      allDone={(d) => {
        const p = dayProgress(goals, idx, d);
        return p.total > 0 && p.done === p.total;
      }}
    />
  );

  const addGoal = (
    <>
      <AddGoalButton onClick={() => setCreating(true)} />
      <GoalSheet open={creating} onOpenChange={setCreating} />
    </>
  );

  if (due.length === 0) {
    const next = nextScheduledDay(goals, today);
    const beforeGoals = goals.every((g) => g.createdAt > day);
    return (
      <Screen title={dateTitle(day)} className="habit-today">
        {week}
        {past ? (
          <SleepyEmpty title={beforeGoals ? '이날은 목표가 없었어요' : '이날은 쉬는 날이에요'} description={beforeGoals ? '목표를 만들기 전이에요.' : '완료할 목표가 없는 날이에요.'} />
        ) : (
          <SleepyEmpty title="오늘은 쉬는 날이에요" description={`연속 완료는 그대로 이어져요.${next ? `\n다음 목표는 ${DAY_NAMES[dayOfWeek(next)]}요일에 있어요.` : ''}`} />
        )}
        {addGoal}
      </Screen>
    );
  }

  const firstDone = due.find(isDone) ?? due[0];
  return (
    <Screen title={dateTitle(day)} className="habit-today">
      {week}
      <section className="habit-card habit-today-summary" aria-label={past ? '이날 진행' : '오늘 진행'}>
        <div>
          <p className="habit-today-summary__count">
            <strong>{progress.done}</strong> / {progress.total} 완료
          </p>
          <p className="habit-today-summary__text">{summaryText(progress.done, progress.total, past)}</p>
        </div>
        <span className="habit-today-summary__char">
          <Mongle kind={firstDone.character} stage={stageOf(totalDone(checks, firstDone.id))} face={progress.done > 0 ? 'happy' : 'basic'} size={41} />
        </span>
      </section>
      <ul className="habit-today-list">
        {due.map((g) => (
          <GoalRow key={g.id} goal={g} idx={idx} today={today} past={past} check={checks.find((x) => x.goalId === g.id && x.date === day)} onOpen={() => setSheetGoal(g)} onToggle={() => toggle(g)} />
        ))}
      </ul>
      <p className="habit-today-hint">목표를 길게 누르면 메모나 링크를 함께 남길 수 있어요</p>
      {addGoal}
      {uncheck.dialog}
      {sheetGoal && (
        <CheckSheet
          goal={sheetGoal}
          date={day}
          open
          onOpenChange={(o) => !o && setSheetGoal(null)}
          onStageUp={onStageUp}
        />
      )}
    </Screen>
  );
}
