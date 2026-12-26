import { useState } from 'react';
import { IconButton, SegmentedControl, SegmentedControlItem } from 'white-ds';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useHabit } from '../state/HabitProvider';
import { SleepyEmpty } from '../ui/SleepyEmpty';
import { Screen } from '../ui/Screen';
import { monthRange } from '../domain/dates';
import { JarView } from './JarView';
import { NumbersView } from './NumbersView';
import './record.css';

const shift = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}`;
};

export function RecordScreen() {
  const { today, checks } = useHabit();
  const empty = checks.length === 0;
  const [month, setMonth] = useState(today.slice(0, 7));
  const [view, setView] = useState<'jar' | 'numbers'>('jar');
  const range = monthRange(month);
  const monthName = `${Number(month.slice(5))}월`;
  return (
    <Screen
      title="기록"
      className="habit-record"
      white={view === 'jar'}
      action={
        <div className="habit-month-nav">
          <IconButton size="sm" aria-label="이전 달" icon={<ChevronLeft />} onClick={() => setMonth(shift(month, -1))} />
          <span>{monthName}</span>
          <IconButton size="sm" aria-label="다음 달" icon={<ChevronRight />} disabled={month >= today.slice(0, 7)} onClick={() => setMonth(shift(month, 1))} />
        </div>
      }
    >
      <div>
        <SegmentedControl aria-label="보기" value={view} onValueChange={(v) => setView(v as 'jar' | 'numbers')}>
          <SegmentedControlItem value="jar">모아 보기</SegmentedControlItem>
          <SegmentedControlItem value="numbers">숫자로 보기</SegmentedControlItem>
        </SegmentedControl>
      </div>
      {view === 'jar' ? (
        <JarView range={range} monthName={monthName} />
      ) : empty ? (
        <SleepyEmpty title="아직 완료한 기록이 없어요" description={'목표를 완료하면 달성률과\n연속 달성을 볼 수 있어요.'} />
      ) : (
        <NumbersView range={range} monthName={monthName} />
      )}
    </Screen>
  );
}
