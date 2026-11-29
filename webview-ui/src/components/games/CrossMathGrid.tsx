import { useState, useMemo } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import { sound } from '../../utils/sound';

interface Props {
  paused: boolean;
  onFinish: (score: number, xp: number, meta?: { eloDelta?: number }) => void;
}

interface CrossPuzzle {
  a: number;
  b: number;
  c: number;
  d: number;
  row1Result: number; // a + b
  row2Result: number; // c + d
  col1Result: number; // a + c
  col2Result: number; // b + d
  bank: number[];
}

function createCrossPuzzle(): CrossPuzzle {
  const a = Math.floor(Math.random() * 9) + 2;
  const b = Math.floor(Math.random() * 9) + 2;
  const c = Math.floor(Math.random() * 9) + 2;
  const d = Math.floor(Math.random() * 9) + 2;
  const bank = [a, b, c, d].sort(() => Math.random() - 0.5);
  return {
    a,
    b,
    c,
    d,
    row1Result: a + b,
    row2Result: c + d,
    col1Result: a + c,
    col2Result: b + d,
    bank,
  };
}

export function CrossMathGrid({ paused, onFinish }: Props) {
  const [puzzle, setPuzzle] = useState<CrossPuzzle>(() => createCrossPuzzle());
  const [slots, setSlots] = useState<Array<number | null>>([null, null, null, null]);
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [solved, setSolved] = useState(false);

  const usedBankIndices = useMemo(() => {
    const used = new Set<number>();
    slots.forEach((val) => {
      if (val === null) return;
      const idx = puzzle.bank.findIndex((n, i) => n === val && !used.has(i));
      if (idx !== -1) used.add(idx);
    });
    return used;
  }, [slots, puzzle.bank]);

  const checkSolved = (nextSlots: Array<number | null>) => {
    if (nextSlots.some((v) => v === null)) return;
    const [s0, s1, s2, s3] = nextSlots as [number, number, number, number];
    const ok =
      s0 + s1 === puzzle.row1Result &&
      s2 + s3 === puzzle.row2Result &&
      s0 + s2 === puzzle.col1Result &&
      s1 + s3 === puzzle.col2Result;
    if (ok) {
      setSolved(true);
      sound.win();
      onFinish(180, 40, { eloDelta: 12 });
    } else {
      sound.wrong();
    }
  };

  const placeNumber = (num: number) => {
    if (paused || solved) return;
    sound.click();
    const next = [...slots];
    next[selectedSlot] = num;
    setSlots(next);
    const nextEmpty = next.findIndex((v) => v === null);
    if (nextEmpty !== -1) setSelectedSlot(nextEmpty);
    checkSolved(next);
  };

  const clearSlot = (idx: number) => {
    if (paused || solved) return;
    setSelectedSlot(idx);
    if (slots[idx] !== null) {
      const next = [...slots];
      next[idx] = null;
      setSlots(next);
    }
  };

  const resetPuzzle = () => {
    setPuzzle(createCrossPuzzle());
    setSlots([null, null, null, null]);
    setSelectedSlot(0);
    setSolved(false);
  };

  return (
    <div className="brain-arena">
      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
        Place the 4 tiles so every row and column equation adds up.
      </p>

      <div className="crossmath-board">
        {/* Row 0 */}
        <button
          type="button"
          className={`cm-cell slot ${selectedSlot === 0 ? 'selected' : ''} ${solved ? 'solved' : ''}`}
          onClick={() => clearSlot(0)}
        >
          {slots[0] ?? '?'}
        </button>
        <div className="cm-cell op">+</div>
        <button
          type="button"
          className={`cm-cell slot ${selectedSlot === 1 ? 'selected' : ''} ${solved ? 'solved' : ''}`}
          onClick={() => clearSlot(1)}
        >
          {slots[1] ?? '?'}
        </button>
        <div className="cm-cell op">=</div>
        <div className="cm-cell fixed tabular">{puzzle.row1Result}</div>

        {/* Row 1: Operators */}
        <div className="cm-cell op">+</div>
        <div className="cm-cell void" />
        <div className="cm-cell op">+</div>
        <div className="cm-cell void" />
        <div className="cm-cell void" />

        {/* Row 2 */}
        <button
          type="button"
          className={`cm-cell slot ${selectedSlot === 2 ? 'selected' : ''} ${solved ? 'solved' : ''}`}
          onClick={() => clearSlot(2)}
        >
          {slots[2] ?? '?'}
        </button>
        <div className="cm-cell op">+</div>
        <button
          type="button"
          className={`cm-cell slot ${selectedSlot === 3 ? 'selected' : ''} ${solved ? 'solved' : ''}`}
          onClick={() => clearSlot(3)}
        >
          {slots[3] ?? '?'}
        </button>
        <div className="cm-cell op">=</div>
        <div className="cm-cell fixed tabular">{puzzle.row2Result}</div>

        {/* Row 3: Equals */}
        <div className="cm-cell op">=</div>
        <div className="cm-cell void" />
        <div className="cm-cell op">=</div>
        <div className="cm-cell void" />
        <div className="cm-cell void" />

        {/* Row 4: Column Results */}
        <div className="cm-cell fixed tabular">{puzzle.col1Result}</div>
        <div className="cm-cell void" />
        <div className="cm-cell fixed tabular">{puzzle.col2Result}</div>
        <div className="cm-cell void" />
        <div className="cm-cell void" />
      </div>

      <div className="tile-bank">
        {puzzle.bank.map((num, idx) => (
          <button
            key={idx}
            type="button"
            className="bank-tile"
            disabled={usedBankIndices.has(idx) || solved}
            onClick={() => placeNumber(num)}
          >
            {num}
          </button>
        ))}
      </div>

      {solved ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#6ee7b7', fontWeight: 700 }}>
            <Trophy size={18} /> All Equations Solved! +40 XP
          </span>
          <button type="button" className="primary-btn" onClick={resetPuzzle}>
            Next Grid
          </button>
        </div>
      ) : (
        <button type="button" className="secondary-btn" onClick={() => setSlots([null, null, null, null])}>
          <RotateCcw size={15} /> Clear Slots
        </button>
      )}
    </div>
  );
}
