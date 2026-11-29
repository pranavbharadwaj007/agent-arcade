import { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';
import { sound } from '../../utils/sound';

interface Props {
  paused: boolean;
  onFinish: (score: number, xp: number) => void;
}

const GRID = 20;
const CELL = 20;
const SIZE = GRID * CELL;

type Point = { x: number; y: number };

export function NeonSnake({ paused, onFinish }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const stateRef = useRef({
    snake: [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }] as Point[],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 15, y: 10 },
    score: 0,
    over: false,
    particles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number }>,
  });

  const spawnFood = (snake: Point[]): Point => {
    let pt: Point;
    do {
      pt = {
        x: Math.floor(Math.random() * GRID),
        y: Math.floor(Math.random() * GRID),
      };
    } while (snake.some((s) => s.x === pt.x && s.y === pt.y));
    return pt;
  };

  const setDirection = useCallback((dx: number, dy: number) => {
    const cur = stateRef.current.dir;
    if (cur.x + dx === 0 && cur.y + dy === 0) return;
    stateRef.current.nextDir = { x: dx, y: dy };
  }, []);

  const restart = useCallback(() => {
    stateRef.current = {
      snake: [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }],
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: { x: 15, y: 10 },
      score: 0,
      over: false,
      particles: [],
    };
    setScore(0);
    setGameOver(false);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (paused || stateRef.current.over) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setDirection(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setDirection(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        setDirection(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setDirection(1, 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused, setDirection]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let tickTimer: number | undefined;
    let rafId = 0;

    const step = () => {
      const st = stateRef.current;
      if (paused || st.over) return;
      st.dir = st.nextDir;
      const head = {
        x: (st.snake[0].x + st.dir.x + GRID) % GRID,
        y: (st.snake[0].y + st.dir.y + GRID) % GRID,
      };

      if (st.snake.some((s) => s.x === head.x && s.y === head.y)) {
        st.over = true;
        setGameOver(true);
        sound.gameOver();
        onFinish(st.score, Math.max(10, Math.round(st.score * 0.4)));
        return;
      }

      st.snake.unshift(head);
      if (head.x === st.food.x && head.y === st.food.y) {
        st.score += 10;
        setScore(st.score);
        sound.correct(Math.min(8, Math.floor(st.score / 20) + 1));
        for (let i = 0; i < 10; i++) {
          const angle = (Math.PI * 2 * i) / 10;
          st.particles.push({
            x: head.x * CELL + CELL / 2,
            y: head.y * CELL + CELL / 2,
            vx: Math.cos(angle) * (1.2 + Math.random() * 1.8),
            vy: Math.sin(angle) * (1.2 + Math.random() * 1.8),
            life: 1,
          });
        }
        st.food = spawnFood(st.snake);
      } else {
        st.snake.pop();
      }
    };

    const draw = () => {
      const st = stateRef.current;
      ctx.fillStyle = '#050711';
      ctx.fillRect(0, 0, SIZE, SIZE);

      // Subtle grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.lineWidth = 1;
      for (let i = 1; i < GRID; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL, 0);
        ctx.lineTo(i * CELL, SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * CELL);
        ctx.lineTo(SIZE, i * CELL);
        ctx.stroke();
      }

      // Food orb
      ctx.fillStyle = '#06b6d4';
      ctx.shadowColor = '#06b6d4';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(st.food.x * CELL + CELL / 2, st.food.y * CELL + CELL / 2, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Snake
      st.snake.forEach((seg, idx) => {
        const ratio = 1 - idx / Math.max(st.snake.length, 1);
        ctx.fillStyle = idx === 0 ? '#a78bfa' : `rgba(139, 92, 246, ${0.35 + ratio * 0.65})`;
        ctx.beginPath();
        ctx.roundRect(seg.x * CELL + 2, seg.y * CELL + 2, CELL - 4, CELL - 4, 5);
        ctx.fill();
      });

      // Particles
      st.particles = st.particles.filter((p) => p.life > 0.05);
      for (const p of st.particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.life *= 0.88;
        ctx.fillStyle = `rgba(6, 182, 212, ${p.life})`;
        ctx.fillRect(p.x, p.y, 3, 3);
      }

      rafId = requestAnimationFrame(draw);
    };

    tickTimer = window.setInterval(step, 105);
    rafId = requestAnimationFrame(draw);

    return () => {
      if (tickTimer) window.clearInterval(tickTimer);
      cancelAnimationFrame(rafId);
    };
  }, [paused, onFinish]);

  return (
    <div className="canvas-wrap">
      <div className="game-hud" style={{ width: '100%', maxWidth: SIZE }}>
        <div className="hud-metric">
          <span className="k">Score</span>
          <span className="v tabular">{score}</span>
        </div>
        <div className="hud-metric">
          <span className="k">Status</span>
          <span className="v" style={{ fontSize: '0.88rem', color: paused ? 'var(--accent-amber)' : gameOver ? 'var(--accent-rose)' : 'var(--accent-cyan)' }}>
            {paused ? 'PAUSED' : gameOver ? 'GAME OVER' : 'ACTIVE'}
          </span>
        </div>
      </div>

      <canvas ref={canvasRef} width={SIZE} height={SIZE} className="game-canvas" />

      {gameOver ? (
        <button type="button" className="primary-btn" onClick={restart}>
          <RotateCcw size={15} /> Play Again
        </button>
      ) : (
        <div className="dpad-controls" aria-label="Directional controls">
          <div />
          <button type="button" className="dpad-btn" onClick={() => setDirection(0, -1)} aria-label="Up">
            <ArrowUp size={16} />
          </button>
          <div />
          <button type="button" className="dpad-btn" onClick={() => setDirection(-1, 0)} aria-label="Left">
            <ArrowLeft size={16} />
          </button>
          <button type="button" className="dpad-btn" onClick={() => setDirection(0, 1)} aria-label="Down">
            <ArrowDown size={16} />
          </button>
          <button type="button" className="dpad-btn" onClick={() => setDirection(1, 0)} aria-label="Right">
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
