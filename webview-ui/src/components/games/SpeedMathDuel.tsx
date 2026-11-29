import { useState, useEffect, useCallback, useRef } from 'react';
import { Flame, RotateCcw, Trophy } from 'lucide-react';
import { sound } from '../../utils/sound';

interface Props {
  paused: boolean;
  onFinish: (score: number, xp: number, meta?: { bestStreak?: number; eloDelta?: number }) => void;
}

interface Question {
  prompt: string;
  answer: number;
}

function generateQuestion(level: number): Question {
  const ops = level < 3 ? ['+', '-', '*'] : ['+', '-', '*', '/'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const max = Math.min(45, 10 + level * 4);

  if (op === '+') {
    const a = Math.floor(Math.random() * max) + 3;
    const b = Math.floor(Math.random() * max) + 3;
    return { prompt: `${a} + ${b}`, answer: a + b };
  }
  if (op === '-') {
    const b = Math.floor(Math.random() * max) + 2;
    const ans = Math.floor(Math.random() * max) + 2;
    return { prompt: `${b + ans} − ${b}`, answer: ans };
  }
  if (op === '*') {
    const a = Math.floor(Math.random() * (6 + Math.min(8, level))) + 2;
    const b = Math.floor(Math.random() * 11) + 2;
    return { prompt: `${a} × ${b}`, answer: a * b };
  }
  const divisor = Math.floor(Math.random() * 10) + 2;
  const quotient = Math.floor(Math.random() * 12) + 2;
  return { prompt: `${divisor * quotient} ÷ ${divisor}`, answer: quotient };
}

const DURATION = 45;

export function SpeedMathDuel({ paused, onFinish }: Props) {
  const [phase, setPhase] = useState<'playing' | 'done'>('playing');
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [solved, setSolved] = useState(0);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [question, setQuestion] = useState<Question>(() => generateQuestion(1));
  const finishedRef = useRef(false);

  const level = Math.floor(solved / 4) + 1;
  const multiplier = Math.min(5, 1 + Math.floor(streak / 3));

  useEffect(() => {
    if (phase !== 'playing' || paused) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, paused]);

  useEffect(() => {
    if (timeLeft === 0 && phase === 'playing' && !finishedRef.current) {
      finishedRef.current = true;
      setPhase('done');
      sound.win();
      const xp = Math.max(15, Math.round(score * 0.45));
      const eloDelta = solved >= 10 ? Math.min(28, 6 + solved) : solved >= 5 ? 4 : -6;
      onFinish(score, xp, { bestStreak, eloDelta });
    }
  }, [timeLeft, phase, score, solved, bestStreak, onFinish]);

  const submitAnswer = useCallback(
    (valStr: string) => {
      if (phase !== 'playing' || paused || !valStr) return;
      const numeric = Number(valStr);
      if (Number.isNaN(numeric)) return;

      if (numeric === question.answer) {
        const nextStreak = streak + 1;
        const mult = Math.min(5, 1 + Math.floor(streak / 3));
        const pts = 10 * mult;
        sound.correct(nextStreak);
        setScore((s) => s + pts);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setSolved((c) => c + 1);
        setFeedback('correct');
        setInput('');
        setQuestion(generateQuestion(Math.floor((solved + 1) / 4) + 1));
      } else {
        sound.wrong();
        setStreak(0);
        setFeedback('wrong');
        setInput('');
      }
      window.setTimeout(() => setFeedback('idle'), 260);
    },
    [phase, paused, question.answer, streak, solved],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== 'playing' || paused) return;
      if (e.key >= '0' && e.key <= '9') {
        setInput((prev) => (prev.length < 5 ? prev + e.key : prev));
      } else if (e.key === 'Backspace') {
        setInput((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        submitAnswer(input);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, paused, input, submitAnswer]);

  const restart = () => {
    finishedRef.current = false;
    setPhase('playing');
    setTimeLeft(DURATION);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setSolved(0);
    setInput('');
    setFeedback('idle');
    setQuestion(generateQuestion(1));
  };

  return (
    <div className="brain-arena">
      <div className="game-hud" style={{ width: '100%', maxWidth: 520 }}>
        <div className="hud-metric">
          <span className="k">Score</span>
          <span className="v tabular">{score}</span>
        </div>
        <div className="hud-metric">
          <span className="k">Time</span>
          <span className="v tabular">{timeLeft}s</span>
        </div>
        <div className="hud-metric">
          <span className="k">Solved</span>
          <span className="v tabular">{solved}</span>
        </div>
        <div className="combo-badge">
          <Flame size={14} /> {multiplier}x Combo ({streak})
        </div>
      </div>

      <div className="timer-track" aria-hidden="true">
        <div
          className={`timer-fill ${timeLeft <= 10 ? 'low' : ''}`}
          style={{ width: `${(timeLeft / DURATION) * 100}%` }}
        />
      </div>

      {phase === 'playing' ? (
        <>
          <div className={`duel-prompt-card ${feedback}`}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Tier {level} • Blitz Arithmetic
            </span>
            <div className="duel-equation tabular">{question.prompt}</div>
            <div className="duel-answer-box tabular" aria-live="polite">
              {input || '?'}
            </div>
          </div>

          <div className="numpad-grid">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                className="numpad-btn"
                onClick={() => {
                  sound.click();
                  setInput((p) => (p.length < 5 ? p + d : p));
                }}
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              className="numpad-btn"
              onClick={() => setInput((p) => p.slice(0, -1))}
            >
              ⌫
            </button>
            <button
              type="button"
              className="numpad-btn"
              onClick={() => {
                sound.click();
                setInput((p) => (p.length < 5 ? p + '0' : p));
              }}
            >
              0
            </button>
            <button
              type="button"
              className="numpad-btn submit"
              onClick={() => submitAnswer(input)}
            >
              ↵
            </button>
          </div>
        </>
      ) : (
        <div className="duel-prompt-card">
          <Trophy size={36} color="#fcd34d" />
          <h3 style={{ margin: 0, fontSize: '1.35rem' }}>Blitz Complete!</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)', textAlign: 'center' }}>
            Score: <strong>{score}</strong> • Solved: <strong>{solved}</strong> • Best Streak: <strong>{bestStreak}</strong>
          </p>
          <button type="button" className="primary-btn" onClick={restart}>
            <RotateCcw size={16} /> Play Again
          </button>
        </div>
      )}
    </div>
  );
}
