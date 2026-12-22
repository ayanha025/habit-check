import { addDays, dayOfWeek } from '../domain/dates';
import { DAY_NAMES } from './daysLabel';

/** 보여 줄 7일. 일~토가 기본이고, 오늘이 토요일이면 오른쪽에 하루가 남게 월~일로 한 칸 민다 */
export function weekDays(today: string): string[] {
  const dow = dayOfWeek(today);
  const first = addDays(today, dow === 6 ? -5 : -dow);
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}

/** 이번 주. 오늘은 먹색 칸, 모든 목표를 완료한 날은 아래 점. 보기 전용 */
/** dim: 목표가 없을 때 오늘이 아닌 날을 흐리게 */
export function WeekStrip({ today, allDone, dim = false }: { today: string; allDone: (date: string) => boolean; dim?: boolean }) {
  return (
    <ol className="habit-week" aria-label="이번 주" data-dim={dim || undefined}>
      {weekDays(today).map((d) => {
        const isToday = d === today;
        const future = d > today;
        const done = !future && allDone(d);
        return (
          <li key={d} className="habit-week__day" data-today={isToday || undefined} data-future={future || undefined} aria-current={isToday ? 'date' : undefined}>
            <span className="habit-week__name">{isToday ? '오늘' : DAY_NAMES[dayOfWeek(d)]}</span>
            <span className="habit-week__num">{Number(d.slice(8))}</span>
            <span className="habit-week__dot" data-on={done || undefined} />
            {done && <span className="habit-visually-hidden">모든 목표 완료</span>}
          </li>
        );
      })}
    </ol>
  );
}
