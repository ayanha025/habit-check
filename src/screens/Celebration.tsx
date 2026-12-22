import { Fragment, useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from 'white-ds';
import { CHARACTERS, CHARACTER_ORDER } from '../domain/character';
import type { Goal } from '../domain/types';
import { nextStage, stageName, STAGES, type Stage } from '../domain/stage';
import { Mongle } from '../art/Mongle';
import { StageIcon } from '../art/StageIcon';
import './overlay.css';

const objectParticle = (name: string) => {
  const last = name.charCodeAt(name.length - 1);
  return (last - 0xac00) % 28 === 0 ? '가' : '이';
};

// 받침이 없거나 ㄹ 받침이면 '로', 그 밖의 받침이면 '으로'
const toParticle = (name: string) => {
  const last = (name.charCodeAt(name.length - 1) - 0xac00) % 28;
  return last === 0 || last === 8 ? '로' : '으로';
};

export function celebrationText(goalName: string, stage: Exclude<Stage, 0>, total: number) {
  const now = stageName(stage);
  const body = [stage === 1 ? '캐릭터에 새싹이 났어요.' : `캐릭터가 ${stageName((stage - 1) as Stage)}에서 ${now}${toParticle(now)} 자랐어요.`];
  const n = nextStage(total);
  if (n) body.push(`${n.left}번 더 완료하면 ${n.name}${objectParticle(n.name)} 돼요.`);
  return { title: `${goalName} 목표를\n${total}번 완료했어요!`, body: body.join('\n') };
}

const COLORS = CHARACTER_ORDER.map((k) => CHARACTERS[k].color);

export function Celebration({ goal, stage, total, onClose }: { goal: Goal; stage: Exclude<Stage, 0>; total: number; onClose: () => void }) {
  const t = celebrationText(goal.name, stage, total);
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => ok.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="habit-overlay habit-celebrate" role="dialog" aria-modal="true" aria-labelledby="habit-celebrate-title">
      <div className="habit-celebrate__confetti" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 45}%`, backgroundColor: COLORS[i % COLORS.length], transform: `rotate(${(i * 47) % 180}deg)` }} />
        ))}
      </div>
      <div className="habit-overlay__content">
        <Mongle kind={goal.character} stage={stage} face="surprised" size={186} />
        <h1 id="habit-celebrate-title" className="habit-celebrate__title">
          {t.title}
        </h1>
        <p className="habit-celebrate__body">{t.body}</p>
        <ol className="habit-stages" aria-label="성장 단계">
          {STAGES.map((s) => (
            <Fragment key={s.stage}>
              {s.stage > 1 && (
                <li className="habit-stages__arrow" aria-hidden="true">
                  <ArrowRight size={12} />
                </li>
              )}
              <li data-state={s.stage < stage ? 'past' : s.stage === stage ? 'now' : 'next'} aria-current={s.stage === stage ? 'step' : undefined}>
                <StageIcon stage={s.stage} size={s.stage === stage ? 32 : 28} />
              </li>
            </Fragment>
          ))}
        </ol>
      </div>
      <div className="habit-overlay__footer">
        <Button ref={ok} size="lg" fullWidth onClick={onClose}>
          확인
        </Button>
      </div>
    </div>
  );
}
