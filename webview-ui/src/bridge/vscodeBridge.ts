import type { HostMessage, PlayerProgress, AppSettings } from '../types';

interface VsCodeApi {
  postMessage(message: unknown): void;
  getState<T = unknown>(): T | undefined;
  setState<T = unknown>(newState: T): void;
}

declare global {
  interface Window {
    acquireVsCodeApi?: () => VsCodeApi;
  }
}

let cachedApi: VsCodeApi | null | undefined;

function getVsCodeApi(): VsCodeApi | null {
  if (cachedApi !== undefined) return cachedApi;
  if (typeof window !== 'undefined' && typeof window.acquireVsCodeApi === 'function') {
    cachedApi = window.acquireVsCodeApi();
  } else {
    cachedApi = null;
  }
  return cachedApi;
}

export const isVsCodeWebview = (): boolean => getVsCodeApi() !== null;

export function postToHost(message: Record<string, unknown>): void {
  const api = getVsCodeApi();
  if (api) {
    api.postMessage(message);
  }
}

export function subscribeHostMessages(handler: (msg: HostMessage) => void): () => void {
  const listener = (event: MessageEvent<HostMessage>) => {
    if (event.data && typeof event.data === 'object' && 'type' in event.data) {
      handler(event.data);
    }
  };
  window.addEventListener('message', listener);
  return () => window.removeEventListener('message', listener);
}

const PROGRESS_KEY = 'agent_arcade_progress_v1';
const SETTINGS_KEY = 'agent_arcade_settings_v1';

export function loadStoredProgress(fallback: PlayerProgress): PlayerProgress {
  const api = getVsCodeApi();
  if (api) {
    const state = api.getState<{ progress?: PlayerProgress }>();
    if (state?.progress) return { ...fallback, ...state.progress };
  }
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      return { ...fallback, ...JSON.parse(raw) };
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
}

export function saveStoredProgress(progress: PlayerProgress): void {
  const api = getVsCodeApi();
  if (api) {
    const prev = api.getState<Record<string, unknown>>() ?? {};
    api.setState({ ...prev, progress });
    api.postMessage({ type: 'saveProgress', progress });
  }
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

export function loadStoredSettings(fallback: AppSettings): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...fallback, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return fallback;
}

export function saveStoredSettings(settings: AppSettings): void {
  const api = getVsCodeApi();
  if (api) {
    api.postMessage({ type: 'updateSettings', settings });
  }
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
