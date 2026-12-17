import { app } from 'electron';
import { AppIpcRouter, WindowGetters } from './ipc-router.js';

export interface IpcBridgeController {
  router: AppIpcRouter;
  register: () => void;
}

export function createIpcBridge(windows: WindowGetters): IpcBridgeController {

  const router = new AppIpcRouter(windows);

  function register(): void {
    // Register default generic invoke handlers
    router.handle('app:get-version', () => app.getVersion());

    router.onRendererMessage((msg, senderRole) => {
      if (msg.type === 'app:ping') {
        console.log('Ping received from:', senderRole);
      }
    });

    router.register();
  }

  return {
    router,
    register
  };
}
