import { ProgressBar, ProgressRing } from 'white-ds';
import { useHabit } from '../state/HabitProvider';
import { CHARACTERS } from '../domain/character';
import { allDoneStreak, indexChecks, longestAllDoneStreak, rangeStats } from '../domain/rules';
import { stageOf, totalDone } from '../domain/stage';
import { Mongle } from '../art/Mongle';
import { FlameIcon, TrophyIcon } from '../art/icons';

const pct = (d: number, t: number) => (t ? Math.round((d / t) * 100) : 0);

export function NumbersView({ range, monthName }: { range: { from: string; to: string }; monthName: string }) {
  const { goals, checks, today } = useHabit();
  const idx = indexChecks(checks);
  const rateLabel = `${today >= range.from && today <= range.to ? '이번 달' : monthName} 달성률`;
  const stats = rangeStats(goals, idx, range.from, range.to, today);
  const rate = pct(stats.total.done, stats.total.total);
  const end = range.to < today ? range.to : today;
  const first = goals.map((g) => g.createdAt).sort()[0] ?? today;
  // 첫 목표가 가운데에 크게 선다
  const trio = [goals[1], goals[0], goals[2]].filter((g) => g !== undefined);
  return (
    <>
      <section className="habit-card habit-num-total">
        <div>
          <p className="habit-num__label">지금까지 완료한 횟수</p>
          <p className="habit-num__value">
            <strong>{checks.length}</strong>번
          </p>
        </div>
        <div className="habit-num-total__chars">
          {trio.map((g) => (
            <Mongle key={g.id} kind={g.character} stage={stageOf(totalDone(checks, g.id))} {...(g === goals[0] ? { face: 'happy', size: 63 } : { size: 54, shadow: false })} />
          ))}
        </div>
      </section>
      <section className="habit-card habit-num-rate">
        <div>
          <p className="habit-num__label">{rateLabel}</p>
          <p className="habit-num__value">
            <strong>{rate}</strong>%
          </p>
        </div>
        <ProgressRing className="habit-num-rate__donut" size="lg" value={rate} label={rateLabel}>
          <span className="habit-num-rate__text">
            <strong>{stats.total.done}</strong>/{stats.total.total}
          </span>
        </ProgressRing>
      </section>
      <div className="habit-num-streaks">
        <section className="habit-card">
          <p className="habit-num__label">
            <FlameIcon /> 현재 연속 달성
          </p>
          <p className="habit-num__value">
            <strong>{allDoneStreak(goals, idx, today)}</strong>일
          </p>
          <p className="habit-num__foot">모든 목표 완료 기준</p>
        </section>
        <section className="habit-card">
          <p className="habit-num__label">
            <TrophyIcon /> 최장 연속 달성
          </p>
          <p className="habit-num__value">
            <strong>{longestAllDoneStreak(goals, idx, first, end)}</strong>일
          </p>
          <p className="habit-num__foot">모든 목표 완료 기준</p>
        </section>
      </div>
      <section className="habit-card habit-num-goals">
        <h2 className="habit-num__title">목표별 달성률</h2>
        {goals.map((g) => {
          const s = stats.perGoal.get(g.id) ?? { done: 0, total: 0 };
          const v = pct(s.done, s.total);
          const ch = CHARACTERS[g.character];
          return (
            <div key={g.id} className="habit-num-goal">
              <div className="habit-num-goal__head">
                <Mongle kind={g.character} face="none" shadow={false} size={16} />
                <span className="habit-num-goal__name">{g.name}</span>
                <span style={{ color: ch.text }}>{v}%</span>
              </div>
              <ProgressBar className="habit-num-goal__bar" value={v} color={ch.color} label={`${g.name} 달성률`} />
              <p className="habit-num__foot">
                {s.total}일 중 {s.done}일 완료
              </p>
            </div>
          );
        })}
      </section>
    </>
  );
}
