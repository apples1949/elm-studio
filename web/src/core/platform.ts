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
    __elmFilePicked?: (name: string, base64: string) => void;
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

export interface PickedFile {
  name: string;
  bytes: Uint8Array;
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function pickWithInput(accept: string): Promise<PickedFile | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';
    input.onchange = async () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) return resolve(null);
      resolve({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) });
    };
    document.body.appendChild(input);
    input.click();
  });
}

/**
 * Open any level file (JSON text or binary RTON). Resolves `null` on cancel.
 * Every shell transfers bytes: the desktop host sends base64, Android sends
 * base64 through the JS bridge, the browser reads the File directly.
 */
export async function openFile(): Promise<PickedFile | null> {
  if (isDesktop) {
    const r = await desktopRequest('open-file');
    if (!r.ok || !r.payload) return null;
    try {
      const parsed = JSON.parse(r.payload) as { name: string; base64: string };
      return { name: parsed.name, bytes: base64ToBytes(parsed.base64) };
    } catch {
      return null;
    }
  }
  const bridge = window.AndroidBridge;
  if (isAndroid && bridge?.pickTextFile) {
    return new Promise((resolve) => {
      window.__elmFilePicked = (name, base64) => resolve({ name, bytes: base64ToBytes(base64) });
      bridge.pickTextFile?.();
      setTimeout(() => resolve(null), 300000);
    });
  }
  return pickWithInput('.json,.rton,.txt,application/json,application/octet-stream,text/plain');
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/** Save a binary file (.rton). Desktop/Android write through their native file APIs. */
export async function saveBytes(name: string, bytes: Uint8Array): Promise<{ ok: boolean; path?: string }> {
  const base64 = bytesToBase64(bytes);
  if (isDesktop) {
    const r = await desktopRequest('save-binary', { name, base64 });
    return r.ok ? { ok: true, path: r.payload } : { ok: false };
  }
  if (isAndroid) {
    const bridge = window.AndroidBridge as unknown as { saveBinaryFile?: (n: string, b: string) => string };
    if (bridge?.saveBinaryFile) {
      try {
        return { ok: true, path: bridge.saveBinaryFile(name, base64) };
      } catch (err) {
        toast(`保存失败：${(err as Error).message}`);
        return { ok: false };
      }
    }
    return { ok: false };
  }
  const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([copy], { type: 'application/octet-stream' });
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
