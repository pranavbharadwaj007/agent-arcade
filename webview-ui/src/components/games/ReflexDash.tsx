import { useEffect, useRef, useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { sound } from '../../utils/sound';

interface Props {
  paused: boolean;
  onFinish: (score: number, xp: number) => void;
}

const W = 400;
const H = 360;

export function ReflexDash({ paused, onFinish }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);

  const stateRef = useRef({
    playerX: W / 2,
    left: false,
    right: false,
    blocks: [] as Array<{ x: number; y: number; w: number; h: number; speed: number; isShard: boolean }>,
    score: 0,
    tick: 0,
    done: false,
  });

  const restart = useCallback(() => {
    stateRef.current = {
      playerX: W / 2,
      left: false,
      right: false,
      blocks: [],
      score: 0,
      tick: 0,
      done: false,
    };
    setScore(0);
    setOver(false);
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.right = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.right = false;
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
        st.tick++;
        if (st.left) st.playerX = Math.max(18, st.playerX - 5.2);
        if (st.right) st.playerX = Math.min(W - 18, st.playerX + 5.2);

        if (st.tick % 20 === 0) {
          const isShard = Math.random() < 0.25;
          const w = isShard ? 14 : 34 + Math.random() * 34;
          st.blocks.push({
            x: Math.random() * (W - w),
            y: -24,
            w,
            h: isShard ? 14 : 16,
            speed: 2.6 + Math.min(3.5, st.tick / 360),
            isShard,
          });
        }

        if (st.tick % 12 === 0) {
          st.score += 1;
          setScore(st.score);
        }

        const py = H - 34;
        for (const b of st.blocks) {
          b.y += b.speed;
          const hit =
            Math.abs(st.playerX - (b.x + b.w / 2)) < b.w / 2 + 11 &&
            Math.abs(py - (b.y + b.h / 2)) < b.h / 2 + 11;
          if (hit) {
            if (b.isShard) {
              b.y = H + 100;
              st.score += 20;
              setScore(st.score);
              sound.correct(3);
            } else {
              st.done = true;
              setOver(true);
              sound.gameOver();
              onFinish(st.score, Math.max(12, Math.round(st.score * 0.25)));
              break;
            }
          }
        }
        st.blocks = st.blocks.filter((b) => b.y < H + 30);
      }

      // Draw blocks
      for (const b of st.blocks) {
        ctx.fillStyle = b.isShard ? '#10b981' : '#f43f5e';
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, b.isShard ? 7 : 4);
        ctx.fill();
      }

      // Draw player ship
      ctx.fillStyle = '#06b6d4';
      ctx.shadowColor = '#06b6d4';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(st.playerX, H - 46);
      ctx.lineTo(st.playerX - 13, H - 22);
      ctx.lineTo(st.playerX + 13, H - 22);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [paused, onFinish]);

  return (
    <div className="canvas-wrap">
      <div className="game-hud" style={{ width: '100%', maxWidth: W }}>
        <div className="hud-metric">
          <span className="k">Score</span>
          <span className="v tabular">{score}</span>
        </div>
        <div className="hud-metric">
          <span className="k">Tip</span>
          <span className="v" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Dodge red, grab green (+20)
          </span>
        </div>
      </div>

      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />

      {over && (
        <button type="button" className="primary-btn" onClick={restart}>
          <RotateCcw size={15} /> Dash Again
        </button>
      )}
    </div>
  );
}
