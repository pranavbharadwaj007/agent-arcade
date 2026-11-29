import { useEffect, useRef } from 'react';
import { X, RotateCcw } from 'lucide-react';
import type { AppSettings } from '../types';

interface Props {
  open: boolean;
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsDialog({
  open,
  settings,
  onUpdate,
  onResetProgress,
  onClose,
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
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="settings-title"
      onClose={handleClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-head">
        <h1 id="settings-title">Agent Arcade Settings</h1>
        <button
          type="button"
          className="icon-btn"
          onClick={handleClose}
          aria-label="Close settings"
        >
          <X size={18} />
        </button>
      </div>

      <div className="dialog-body">
        <label className="setting-row">
          <div>
            <h4>Auto-Pop In When Agent Thinks</h4>
            <p>Automatically open Agent Arcade when your AI agent starts working.</p>
          </div>
          <input
            type="checkbox"
            checked={settings.autoPopupOnThinking}
            onChange={(e) => onUpdate({ autoPopupOnThinking: e.target.checked })}
          />
        </label>

        <label className="setting-row">
          <div>
            <h4>Auto-Dismiss When Results Arrive</h4>
            <p>Pause &amp; save your game, then hide Agent Arcade when the agent completes.</p>
          </div>
          <input
            type="checkbox"
            checked={settings.autoDismissOnResults}
            onChange={(e) => onUpdate({ autoDismissOnResults: e.target.checked })}
          />
        </label>

        <label className="setting-row">
          <div>
            <h4>Synthesized Sound Effects</h4>
            <p>Crisp Web Audio micro-feedback for combos, merges, and completions.</p>
          </div>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => onUpdate({ soundEnabled: e.target.checked })}
          />
        </label>

        <div className="setting-row">
          <div>
            <h4>Reset Local Progress</h4>
            <p>Clear XP, Brain Rating (ELO), streak, and game high scores.</p>
          </div>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => {
              onResetProgress();
              handleClose();
            }}
          >
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      <div className="dialog-foot">
        <button type="button" className="primary-btn" onClick={handleClose} autoFocus>
          Done
        </button>
      </div>
    </dialog>
  );
}
