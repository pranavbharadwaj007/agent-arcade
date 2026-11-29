import { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Brain,
  Calculator,
  Cpu,
  Flame,
  Gamepad2,
  Grid3X3,
  Pause,
  Play,
  Route,
  Settings,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import type { AgentActivity, AgentStatus, GameId, GameMeta, ModeTab } from './types';
import { GAMES } from './data/games';
import { computeLevel, usePlayerProgress } from './hooks/usePlayerProgress';
import { isVsCodeWebview, postToHost, subscribeHostMessages } from './bridge/vscodeBridge';
import { SettingsDialog } from './components/SettingsDialog';
import { AgentReadyDialog } from './components/AgentReadyDialog';
import { SpeedMathDuel } from './components/games/SpeedMathDuel';
import { MathMaze } from './components/games/MathMaze';
import { CrossMathGrid } from './components/games/CrossMathGrid';
import { MindsnapMatrix } from './components/games/MindsnapMatrix';
import { NeonSnake } from './components/games/NeonSnake';
import { CyberBreakout } from './components/games/CyberBreakout';
import { Neon2048 } from './components/games/Neon2048';
import { ReflexDash } from './components/games/ReflexDash';

function GameIcon({ id }: { id: GameId }) {
  switch (id) {
    case 'speed-math':
      return <Calculator size={22} />;
    case 'math-maze':
      return <Route size={22} />;
    case 'cross-math':
      return <Grid3X3 size={22} />;
    case 'mindsnap':
      return <Brain size={22} />;
    case 'neon-snake':
      return <Sparkles size={22} />;
    case 'cyber-breakout':
      return <Swords size={22} />;
    case 'neon-2048':
      return <Cpu size={22} />;
    case 'reflex-dash':
      return <Zap size={22} />;
  }
}

export function App() {
  const { progress, setProgress, settings, updateSettings, recordSession, resetProgress } =
    usePlayerProgress();
  const [activeTab, setActiveTab] = useState<ModeTab>('brain');
  const [activeGame, setActiveGame] = useState<GameMeta | null>(null);
  const [paused, setPaused] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [readyPopupOpen, setReadyPopupOpen] = useState(false);

  const [agent, setAgent] = useState<AgentActivity>({
    status: 'waiting',
    taskLabel: 'Idle — Waiting for agent',
    startedAt: null,
    completedAt: null,
    autoPopupEnabled: settings.autoPopupOnThinking,
    autoDismissEnabled: settings.autoDismissOnResults,
  });

  const levelInfo = computeLevel(progress.xp);
  const inVsCode = isVsCodeWebview();

  useEffect(() => {
    postToHost({ type: 'ready' });
    const unsub = subscribeHostMessages((msg) => {
      if (msg.type === 'agentState' && msg.status) {
        setAgent((prev) => ({
          ...prev,
          status: msg.status!,
          taskLabel:
            msg.taskLabel ??
            (msg.status === 'working'
              ? 'Agent is thinking…'
              : msg.status === 'completed'
                ? 'Results ready!'
                : 'Waiting for agent'),
          startedAt: msg.startedAt ?? prev.startedAt,
          completedAt: msg.completedAt ?? null,
        }));
        if (msg.status === 'completed') {
          setPaused(true);
          setReadyPopupOpen(true);
        }
        if (msg.status === 'working') {
          setPaused(false);
          setReadyPopupOpen(false);
        }
      } else if (msg.type === 'initState' && msg.progress) {
        setProgress(msg.progress);
      }
    });
    return unsub;
  }, [setProgress, settings.autoDismissOnResults]);

  const simulateAgent = useCallback(
    (nextStatus: AgentStatus) => {
      const label =
        nextStatus === 'working'
          ? 'Refactoring auth middleware…'
          : nextStatus === 'completed'
            ? 'Results ready! Returning to code'
            : 'Waiting for agent';
      setAgent((prev) => ({
        ...prev,
        status: nextStatus,
        taskLabel: label,
        startedAt: nextStatus === 'working' ? Date.now() : prev.startedAt,
        completedAt: nextStatus === 'completed' ? Date.now() : null,
      }));
      if (nextStatus === 'completed') {
        setPaused(true);
        setReadyPopupOpen(true);
      }
      if (nextStatus === 'working') {
        setPaused(false);
        setReadyPopupOpen(false);
      }
      postToHost({ type: 'simulateAgent', status: nextStatus, taskLabel: label });
    },
    [settings.autoDismissOnResults],
  );

  const handleGameFinish = useCallback(
    (
      gameId: GameId,
      score: number,
      xp: number,
      meta?: { bestStreak?: number; eloDelta?: number },
    ) => {
      recordSession(gameId, score, xp, meta);
    },
    [recordSession],
  );

  const visibleGames = GAMES.filter((g) => g.mode === activeTab);

  const handleTabKeyDown = (e: React.KeyboardEvent, tab: ModeTab) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveTab(tab === 'brain' ? 'arcade' : 'brain');
    }
  };

  return (
    <div className="arcade-shell">
      {/* Header */}
      <header className="app-header">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">
            <Gamepad2 size={22} />
          </div>
          <div>
            <h1 className="brand-title">
              Agent Arcade
              <span className="brand-badge">{inVsCode ? 'VS Code' : 'Preview'}</span>
            </h1>
            <p className="brand-greeting">Ready for a quick break?</p>
          </div>
        </div>

        <div className="header-stats">
          <div className="stat-pill" title={`Level ${levelInfo.level} (${levelInfo.currentLevelXp}/${levelInfo.nextLevelXp} XP)`}>
            <span>Lv {levelInfo.level}</span>
            <div className="level-bar-wrap" aria-hidden="true">
              <div className="level-bar-fill" style={{ width: `${levelInfo.progressPct}%` }} />
            </div>
          </div>

          <div className="stat-pill tabular">
            <Trophy size={15} color="#a78bfa" />
            <span>{progress.xp}</span>
            <span className="label">XP</span>
          </div>

          <div className="stat-pill tabular" title="Matiks-inspired Brain Rating">
            <Brain size={15} color="#06b6d4" />
            <span>{progress.brainRating}</span>
            <span className="label">ELO</span>
          </div>

          <div className="stat-pill tabular">
            <Flame size={15} color="#f59e0b" />
            <span>{progress.streakDays}d</span>
            <span className="label">Streak</span>
          </div>

          <button
            type="button"
            className="icon-btn"
            aria-label="Open settings"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-card" aria-label="Agent status and introduction">
        <div className="hero-copy">
          <h2>Your AI is coding. Your brain doesn&apos;t have to wait.</h2>
          <p>
            Take a quick challenge while your agent does the heavy lifting. Designed to pop in
            while the agent thinks and auto-dismiss the moment your results arrive.
          </p>
        </div>

        <div className="agent-panel">
          <div className="agent-status-pill" data-status={agent.status} role="status" aria-live="polite">
            <span className="pulse-dot" aria-hidden="true" />
            <span>
              {agent.status === 'working'
                ? 'Agent working'
                : agent.status === 'completed'
                  ? 'Task completed'
                  : 'Waiting for agent'}
            </span>
          </div>

          <div className="agent-sim-controls" aria-label="Simulate agent state">
            <button
              type="button"
              className={`sim-btn ${agent.status === 'working' ? 'active' : ''}`}
              onClick={() => simulateAgent('working')}
            >
              Simulate Thinking
            </button>
            <button
              type="button"
              className={`sim-btn ${agent.status === 'completed' ? 'active' : ''}`}
              onClick={() => simulateAgent('completed')}
            >
              Simulate Results
            </button>
            <button
              type="button"
              className={`sim-btn ${agent.status === 'waiting' ? 'active' : ''}`}
              onClick={() => simulateAgent('waiting')}
            >
              Idle
            </button>
          </div>
        </div>
      </section>

      {agent.status === 'completed' && (
        <div className="dismiss-banner" role="status">
          <span>
            <strong>Results ready!</strong>{' '}
            {settings.autoDismissOnResults
              ? 'Game paused & progress saved — auto-dismissing back to your editor.'
              : 'Your agent finished its task.'}
          </span>
          {inVsCode && (
            <button
              type="button"
              className="secondary-btn"
              onClick={() => postToHost({ type: 'requestDismiss' })}
            >
              Return to Code
            </button>
          )}
        </div>
      )}

      {/* Main Content: Either Active Game Stage OR Lobby */}
      {activeGame ? (
        <main className="game-stage">
          <div className="stage-header">
            <div className="stage-title-group">
              <button
                type="button"
                className="back-btn"
                onClick={() => {
                  setActiveGame(null);
                  setPaused(false);
                }}
              >
                <ArrowLeft size={15} /> Lobby
              </button>
              <h2>{activeGame.title}</h2>
              {activeGame.matiksInspired && <span className="matiks-tag">Matiks Style</span>}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {activeGame.controlsHint}
              </span>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? <Play size={15} /> : <Pause size={15} />}
                {paused ? 'Resume' : 'Pause'}
              </button>
            </div>
          </div>

          {activeGame.id === 'speed-math' && (
            <SpeedMathDuel
              paused={paused}
              onFinish={(s, xp, m) => handleGameFinish('speed-math', s, xp, m)}
            />
          )}
          {activeGame.id === 'math-maze' && (
            <MathMaze
              paused={paused}
              onFinish={(s, xp, m) => handleGameFinish('math-maze', s, xp, m)}
            />
          )}
          {activeGame.id === 'cross-math' && (
            <CrossMathGrid
              paused={paused}
              onFinish={(s, xp, m) => handleGameFinish('cross-math', s, xp, m)}
            />
          )}
          {activeGame.id === 'mindsnap' && (
            <MindsnapMatrix
              paused={paused}
              onFinish={(s, xp, m) => handleGameFinish('mindsnap', s, xp, m)}
            />
          )}
          {activeGame.id === 'neon-snake' && (
            <NeonSnake
              paused={paused}
              onFinish={(s, xp) => handleGameFinish('neon-snake', s, xp)}
            />
          )}
          {activeGame.id === 'cyber-breakout' && (
            <CyberBreakout
              paused={paused}
              onFinish={(s, xp) => handleGameFinish('cyber-breakout', s, xp)}
            />
          )}
          {activeGame.id === 'neon-2048' && (
            <Neon2048
              paused={paused}
              onFinish={(s, xp) => handleGameFinish('neon-2048', s, xp)}
            />
          )}
          {activeGame.id === 'reflex-dash' && (
            <ReflexDash
              paused={paused}
              onFinish={(s, xp) => handleGameFinish('reflex-dash', s, xp)}
            />
          )}
        </main>
      ) : (
        <main>
          <div className="mode-tabs">
            <div className="tablist" role="tablist" aria-label="Game Modes">
              <button
                type="button"
                role="tab"
                id="tab-brain"
                className="mode-tab"
                aria-selected={activeTab === 'brain'}
                tabIndex={activeTab === 'brain' ? 0 : -1}
                onClick={() => setActiveTab('brain')}
                onKeyDown={(e) => handleTabKeyDown(e, 'brain')}
              >
                <Brain size={17} /> BRAIN TRAINING
              </button>
              <button
                type="button"
                role="tab"
                id="tab-arcade"
                className="mode-tab"
                aria-selected={activeTab === 'arcade'}
                tabIndex={activeTab === 'arcade' ? 0 : -1}
                onClick={() => setActiveTab('arcade')}
                onKeyDown={(e) => handleTabKeyDown(e, 'arcade')}
              >
                <Gamepad2 size={17} /> ARCADE
              </button>
            </div>
            <span className="mode-subtitle">
              {activeTab === 'brain'
                ? 'Matiks-inspired mental math, pathfinding & working memory drills'
                : 'Lightweight, interruptible 60fps Canvas & tactical mini-games'}
            </span>
          </div>

          <div
            role="tabpanel"
            aria-labelledby={activeTab === 'brain' ? 'tab-brain' : 'tab-arcade'}
            style={{ marginTop: 18 }}
          >
            <div className="games-grid">
              {visibleGames.map((game) => {
                const stats = progress.statsByGame[game.id];
                return (
                  <button
                    key={game.id}
                    type="button"
                    className="game-card"
                    onClick={() => {
                      setActiveGame(game);
                      setPaused(false);
                    }}
                  >
                    <div>
                      <div className="game-card-top">
                        <div className="game-icon-box" data-accent={game.accent}>
                          <GameIcon id={game.id} />
                        </div>
                        {game.matiksInspired && <span className="matiks-tag">Matiks</span>}
                      </div>

                      <h3 style={{ marginTop: 14 }}>{game.title}</h3>
                      <p>{game.tagline}</p>
                    </div>

                    <div className="game-card-meta">
                      <span>
                        {game.avgDuration} • {game.difficulty}
                        {stats?.highScore ? ` • Best ${stats.highScore}` : ''}
                      </span>
                      <span className="play-cta">
                        Play <Play size={13} />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </main>
      )}

      <SettingsDialog
        open={settingsOpen}
        settings={settings}
        onUpdate={updateSettings}
        onResetProgress={resetProgress}
        onClose={() => setSettingsOpen(false)}
      />

      <AgentReadyDialog
        open={readyPopupOpen}
        taskLabel={agent.taskLabel}
        onGoToResults={() => {
          setReadyPopupOpen(false);
          postToHost({ type: 'requestDismiss' });
        }}
        onKeepPlaying={() => {
          setReadyPopupOpen(false);
          setPaused(false);
        }}
      />
    </div>
  );
}

export default App;
