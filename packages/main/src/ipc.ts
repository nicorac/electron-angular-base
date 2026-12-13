import { app, BrowserWindow } from 'electron/main';
import { forward, handle, listen } from './ipc-bridge.js';
import { AppWindows } from './window.js';

// const storage = new Storage();

export const setupIpcHandlers = (): void => {

  // ─── Window controls (fire-and-forget) ────────────────────────────────────
  listen('window:close', event => {
    BrowserWindow.fromWebContents(event.sender)?.close();
  });

  listen('window:minimize', event => {
    BrowserWindow.fromWebContents(event.sender)?.minimize();
  });

  listen('window:maximize', event => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win) return;
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
  });

  // ─── Commands forwarded to karaoke window -────────────────────────────────
  forward('karaoke:ping', event => {
    // detect the sender window
    const senderWin = BrowserWindow.fromWebContents(event.sender);
    // send the message to the other one
    return senderWin === AppWindows.karaoke ? AppWindows.main : AppWindows.karaoke;
  });

  // ─── App info ─────────────────────────────────────────────────────────────
  handle('app:versions', () => ({
    app: app.getVersion(),
    node: process.versions.node,
    chrome: process.versions.chrome,
    electron: process.versions.electron,
    platform: process.platform
  }));
};
