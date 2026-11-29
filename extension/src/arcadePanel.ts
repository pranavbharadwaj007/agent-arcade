import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import type { AgentEvent } from './agentWatcher';

const PROGRESS_KEY = 'agentArcade.progress';

export class ArcadePanel {
  public static currentPanel: ArcadePanel | undefined;
  private readonly panel: vscode.WebviewPanel;
  private readonly context: vscode.ExtensionContext;
  private dismissTimer: NodeJS.Timeout | undefined;
  private disposables: vscode.Disposable[] = [];

  private constructor(panel: vscode.WebviewPanel, context: vscode.ExtensionContext) {
    this.panel = panel;
    this.context = context;

    this.panel.webview.html = this.getHtmlForWebview(this.panel.webview);

    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);

    this.panel.webview.onDidReceiveMessage(
      (msg: { type: string; progress?: unknown; status?: string; taskLabel?: string }) => {
        if (msg.type === 'ready') {
          const saved = this.context.globalState.get(PROGRESS_KEY);
          if (saved) {
            void this.panel.webview.postMessage({ type: 'initState', progress: saved });
          }
        } else if (msg.type === 'saveProgress' && msg.progress) {
          void this.context.globalState.update(PROGRESS_KEY, msg.progress);
        } else if (msg.type === 'requestDismiss') {
          this.dismissNow();
        }
      },
      null,
      this.disposables,
    );
  }

  public static show(context: vscode.ExtensionContext, preserveFocus = false): ArcadePanel {
    if (ArcadePanel.currentPanel) {
      ArcadePanel.currentPanel.cancelPendingDismiss();
      ArcadePanel.currentPanel.panel.reveal(vscode.ViewColumn.Beside, preserveFocus);
      return ArcadePanel.currentPanel;
    }

    const distPath = vscode.Uri.file(path.join(context.extensionPath, '..', 'webview-ui', 'dist'));
    const panel = vscode.window.createWebviewPanel(
      'agentArcade',
      'Agent Arcade',
      { viewColumn: vscode.ViewColumn.Beside, preserveFocus },
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [distPath],
      },
    );

    ArcadePanel.currentPanel = new ArcadePanel(panel, context);
    return ArcadePanel.currentPanel;
  }

  public static handleAgentEvent(context: vscode.ExtensionContext, evt: AgentEvent): void {
    const cfg = vscode.workspace.getConfiguration('agentArcade');
    const autoPopup = cfg.get<boolean>('autoPopupOnThinking', true);
    const autoDismiss = cfg.get<boolean>('autoDismissOnResults', true);
    const dismissDelayMs = cfg.get<number>('dismissDelayMs', 1200);
    const preserveFocus = cfg.get<boolean>('preserveEditorFocus', false);

    if (evt.status === 'working') {
      if (autoPopup) {
        const instance = ArcadePanel.show(context, preserveFocus);
        instance.postAgentEvent(evt);
      } else if (ArcadePanel.currentPanel) {
        ArcadePanel.currentPanel.postAgentEvent(evt);
      }
      return;
    }

    if (evt.status === 'completed') {
      if (ArcadePanel.currentPanel) {
        ArcadePanel.currentPanel.postAgentEvent(evt);
      }
      return;
    }

    if (ArcadePanel.currentPanel) {
      ArcadePanel.currentPanel.postAgentEvent(evt);
    }
  }

  public postAgentEvent(evt: AgentEvent): void {
    void this.panel.webview.postMessage({
      type: 'agentState',
      status: evt.status,
      taskLabel: evt.taskLabel,
      startedAt: evt.status === 'working' ? evt.timestamp : undefined,
      completedAt: evt.status === 'completed' ? evt.timestamp : undefined,
    });
  }

  public scheduleDismiss(delayMs: number): void {
    this.cancelPendingDismiss();
    this.dismissTimer = setTimeout(() => {
      this.dismissNow();
    }, Math.max(0, delayMs));
  }

  public cancelPendingDismiss(): void {
    if (this.dismissTimer) {
      clearTimeout(this.dismissTimer);
      this.dismissTimer = undefined;
    }
  }

  public dismissNow(): void {
    this.cancelPendingDismiss();
    this.panel.dispose();
  }

  private getHtmlForWebview(webview: vscode.Webview): string {
    const distDir = path.join(this.context.extensionPath, '..', 'webview-ui', 'dist');
    const indexPath = path.join(distDir, 'index.html');

    if (!fs.existsSync(indexPath)) {
      return `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;color:#e2e8f0;background:#070913">
        <h2>Agent Arcade UI not built</h2>
        <p>Run <code>npm run build:webview</code> in the project root first.</p>
      </body></html>`;
    }

    let html = fs.readFileSync(indexPath, 'utf8');
    const distUri = webview.asWebviewUri(vscode.Uri.file(distDir));
    html = html.replace(/(src|href)="\.\/([^"]+)"/g, (_match, attr, relPath) => {
      return `${attr}="${distUri}/${relPath}"`;
    });

    return html;
  }

  public dispose(): void {
    this.cancelPendingDismiss();
    ArcadePanel.currentPanel = undefined;
    while (this.disposables.length) {
      const d = this.disposables.pop();
      d?.dispose();
    }
  }
}
