import { useState, useCallback, useEffect } from 'react';
import type { AppSettings, GameId, PlayerProgress } from '../types';
import {
  loadStoredProgress,
  saveStoredProgress,
  loadStoredSettings,
  saveStoredSettings,
} from '../bridge/vscodeBridge';
import { sound } from '../utils/sound';

const DEFAULT_PROGRESS: PlayerProgress = {
  xp: 0,
  streakDays: 1,
  lastPlayedDate: null,
  brainRating: 1200,
  totalSessions: 0,
  statsByGame: {},
};

const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  autoPopupOnThinking: true,
  autoDismissOnResults: true,
  reducedEffects: false,
};

export function computeLevel(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const level = Math.floor(Math.sqrt(xp / 80)) + 1;
  const prevThreshold = Math.pow(level - 1, 2) * 80;
  const nextThreshold = Math.pow(level, 2) * 80;
  const currentLevelXp = xp - prevThreshold;
  const span = Math.max(1, nextThreshold - prevThreshold);
  return {
    level,
    currentLevelXp,
    nextLevelXp: span,
    progressPct: Math.min(100, Math.round((currentLevelXp / span) * 100)),
  };
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function usePlayerProgress() {
  const [progress, setProgress] = useState<PlayerProgress>(() =>
    loadStoredProgress(DEFAULT_PROGRESS),
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadStoredSettings(DEFAULT_SETTINGS),
  );

  useEffect(() => {
    sound.enabled = settings.soundEnabled;
  }, [settings.soundEnabled]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveStoredSettings(next);
      return next;
    });
  }, []);

  const recordSession = useCallback(
    (
      gameId: GameId,
      score: number,
      earnedXp: number,
      options?: { bestStreak?: number; eloDelta?: number },
    ) => {
      setProgress((prev) => {
        const today = getTodayIso();
        let streakDays = prev.streakDays;
        if (prev.lastPlayedDate && prev.lastPlayedDate !== today) {
          const prevDate = new Date(prev.lastPlayedDate);
          const curDate = new Date(today);
          const diffDays = Math.round(
            (curDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24),
          );
          if (diffDays === 1) {
            streakDays = prev.streakDays + 1;
          } else if (diffDays > 1) {
            streakDays = 1;
          }
        } else if (!prev.lastPlayedDate) {
          streakDays = 1;
        }

        const existing = prev.statsByGame[gameId] ?? {
          highScore: 0,
          gamesPlayed: 0,
          bestStreak: 0,
        };

        const next: PlayerProgress = {
          xp: prev.xp + Math.max(0, Math.round(earnedXp)),
          streakDays,
          lastPlayedDate: today,
          brainRating: Math.max(
            800,
            prev.brainRating + (options?.eloDelta ?? 0),
          ),
          totalSessions: prev.totalSessions + 1,
          statsByGame: {
            ...prev.statsByGame,
            [gameId]: {
              highScore: Math.max(existing.highScore, score),
              gamesPlayed: existing.gamesPlayed + 1,
              bestStreak: Math.max(existing.bestStreak, options?.bestStreak ?? 0),
            },
          },
        };
        saveStoredProgress(next);
        return next;
      });
    },
    [],
  );

  const resetProgress = useCallback(() => {
    saveStoredProgress(DEFAULT_PROGRESS);
    setProgress(DEFAULT_PROGRESS);
  }, []);

  return {
    progress,
    setProgress,
    settings,
    updateSettings,
    recordSession,
    resetProgress,
  };
}
