import { useEffect, useRef, useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { sound } from '../../utils/sound';

interface Props {
  paused: boolean;
  onFinish: (score: number, xp: number) => void;
}

const W = 440;
const H = 360;

export function CyberBreakout({ paused, onFinish }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const createBricks = () => {
    const rows = 4;
    const cols = 7;
    const bricks: Array<{ x: number; y: number; w: number; h: number; alive: boolean; color: string }> = [];
    const palette = ['#8b5cf6', '#3b82f6', '#06b6d4', '#10b981'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        bricks.push({
          x: 16 + c * 59,
          y: 34 + r * 26,
          w: 52,
          h: 16,
          alive: true,
          color: palette[r % palette.length],
        });
      }
    }
    return bricks;
  };

  const stateRef = useRef({
    paddleX: W / 2 - 42,
    paddleW: 84,
    ballX: W / 2,
    ballY: H - 50,
    dx: 3.1,
    dy: -3.2,
    bricks: createBricks(),
    score: 0,
    done: false,
    leftPressed: false,
    rightPressed: false,
  });

  const restart = useCallback(() => {
    stateRef.current = {
      paddleX: W / 2 - 42,
      paddleW: 84,
      ballX: W / 2,
      ballY: H - 50,
      dx: 3.1,
      dy: -3.2,
      bricks: createBricks(),
      score: 0,
      done: false,
      leftPressed: false,
      rightPressed: false,
    };
    setScore(0);
    setStatus('playing');
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.leftPressed = true;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.rightPressed = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.leftPressed = false;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.rightPressed = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const loop = () => {
      const st = stateRef.current;
      ctx.fillStyle = '#050711';
      ctx.fillRect(0, 0, W, H);

      if (!paused && !st.done) {
        if (st.leftPressed) st.paddleX = Math.max(6, st.paddleX - 6);
        if (st.rightPressed) st.paddleX = Math.min(W - st.paddleW - 6, st.paddleX + 6);

        st.ballX += st.dx;
        st.ballY += st.dy;

        if (st.ballX < 7 || st.ballX > W - 7) st.dx *= -1;
        if (st.ballY < 7) st.dy *= -1;

        // Paddle collision
        if (
          st.ballY >= H - 28 &&
          st.ballY <= H - 16 &&
          st.ballX >= st.paddleX &&
          st.ballX <= st.paddleX + st.paddleW &&
          st.dy > 0
        ) {
          const hitOffset = (st.ballX - (st.paddleX + st.paddleW / 2)) / (st.paddleW / 2);
          st.dx = hitOffset * 4.5;
          st.dy = -Math.abs(st.dy);
          sound.click();
        }

        // Brick collisions
        for (const b of st.bricks) {
          if (!b.alive) continue;
          if (
            st.ballX > b.x &&
            st.ballX < b.x + b.w &&
            st.ballY > b.y &&
            st.ballY < b.y + b.h
          ) {
            b.alive = false;
            st.dy *= -1;
            st.score += 15;
            setScore(st.score);
            sound.correct(2);
            break;
          }
        }

        if (st.bricks.every((b) => !b.alive)) {
          st.done = true;
          setStatus('won');
          sound.win();
          onFinish(st.score, 50);
        } else if (st.ballY > H + 10) {
          st.done = true;
          setStatus('lost');
          sound.gameOver();
          onFinish(st.score, Math.max(10, Math.round(st.score * 0.2)));
        }
      }

      // Draw bricks
      for (const b of st.bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 4);
        ctx.fill();
      }

      // Draw paddle
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.roundRect(st.paddleX, H - 22, st.paddleW, 10, 5);
      ctx.fill();

      // Draw ball
      ctx.fillStyle = '#f8fafc';
      ctx.shadowColor = '#8b5cf6';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(st.ballX, st.ballY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [paused, onFinish]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    stateRef.current.paddleX = Math.max(
      6,
      Math.min(W - stateRef.current.paddleW - 6, relX - stateRef.current.paddleW / 2),
    );
  };

  return (
    <div className="canvas-wrap">
      <div className="game-hud" style={{ width: '100%', maxWidth: W }}>
        <div className="hud-metric">
          <span className="k">Score</span>
          <span className="v tabular">{score}</span>
        </div>
        <div className="hud-metric">
          <span className="k">Controls</span>
          <span className="v" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Move pointer or ← / →
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
        onPointerMove={handlePointerMove}
      />

      {status !== 'playing' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontWeight: 700, color: status === 'won' ? '#6ee7b7' : '#fda4af' }}>
            {status === 'won' ? 'Sector Cleared!' : 'Signal Lost!'}
          </span>
          <button type="button" className="primary-btn" onClick={restart}>
            <RotateCcw size={15} /> Play Again
          </button>
        </div>
      )}
    </div>
  );
}
