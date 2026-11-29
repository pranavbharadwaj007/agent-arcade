import { useState, useMemo, useCallback } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import { sound } from '../../utils/sound';

interface Props {
  paused: boolean;
  onFinish: (score: number, xp: number, meta?: { eloDelta?: number }) => void;
}

interface MazeCell {
  r: number;
  c: number;
  op: '+' | '-' | '×';
  val: number;
}

interface MazePuzzle {
  size: number;
  startVal: number;
  target: number;
  grid: MazeCell[][];
}

function applyOp(acc: number, cell: MazeCell): number {
  if (cell.op === '+') return acc + cell.val;
  if (cell.op === '-') return acc - cell.val;
  return acc * cell.val;
}

function generateMaze(size = 4): MazePuzzle {
  const ops: Array<'+' | '-' | '×'> = ['+', '+', '-', '×'];
  const grid: MazeCell[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      const op = ops[Math.floor(Math.random() * ops.length)];
      const val = op === '×' ? Math.floor(Math.random() * 2) + 2 : Math.floor(Math.random() * 8) + 2;
      return { r, c, op, val };
    }),
  );

  // Carve a guaranteed valid path from (0,0) to (size-1, size-1)
  const startVal = Math.floor(Math.random() * 5) + 3;
  let r = 0;
  let c = 0;
  let total = startVal;
  while (r < size - 1 || c < size - 1) {
    if (r === size - 1) c++;
    else if (c === size - 1) r++;
    else if (Math.random() < 0.5) r++;
    else c++;
    total = applyOp(total, grid[r][c]);
  }

  return { size, startVal, target: total, grid };
}

export function MathMaze({ paused, onFinish }: Props) {
  const [puzzle, setPuzzle] = useState<MazePuzzle>(() => generateMaze(4));
  const [path, setPath] = useState<Array<[number, number]>>([[0, 0]]);
  const [won, setWon] = useState(false);

  const runningTotal = useMemo(() => {
    let acc = puzzle.startVal;
    for (let i = 1; i < path.length; i++) {
      const [r, c] = path[i];
      acc = applyOp(acc, puzzle.grid[r][c]);
    }
    return acc;
  }, [path, puzzle]);

  const current = path[path.length - 1];

  const isVisited = (r: number, c: number) =>
    path.some(([pr, pc]) => pr === r && pc === c);

  const isReachable = (r: number, c: number) => {
    if (won || paused) return false;
    if (isVisited(r, c)) return false;
    const dr = Math.abs(r - current[0]);
    const dc = Math.abs(c - current[1]);
    return dr + dc === 1;
  };

  const handleCellClick = useCallback(
    (r: number, c: number) => {
      if (!isReachable(r, c)) return;
      const nextPath: Array<[number, number]> = [...path, [r, c]];
      const nextTotal = applyOp(runningTotal, puzzle.grid[r][c]);
      sound.click();
      setPath(nextPath);

      if (r === puzzle.size - 1 && c === puzzle.size - 1) {
        if (nextTotal === puzzle.target) {
          setWon(true);
          sound.win();
          const score = Math.max(50, 220 - nextPath.length * 10);
          onFinish(score, 45, { eloDelta: 14 });
        } else {
          sound.wrong();
        }
      }
    },
    [path, runningTotal, puzzle, won, paused, onFinish],
  );

  const undo = () => {
    if (path.length <= 1 || won) return;
    sound.click();
    setPath((p) => p.slice(0, -1));
  };

  const newMaze = () => {
    setPuzzle(generateMaze(4));
    setPath([[0, 0]]);
    setWon(false);
  };

  return (
    <div className="brain-arena">
      <div className="game-hud" style={{ width: '100%', maxWidth: 460 }}>
        <div className="hud-metric">
          <span className="k">Current Total</span>
          <span className="v tabular" style={{ color: 'var(--accent-cyan)' }}>{runningTotal}</span>
        </div>
        <div className="hud-metric">
          <span className="k">Target Goal</span>
          <span className="v tabular" style={{ color: 'var(--accent-emerald)' }}>{puzzle.target}</span>
        </div>
        <div className="hud-metric">
          <span className="k">Steps</span>
          <span className="v tabular">{path.length - 1}</span>
        </div>
      </div>

      <div
        className="maze-grid"
        style={{ gridTemplateColumns: `repeat(${puzzle.size}, 64px)` }}
      >
        {puzzle.grid.map((row) =>
          row.map((cell) => {
            const isStart = cell.r === 0 && cell.c === 0;
            const isGoal = cell.r === puzzle.size - 1 && cell.c === puzzle.size - 1;
            const isCurr = current[0] === cell.r && current[1] === cell.c;
            const visited = isVisited(cell.r, cell.c);
            const reachable = isReachable(cell.r, cell.c);
            const cls = [
              'maze-cell',
              visited ? 'visited' : '',
              isCurr ? 'current' : '',
              reachable ? 'reachable' : '',
              isGoal ? 'goal' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <button
                key={`${cell.r}-${cell.c}`}
                type="button"
                className={cls}
                onClick={() => handleCellClick(cell.r, cell.c)}
                disabled={!reachable && !isCurr}
              >
                {isStart ? (
                  <>
                    <span className="maze-cell-sub">START</span>
                    <span>{puzzle.startVal}</span>
                  </>
                ) : (
                  <>
                    <span>{`${cell.op}${cell.val}`}</span>
                    {isGoal && <span className="maze-cell-sub">GOAL</span>}
                  </>
                )}
              </button>
            );
          }),
        )}
      </div>

      {won ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#6ee7b7', fontWeight: 700 }}>
            <Trophy size={18} /> Target Reached! +45 XP
          </span>
          <button type="button" className="primary-btn" onClick={newMaze}>
            Next Maze
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="secondary-btn" onClick={undo} disabled={path.length <= 1}>
            Undo Step
          </button>
          <button type="button" className="secondary-btn" onClick={() => setPath([[0, 0]])}>
            <RotateCcw size={15} /> Reset Path
          </button>
          <button type="button" className="secondary-btn" onClick={newMaze}>
            New Puzzle
          </button>
        </div>
      )}
    </div>
  );
}
