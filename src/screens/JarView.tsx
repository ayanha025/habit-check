import { useMemo } from 'react';
import { useHabit } from '../state/HabitProvider';
import { allDoneStreak, indexChecks } from '../domain/rules';
import { layoutPile } from '../domain/pile';
import { Mongle } from '../art/Mongle';
import { FlameIcon } from '../art/icons';
import { SleepyEmpty } from '../ui/SleepyEmpty';

const W = 360;
const H = 280;

export function JarView({ range, monthName }: { range: { from: string; to: string }; monthName: string }) {
  const { goals, checks, today } = useHabit();
  const idx = indexChecks(checks);
  const inMonth = checks.filter((c) => c.date >= range.from && c.date <= range.to).sort((a, b) => a.checkedAt.localeCompare(b.checkedAt));
  const byGoal = new Map(goals.map((g) => [g.id, g]));
  const current = allDoneStreak(goals, idx, today);
  const pile = useMemo(
    () => layoutPile(inMonth.filter((c) => byGoal.has(c.goalId)), { width: W, radius: 22, seed: Number(range.from.replaceAll('-', '')), maxHeight: H - 8 }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 체크 목록이 바뀔 때만 다시 쌓는다
    [checks, goals, range.from],
  );

  // 아직 한 번도 완료하지 않았을 때. 이번 달만 비었으면 평소 모양으로 0을 보여 준다
  if (checks.length === 0)
    return (
      <section className="habit-jar" aria-label={`${monthName} 모아 보기`}>
        <p className="habit-jar__big">
          <strong>0</strong>번
        </p>
        <p className="habit-jar__caption">{monthName}에 목표를 완료한 횟수</p>
        <SleepyEmpty title="첫 완료를 기다리고 있어요" description={'목표를 완료할 때마다\n그 목표의 캐릭터가 하나씩 쌓여요.'} />
      </section>
    );

  return (
    <section className="habit-jar" aria-label={`${monthName} 모아 보기`}>
      <p className="habit-jar__big">
        <strong>{inMonth.length}</strong>번
      </p>
      <p className="habit-jar__caption">{monthName}에 목표를 완료한 횟수</p>
      <p className="habit-pill habit-jar__streak">
        <FlameIcon />
        현재 {current}일 연속 달성
      </p>
      <ul className="habit-jar__legend" aria-label="목표별 완료 횟수">
        {goals.map((g) => (
          <li key={g.id} className="habit-pill">
            <Mongle kind={g.character} face="none" shadow={false} size={18} />
            <span className="habit-pill__name">{g.name}</span> <strong>{inMonth.filter((c) => c.goalId === g.id).length}</strong>
          </li>
        ))}
      </ul>
      <p className="habit-jar__hint">목표를 완료할 때마다 그 목표의 캐릭터가 하나씩 쌓여요</p>
      <svg className="habit-jar__pile" viewBox={`0 ${-H} ${W} ${H}`} aria-hidden="true">
        {pile.map((p, i) => {
          const g = byGoal.get(p.item.goalId)!;
          const s = p.r * 2.3;
          return (
            <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`}>
              <Mongle kind={g.character} face="none" shadow={false} size={s} x={-s / 2} y={-s / 2} />
            </g>
          );
        })}
      </svg>
    </section>
  );
}
