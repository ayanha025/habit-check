import { FloatingButton } from 'white-ds';
import { Plus } from 'lucide-react';

/** 아래 메뉴 위에 떠 있는 '목표 추가'. 홈과 목표 화면이 같이 쓴다(위치 · 목록 아래 여백은 screen.css) */
export function AddGoalButton({ onClick }: { onClick: () => void }) {
  return <FloatingButton className="habit-add-goal" aria-label="목표 추가" icon={<Plus />} onClick={onClick} />;
}
