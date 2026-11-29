# Agent Arcade

**Your AI is coding. Your brain doesn't have to wait.**

Agent Arcade is a modular IDE gaming & Matiks-inspired brain-training experience built with React, TypeScript, Vite, HTML Canvas, and a VS Code Extension host that **automatically pops in when your AI agent is thinking and auto-dismisses when results arrive**.

## Architecture

- `webview-ui/` — Standalone React + TypeScript + Vite application (works in any browser or inside a VS Code Webview via `src/bridge/vscodeBridge.ts`).
- `extension/` — VS Code Extension (`AgentWatcher`, `ArcadePanel`, status bar indicator, URI handler, and task/file watchers).

## Quick Start (Standalone Preview)

```bash
npm run dev
```

## Run in VS Code (Auto-Popup & Auto-Dismiss)

1. Build both the webview UI and extension:
   ```bash
   npm run build
   ```
2. Launch VS Code with the extension loaded:
   ```bash
   code --extensionDevelopmentPath=/Users/pranavn/.gemini/antigravity/scratch/agent-arcade/extension
   ```
3. **Auto-Popup Triggers**:
   - **State file hook**: Write `{"state":"working","task":"Refactoring"}` to `~/.agent-arcade/state.json` (or `.agent-arcade-state.json` in your workspace) to pop in, and `{"state":"completed"}` to pause, save, and auto-dismiss.
   - **VS Code Tasks**: Long-running VS Code tasks automatically trigger the pop-in/dismiss lifecycle when `agentArcade.watchTerminalActivity` is enabled.
   - **Commands / URI**: `Agent Arcade: Signal Agent Thinking (Pop In)` / `vscode://agent-arcade.agent-arcade/start` and `/complete`.
