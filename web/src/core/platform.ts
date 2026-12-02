/**
 * Thin platform bridge.
 *
 * The same bundle runs in three shells:
 *  - web      : plain browser (GitHub Pages), uses <input type=file> + downloads
 *  - desktop  : .NET/WebView2 window, calls a native menu/file-dialog bridge
 *  - android  : WebView activity, calls `AndroidBridge` when present
 */
export type Platform = 'web' | 'desktop' | 'android';

declare global {
  interface Window {
    __ELM_STUDIO_PLATFORM__?: Platform;
    chrome?: { webview?: { postMessage: (msg: unknown) => void; addEventListener: (t: string, cb: (e: { data: unknown }) => void) => void } };
    AndroidBridge?: {
      saveTextFile?: (name: string, content: string) => string;
      pickTextFile?: () => void;
      toast?: (msg: string) => void;
    };
    __elmNativeReply?: (requestId: string, ok: boolean, payload: string) => void;
    __elmFilePicked?: (name: string, content: string) => void;
  }
}

export const platform: Platform = (() => {
  if (window.__ELM_STUDIO_PLATFORM__) return window.__ELM_STUDIO_PLATFORM__;
  if (window.AndroidBridge) return 'android';
  if (window.chrome?.webview) return 'desktop';
  return 'web';
})();

export const isDesktop = platform === 'desktop';
export const isAndroid = platform === 'android';

let seq = 0;
const pending = new Map<string, (value: { ok: boolean; payload: string }) => void>();

window.__elmNativeReply = (requestId, ok, payload) => {
  const resolve = pending.get(requestId);
  if (resolve) {
    pending.delete(requestId);
    resolve({ ok, payload });
  }
};

function desktopRequest(cmd: string, payload: Record<string, unknown> = {}): Promise<{ ok: boolean; payload: string }> {
  return new Promise((resolve) => {
    const id = `r${++seq}`;
    pending.set(id, resolve);
    window.chrome?.webview?.postMessage({ id, cmd, ...payload });
    setTimeout(() => {
      if (pending.has(id)) {
        pending.delete(id);
        resolve({ ok: false, payload: 'timeout' });
      }
    }, 120000);
  });
}

function toast(message: string): void {
  if (window.AndroidBridge?.toast) window.AndroidBridge.toast(message);
  // eslint-disable-next-line no-console
  else console.info(message);
}

/** Save a text file. Returns the destination when the platform reports one. */
export async function saveTextFile(name: string, content: string): Promise<{ ok: boolean; path?: string }> {
  if (isDesktop) {
    const r = await desktopRequest('save-file', { name, content });
    return r.ok ? { ok: true, path: r.payload } : { ok: false };
  }
  if (isAndroid) {
    try {
      const result = window.AndroidBridge?.saveTextFile?.(name, content) ?? '';
      return { ok: true, path: result };
    } catch (err) {
      toast(`保存失败：${(err as Error).message}`);
      return { ok: false };
    }
  }
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return { ok: true, path: name };
}

function pickWithInput(accept: string): Promise<{ name: string; content: string } | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';
    input.onchange = async () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) return resolve(null);
      resolve({ name: file.name, content: await file.text() });
    };
    document.body.appendChild(input);
    input.click();
  });
}

/** Open a text file chosen by the user. Resolves `null` when cancelled. */
export async function openTextFile(): Promise<{ name: string; content: string } | null> {
  if (isDesktop) {
    const r = await desktopRequest('open-file');
    if (!r.ok || !r.payload) return null;
    try {
      const parsed = JSON.parse(r.payload) as { name: string; content: string };
      return parsed;
    } catch {
      return null;
    }
  }
  const bridge = window.AndroidBridge;
  if (isAndroid && bridge?.pickTextFile) {
    return new Promise((resolve) => {
      window.__elmFilePicked = (name, content) => resolve({ name, content });
      bridge.pickTextFile?.();
      setTimeout(() => resolve(null), 300000);
    });
  }
  return pickWithInput('.json,application/json,.txt,text/plain');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
