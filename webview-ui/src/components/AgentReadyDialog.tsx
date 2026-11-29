import { useEffect, useRef } from 'react';
import { ArrowRight, CheckCircle2, Play } from 'lucide-react';

interface Props {
  open: boolean;
  taskLabel: string;
  onGoToResults: () => void;
  onKeepPlaying: () => void;
}

export function AgentReadyDialog({
  open,
  taskLabel,
  onGoToResults,
  onKeepPlaying,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onKeepPlaying();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="agent-ready-title"
      onClose={handleClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CheckCircle2 size={22} color="#10b981" />
          <h1 id="agent-ready-title">Your AI finished thinking!</h1>
        </div>
      </div>

      <div className="dialog-body">
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
          {taskLabel && taskLabel !== 'Results ready!'
            ? taskLabel
            : 'Your agent has finished and results are ready in your editor.'}
        </p>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.84rem' }}>
          Your game is paused and your XP/ELO progress is saved. Want to head back to your code?
        </p>
      </div>

      <div className="dialog-foot">
        <button type="button" className="secondary-btn" onClick={onKeepPlaying}>
          <Play size={14} /> Keep Playing
        </button>
        <button type="button" className="primary-btn" onClick={onGoToResults} autoFocus>
          Go to Results <ArrowRight size={15} />
        </button>
      </div>
    </dialog>
  );
}
