import type { ReactNode } from 'react';
import './screen.css';

/** 화면 틀: 큰 제목 줄(오른쪽 동작 자리) + 내용. 아래 메뉴 높이만큼 아래를 비운다 */
export function Screen({ title, action, white = false, className, children }: { title: string; action?: ReactNode; white?: boolean; className?: string; children?: ReactNode }) {
  return (
    <main className={className ? `habit-screen ${className}` : 'habit-screen'} data-white={white || undefined}>
      <header className="habit-screen__head">
        <h1 className="habit-screen__title">{title}</h1>
        {action}
      </header>
      <div className="habit-screen__body">{children}</div>
    </main>
  );
}
