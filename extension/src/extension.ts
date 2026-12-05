import * as vscode from 'vscode';
import { AgentWatcher } from './agentWatcher';
import { ArcadePanel } from './arcadePanel';

export function activate(context: vscode.ExtensionContext): void {
  const watcher = new AgentWatcher(context.storageUri?.fsPath);
  context.subscriptions.push(watcher);

  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = 'agentArcade.open';
  statusBar.text = '$(game) AgentRecess';
  statusBar.tooltip = 'Open AgentRecess (auto-pops when agent is thinking)';
  statusBar.show();
  context.subscriptions.push(statusBar);

  watcher.onDidChangeState((evt) => {
    if (evt.status === 'working') {
      statusBar.text = '$(sync~spin) Agent Thinking • AgentRecess';
    } else if (evt.status === 'completed') {
      statusBar.text = '$(check) Results Ready';
    } else {
      statusBar.text = '$(game) AgentRecess';
    }
    ArcadePanel.handleAgentEvent(context, evt);
  });

  context.subscriptions.push(
    vscode.commands.registerCommand('agentArcade.open', () => {
      ArcadePanel.show(context, false);
    }),
    vscode.commands.registerCommand('agentArcade.agentStarted', () => {
      watcher.setState('working', 'Agent is thinking…');
    }),
    vscode.commands.registerCommand('agentArcade.agentCompleted', () => {
      watcher.setState('completed', 'Results ready!');
    }),
    vscode.commands.registerCommand('agentArcade.toggleSimulator', () => {
      const next = watcher.getStatus() === 'working' ? 'completed' : 'working';
      watcher.setState(next);
    }),
    vscode.window.registerUriHandler({
      handleUri(uri: vscode.Uri) {
        if (uri.path === '/start') {
          watcher.setState('working', 'Agent is thinking…');
        } else if (uri.path === '/complete') {
          watcher.setState('completed', 'Results ready!');
        }
      },
    }),
  );
}

export function deactivate(): void {
  ArcadePanel.currentPanel?.dispose();
}
