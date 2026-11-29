import { useState, useEffect, useCallback } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';
import { sound } from '../../utils/sound';

interface Props {
  paused: boolean;
  onFinish: (score: number, xp: number) => void;
}

type Board = number[][];

function emptyBoard(): Board {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

function addRandom(board: Board): Board {
  const next = board.map((r) => [...r]);
  const empties: Array<[number, number]> = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (next[r][c] === 0) empties.push([r, c]);
    }
  }
  if (empties.length === 0) return next;
  const [r, c] = empties[Math.floor(Math.random() * empties.length)];
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function slideRow(row: number[]): { row: number[]; gained: number } {
  const nonZero = row.filter((v) => v !== 0);
  const out: number[] = [];
  let gained = 0;
  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const merged = nonZero[i] * 2;
      out.push(merged);
      gained += merged;
      i++;
    } else {
      out.push(nonZero[i]);
    }
  }
  while (out.length < 4) out.push(0);
  return { row: out, gained };
}

function rotateCW(b: Board): Board {
  return b[0].map((_, c) => b.map((row) => row[c]).reverse());
}

function canMove(b: Board): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (b[r][c] === 0) return true;
      if (r < 3 && b[r][c] === b[r + 1][c]) return true;
      if (c < 3 && b[r][c] === b[r][c + 1]) return true;
    }
  }
  return false;
}

export function Neon2048({ paused, onFinish }: Props) {
  const [board, setBoard] = useState<Board>(() => addRandom(addRandom(emptyBoard())));
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);

  const move = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      if (paused || over) return;
      let working = board.map((r) => [...r]);
      const rotations = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3;
      for (let i = 0; i < rotations; i++) working = rotateCW(working);

      let gained = 0;
      const slid = working.map((row) => {
        const res = slideRow(row);
        gained += res.gained;
        return res.row;
      });

      let restored = slid;
      for (let i = 0; i < (4 - rotations) % 4; i++) restored = rotateCW(restored);

      const changed = JSON.stringify(restored) !== JSON.stringify(board);
      if (!changed) return;

      const withTile = addRandom(restored);
      const nextScore = score + gained;
      setBoard(withTile);
      setScore(nextScore);
      if (gained > 0) sound.correct(1);
      else sound.click();

      if (!canMove(withTile)) {
        setOver(true);
        sound.gameOver();
        onFinish(nextScore, Math.max(15, Math.round(nextScore * 0.08)));
      }
    },
    [board, score, paused, over, onFinish],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (paused || over) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); move('left'); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); move('right'); }
      else if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); move('up'); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); move('down'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, paused, over]);

  const restart = () => {
    setBoard(addRandom(addRandom(emptyBoard())));
    setScore(0);
    setOver(false);
  };

  return (
    <div className="brain-arena">
      <div className="game-hud" style={{ width: '100%', maxWidth: 320 }}>
        <div className="hud-metric">
          <span className="k">Score</span>
          <span className="v tabular">{score}</span>
        </div>
        <button type="button" className="secondary-btn" onClick={restart}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="grid-2048">
        {board.flatMap((row, r) =>
          row.map((val, c) => (
            <div key={`${r}-${c}`} className="tile-2048" data-v={val || undefined}>
              {val > 0 ? val : ''}
            </div>
          )),
        )}
      </div>

      {over ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ color: '#fda4af', fontWeight: 700 }}>No Moves Left!</span>
          <button type="button" className="primary-btn" onClick={restart}>
            Play Again
          </button>
        </div>
      ) : (
        <div className="dpad-controls">
          <div />
          <button type="button" className="dpad-btn" onClick={() => move('up')} aria-label="Up">
            <ArrowUp size={16} />
          </button>
          <div />
          <button type="button" className="dpad-btn" onClick={() => move('left')} aria-label="Left">
            <ArrowLeft size={16} />
          </button>
          <button type="button" className="dpad-btn" onClick={() => move('down')} aria-label="Down">
            <ArrowDown size={16} />
          </button>
          <button type="button" className="dpad-btn" onClick={() => move('right')} aria-label="Right">
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
