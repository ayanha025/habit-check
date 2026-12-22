import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { BottomNavigation, BottomNavigationItem, Button, Loading, ToastProvider } from 'white-ds';
import { Calendar, House, Pencil, Signal } from 'lucide-react';
import { HabitProvider, useHabit, type StageUp } from './state/HabitProvider';
import { openIdbStore } from './store/idbStore';
import type { HabitStore } from './store/HabitStore';
import { TodayScreen } from './screens/TodayScreen';
import { CalendarScreen } from './screens/CalendarScreen';
import { RecordScreen } from './screens/RecordScreen';
import { GoalsScreen } from './screens/GoalsScreen';
import { Intro } from './screens/Intro';
import { Celebration } from './screens/Celebration';
import { usePref } from './state/usePrefs';
import { SleepyEmpty } from './ui/SleepyEmpty';
import { readable } from './ui/notify';
import { installBack } from './native/back';

export type Tab = 'today' | 'calendar' | 'record' | 'goals';
const TABS: { id: Tab; label: string; icon: ReactElement }[] = [
  { id: 'today', label: '홈', icon: <House /> },
  { id: 'calendar', label: '달력', icon: <Calendar /> },
  { id: 'record', label: '기록', icon: <Pencil /> },
  { id: 'goals', label: '목표', icon: <Signal /> },
];

/** 앱을 켤 때 한 번만 나온다. 탭을 옮길 때는 나오지 않는다 */
const FullLoading = () => (
  <div className="habit-full">
    <Loading size="lg" />
  </div>
);

const LoadFailed = ({ onRetry, error }: { onRetry: () => void; error: unknown }) => (
  <div className="habit-full">
    <SleepyEmpty
      role="alert"
      title="기록을 불러오지 못했어요"
      description={readable(error, '잠시 뒤에 다시 시도해 주세요.')}
      action={
        <Button size="lg" fullWidth onClick={onRetry}>
          다시 시도
        </Button>
      }
    />
  </div>
);

function Shell() {
  const { ready, goals, error, retry } = useHabit();
  const [tab, setTab] = useState<Tab>('today');
  const [stageUp, setStageUp] = useState<StageUp | null>(null);
  const [onboarded, setOnboarded] = usePref('onboarded');
  const tabRef = useRef(tab);
  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);
  useEffect(
    () =>
      installBack(() => {
        if (tabRef.current === 'today') return false;
        setTab('today');
        return true;
      }),
    [],
  );
  if (!ready) return <FullLoading />;
  if (error) return <LoadFailed error={error} onRetry={retry} />;
  if (!onboarded) return <Intro onDone={() => setOnboarded(true)} />;
  const upGoal = stageUp && goals.find((g) => g.id === stageUp.goalId);
  return (
    <>
      {tab === 'today' && <TodayScreen onStageUp={setStageUp} />}
      {tab === 'calendar' && <CalendarScreen onStageUp={setStageUp} />}
      {tab === 'record' && <RecordScreen />}
      {tab === 'goals' && <GoalsScreen />}
      <div className="habit-tabbar">
        <BottomNavigation aria-label="주 메뉴">
          {TABS.map((t) => (
            <BottomNavigationItem key={t.id} icon={t.icon} label={t.label} selected={tab === t.id} onClick={() => setTab(t.id)} />
          ))}
        </BottomNavigation>
      </div>
      {stageUp && upGoal && <Celebration goal={upGoal} stage={stageUp.stage} total={stageUp.total} onClose={() => setStageUp(null)} />}
    </>
  );
}

export function AppWithStore({ store, today }: { store: HabitStore; today?: string }) {
  return (
    <ToastProvider offset={60}>
      <HabitProvider store={store} today={today}>
        <Shell />
      </HabitProvider>
    </ToastProvider>
  );
}

export function App() {
  const [store, setStore] = useState<HabitStore | null>(null);
  const [error, setError] = useState<unknown>(null);
  const open = useCallback(() => {
    setError(null);
    openIdbStore().then(setStore, (e: unknown) => setError(e ?? new Error()));
  }, []);
  useEffect(() => open(), [open]);
  if (error) return <LoadFailed error={error} onRetry={open} />;
  if (!store) return <FullLoading />;
  return <AppWithStore store={store} />;
}
