import { useState, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { sound } from '../../utils/sound';

interface Props {
  paused: boolean;
  onFinish: (score: number, xp: number, meta?: { bestStreak?: number; eloDelta?: number }) => void;
}

function pickTargets(gridSize: number, count: number): number[] {
  const indices = Array.from({ length: gridSize * gridSize }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, count);
}

export function MindsnapMatrix({ paused, onFinish }: Props) {
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<'memorize' | 'recall' | 'gameover'>('memorize');
  const [targets, setTargets] = useState<number[]>(() => pickTargets(4, 4));
  const [picked, setPicked] = useState<number[]>([]);
  const [wrongCell, setWrongCell] = useState<number | null>(null);

  const gridSize = round >= 4 ? 5 : 4;
  const targetCount = Math.min(gridSize * gridSize - 3, 3 + round);

  const startRound = useCallback((nextRound: number) => {
    const g = nextRound >= 4 ? 5 : 4;
    const c = Math.min(g * g - 3, 3 + nextRound);
    setTargets(pickTargets(g, c));
    setPicked([]);
    setWrongCell(null);
    setPhase('memorize');
  }, []);

  useEffect(() => {
    if (phase !== 'memorize' || paused) return;
    const timer = window.setTimeout(() => {
      setPhase('recall');
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [phase, paused, round]);

  const handleCellClick = (idx: number) => {
    if (phase !== 'recall' || paused || picked.includes(idx)) return;

    if (targets.includes(idx)) {
      const nextPicked = [...picked, idx];
      setPicked(nextPicked);
      sound.correct(nextPicked.length);
      if (nextPicked.length === targets.length) {
        const pts = round * 30;
        const nextScore = score + pts;
        setScore(nextScore);
        window.setTimeout(() => {
          const nextRound = round + 1;
          setRound(nextRound);
          startRound(nextRound);
        }, 450);
      }
    } else {
      setWrongCell(idx);
      sound.gameOver();
      setPhase('gameover');
      onFinish(score, Math.max(15, Math.round(score * 0.35)), {
        bestStreak: round - 1,
        eloDelta: round >= 4 ? 14 : 4,
      });
    }
  };

  const restart = () => {
    setRound(1);
    setScore(0);
    startRound(1);
  };

  return (
    <div className="brain-arena">
      <div className="game-hud" style={{ width: '100%', maxWidth: 440 }}>
        <div className="hud-metric">
          <span className="k">Round</span>
          <span className="v tabular">{round}</span>
        </div>
        <div className="hud-metric">
          <span className="k">Score</span>
          <span className="v tabular">{score}</span>
        </div>
        <div className="hud-metric">
          <span className="k">Phase</span>
          <span className="v" style={{ fontSize: '0.88rem', color: phase === 'memorize' ? 'var(--accent-cyan)' : 'var(--accent-purple)' }}>
            {phase === 'memorize' ? 'MEMORIZE' : phase === 'recall' ? `RECALL (${picked.length}/${targetCount})` : 'COMPLETE'}
          </span>
        </div>
      </div>

      <div
        className="mindsnap-grid"
        style={{ gridTemplateColumns: `repeat(${gridSize}, 58px)` }}
      >
        {Array.from({ length: gridSize * gridSize }, (_, idx) => {
          const isLit = phase === 'memorize' && targets.includes(idx);
          const isPicked = picked.includes(idx);
          const isMiss = wrongCell === idx || (phase === 'gameover' && targets.includes(idx) && !isPicked);
          const cls = ['ms-cell', isLit ? 'lit' : '', isPicked ? 'picked' : '', isMiss ? 'miss' : '']
            .filter(Boolean)
            .join(' ');
          return (
            <button
              key={idx}
              type="button"
              className={cls}
              onClick={() => handleCellClick(idx)}
              aria-label={`Grid cell ${idx + 1}`}
            />
          );
        })}
      </div>

      {phase === 'gameover' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
            Reached Round {round} • Score {score}
          </span>
          <button type="button" className="primary-btn" onClick={restart}>
            <RotateCcw size={15} /> Try Again
          </button>
        </div>
      )}
    </div>
  );
}
