import { app, BrowserWindow, shell } from 'electron';
import path from 'path';
import { serve } from './config.js';
import logger from './logger.js';

import type { RendererRole } from '@local/shared';
import type { WindowGetters } from './ipc-router.js';
const baseServeURL = 'http://localhost:4200';
const baseDistURL = './dist/renderer/browser/index.html';
const preloadPath = './dist/main/preload/index.js';
const iconPath = './assets/icons/icon-512.png';

// App window references keyed by renderer role
export const AppWindows: Partial<Record<RendererRole, BrowserWindow>> = {
  control: undefined,
  public: undefined
};

export function getControlWindow(): BrowserWindow | null {
  return AppWindows.control ?? null;
}

export function getPublicWindow(): BrowserWindow | null {
  return AppWindows.public ?? null;
}

export function getAppWindowGetters(): WindowGetters {
  return {
    getControlWindow,
    getPublicWindow
  };
}

export function createAppWindows(): void {
  createWindow('control');
  createWindow('public');
}

/**
 * Creates an application window
 */
function createWindow(windowRole: RendererRole): BrowserWindow {

  if (AppWindows[windowRole]) {
    return AppWindows[windowRole];
  }

  const win: BrowserWindow = new BrowserWindow({
    width: 600,
    height: 450,
    name: windowRole,
    windowStatePersistence: true,
    title: windowRole,
    autoHideMenuBar: true,
    icon: path.join(app.getAppPath(), iconPath),
    webPreferences: {
      nodeIntegration: false,
      sandbox: true,
      allowRunningInsecureContent: false,
      contextIsolation: true,
      webSecurity: true,
      preload: path.join(app.getAppPath(), preloadPath)
    }
  });

  if (serve) {
    void win.loadURL(`${baseServeURL}/#/${windowRole}`);
  } else {
    void win.loadFile(path.join(app.getAppPath(), baseDistURL), { hash: windowRole });
  }

  // Open hyperlinks in external browser
  const wwc = win.webContents;
  wwc.on('will-navigate', (e, url) => {
    if (url !== wwc.getURL()) {
      e.preventDefault();
      shell.openExternal(url).catch(handleWindowError);
    }
  });

  // Never open new Electron windows/popups — external http(s) URLs go to the
  // system browser, everything else is denied.
  wwc.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) {
      shell.openExternal(url).catch(handleWindowError);
    }
    return { action: 'deny' };
  });

  // This app needs no camera/mic/geolocation/notifications — deny by default.
  wwc.session.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });

  win.on('closed', () => {
    AppWindows[windowRole] = undefined;
  });

  // Store reference
  AppWindows[windowRole] = win;
  return win;

}

const handleWindowError = (error: Error): void => {
  logger.error('Window Error:', error);
};
