import type { ReactNode } from 'react';
import { EmptyState } from 'white-ds';
import { Mongle } from '../art/Mongle';
import './sleepy-empty.css';

/** 자는 캐릭터 + 안내 + (있으면) 버튼. 목표가 없을 때 · 쉬는 날 · 불러오기 실패가 같이 쓴다. 설명의 \n 은 줄바꿈 */
export function SleepyEmpty({ title, description, action, compact = false, role }: { title: string; description: string; action?: ReactNode; compact?: boolean; role?: 'alert' }) {
  return (
    <div className="habit-sleepy" data-compact={compact || undefined} role={role}>
      <div className="habit-sleepy__art">
        <Mongle kind="mochi" face="rest" size={102} />
        <span className="habit-sleepy__z" aria-hidden="true">
          <i>z</i>
          <i>z</i>
        </span>
      </div>
      <EmptyState title={title} description={description} />
      {action && <div className="habit-sleepy__action">{action}</div>}
    </div>
  );
}
