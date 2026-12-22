import { Button } from 'white-ds';
import type { CharacterKind } from '../domain/character';
import { Mongle } from '../art/Mongle';
import './overlay.css';

const INTRO_ORDER: CharacterKind[] = ['mochi', 'drop', 'bread', 'bean', 'star', 'tteok'];

export function Intro({ onDone }: { onDone: () => void }) {
  return (
    <div className="habit-overlay habit-intro" role="dialog" aria-modal="true" aria-labelledby="habit-intro-title">
      <button type="button" className="habit-intro__skip" onClick={onDone}>
        건너뛰기
      </button>
      <div className="habit-overlay__content">
        <div className="habit-intro__chars" aria-hidden="true">
          {INTRO_ORDER.map((k) => (
            <Mongle key={k} kind={k} size={100} />
          ))}
        </div>
        <h1 id="habit-intro-title" className="habit-celebrate__title">
          목표를 완료할수록{'\n'}캐릭터가 자라요
        </h1>
        <p className="habit-celebrate__body">
          목표를 만들면 목표마다 캐릭터 몽글이가 생겨요.{'\n'}하루 쉬어도 캐릭터는 시들지 않아요.
        </p>
      </div>
      <div className="habit-overlay__footer">
        <Button size="lg" fullWidth onClick={onDone}>
          확인
        </Button>
      </div>
    </div>
  );
}
