import { useState } from 'react';
import { Button, IconButton } from 'white-ds';
import { ChevronRight, Plus } from 'lucide-react';
import { useHabit } from '../state/HabitProvider';
import { Screen } from '../ui/Screen';
import { CHARACTERS } from '../domain/character';
import { Mongle } from '../art/Mongle';
import { DAY_NAMES, daysLabel } from '../ui/daysLabel';
import { SleepyEmpty } from '../ui/SleepyEmpty';
import { addDays, dayOfWeek } from '../domain/dates';
import { indexChecks } from '../domain/rules';
import { checkKey } from '../domain/types';
import { GoalSheet } from './GoalSheet';
import { BackupCard } from './BackupCard';
import type { Goal } from '../domain/types';
import './goals.css';

const daysText = (days: number[], done: string[]) => `반복 요일 ${daysLabel(days)}${done.length ? `, 이번 주 완료 ${done.join(' · ')}` : ''}`;

export function GoalsScreen() {
  const { goals, checks, today } = useHabit();
  const idx = indexChecks(checks);
  const sunday = addDays(today, -dayOfWeek(today));
  const [editing, setEditing] = useState<Goal | null>(null);
  const [creating, setCreating] = useState(false);
  return (
    <Screen title="목표" className="habit-goals">
      {goals.length === 0 && (
        <SleepyEmpty
          compact
          title="아직 목표가 없어요"
          description={'목표를 만들고 매일 완료 체크를 해 보세요.\n완료할 때마다 목표 캐릭터가 조금씩 자라요.'}
          action={
            <Button size="lg" fullWidth onClick={() => setCreating(true)}>
              첫 목표 만들기
            </Button>
          }
        />
      )}
      {goals.length > 0 && (
        <ul className="habit-goal-list">
          {goals.map((g) => {
            const c = CHARACTERS[g.character];
            return (
              <li key={g.id}>
                <button type="button" className="habit-card habit-goal-item" aria-label={`${g.name} 고치기`} onClick={() => setEditing(g)}>
                  <span className="habit-goal-row__icon" style={{ backgroundColor: c.tint }}>
                    <Mongle kind={g.character} stage={0} size={34} shadow={false} />
                  </span>
                  <span className="habit-goal-item__text">
                    <span className="habit-goal-row__name">{g.name}</span>
                    <span
                      className="habit-goal-item__days"
                      role="img"
                      aria-label={daysText(
                        g.days,
                        DAY_NAMES.filter((_, d) => g.days.includes(d) && idx.has(checkKey(g.id, addDays(sunday, d)))),
                      )}
                    >
                      {/* 쉬는 요일은 회색, 하는 요일은 목표 색 글자, 이번 주에 완료한 요일은 연한 원 바탕 */}
                      {DAY_NAMES.map((n, d) => {
                        const due = g.days.includes(d);
                        const done = due && idx.has(checkKey(g.id, addDays(sunday, d)));
                        return (
                          <span key={d} className="habit-goal-item__day" data-done={done || undefined} style={due ? { color: c.text, backgroundColor: done ? c.tint : undefined } : undefined}>
                            {n}
                          </span>
                        );
                      })}
                    </span>
                  </span>
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <BackupCard />
      {goals.length > 0 && <IconButton className="habit-goals__add" aria-label="목표 추가" icon={<Plus />} onClick={() => setCreating(true)} />}
      <GoalSheet open={creating} onOpenChange={setCreating} first={goals.length === 0} />
      <GoalSheet goal={editing ?? undefined} open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} />
    </Screen>
  );
}
