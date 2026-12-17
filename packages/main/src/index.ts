import { app, BrowserWindow } from 'electron';
import unhandled from 'electron-unhandled';
import path from 'path';
import { serve } from './config.js';
import { createIpcBridge } from './ipc-bridge.js';
import logger from './logger.js';
import { setupHotReload } from './utils.js';
import { createAppWindows, getAppWindowGetters } from './window.js';

if (serve) {
  import('electron-debug')
    .then(debug => debug.default({ isEnabled: true, showDevTools: false }));
}

const ipcBridge = createIpcBridge(getAppWindowGetters());

/**
 * Catch unhandled errors and promise rejections in your Electron app.
 */
unhandled({
  logger: err => logger.error(err),
  showDialog: true
});

// TODO: Show "Report Crash" dialog
const handleCrash = (err: Error) => {
  logger.error(err);
  throw err;
};

// In dev, `electron .` has no bundled .icns, so the Dock shows the default
// Electron icon unless we set it explicitly. Packaged mac builds don't need
// this — electron-builder embeds the generated .icns in the .app bundle.
if (serve && process.platform === 'darwin') {
  app.dock?.setIcon(path.join(app.getAppPath(), 'assets/icons/icon.png'));
}

// Open V8 inspector on 127.0.0.1:9229 for the main process in dev mode
if (process.env.ELECTRON_DEBUG) {
  app.commandLine.appendSwitch('remote-debugging-port', '9222')
  // inspector.open(9229, '127.0.0.1', false);
}
// attach to app initialization
app
  .whenReady()
  .then(() => {
    ipcBridge.register();
    createAppWindows();
  })
  .catch(handleCrash);

/**
 * Close the app when all the windows has been closed
 * (note: in debug the app won't close...)
 */
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// macOS: re-create a window when the dock icon is clicked with no windows open
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createAppWindows();
  }
});

// Setup hot reload
if (serve) setupHotReload(app);
