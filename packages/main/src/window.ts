import { app, BrowserWindow, shell } from 'electron';
import path from 'path';
import { AppWindowType } from '@local/shared/types.js';
import { serve } from './config.js';
import logger from './logger.js';

const baseServeURL = 'http://localhost:4200';
const baseDistURL = './dist/renderer/browser/index.html';
const preloadPath = './dist/main/preload/index.js';
const iconPath = './assets/icons/icon-512.png';

// app window references
export const AppWindows: Partial<Record<AppWindowType, BrowserWindow>> = {
  main: undefined,
  karaoke: undefined,
}

export function createAppWindows() {
  createWindow('main');
  createWindow('karaoke');
}

/**
 * Creates an application window
 */
export function createWindow(windowType: AppWindowType): BrowserWindow {

  if (AppWindows[windowType]) {
    return AppWindows[windowType];
  }

  const serveURL = `${baseServeURL}/${windowType}`;
  const distURL = `${baseDistURL}#${windowType}`;

  const win: BrowserWindow = new BrowserWindow({
    width: 600,
    height: 450,
    title: windowType,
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
    win.loadURL(serveURL);
  } else {
    win.loadFile(distURL);
  }

  // Open hyperlinks in external browser
  const wc = win.webContents;
  wc.on('will-navigate', (e, url) => {
    if (url != wc.getURL()) {
      e.preventDefault();
      shell.openExternal(url).catch(handleWindowError);
    }
  });

  // Never open new Electron windows/popups — external http(s) URLs go to the
  // system browser, everything else is denied.
  wc.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) {
      shell.openExternal(url).catch(handleWindowError);
    }
    return { action: 'deny' };
  });

  // This app needs no camera/mic/geolocation/notifications — deny by default.
  wc.session.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });

  win.on('closed', () => {
    win.destroy();
    AppWindows[windowType] = undefined;
  });

  // store reference
  AppWindows[windowType] = win;

  return win;
}

const handleWindowError = (error: Error) => {
  logger.error('Window Error:', error);
};
