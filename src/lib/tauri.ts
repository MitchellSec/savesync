// Bridge to the desktop (Tauri) build. In the browser build these commands are never reached
// unless the page runs inside the desktop shell.

interface TauriInternals {
  invoke<T>(command: string, args?: Record<string, unknown>, options?: unknown): Promise<T>;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternals;
  }
}

export function invoke<T>(command: string, args: Record<string, unknown> = {}, options?: unknown): Promise<T> {
  if (!window.__TAURI_INTERNALS__) return Promise.reject('native-app-required');
  return window.__TAURI_INTERNALS__.invoke<T>(command, args, options);
}
