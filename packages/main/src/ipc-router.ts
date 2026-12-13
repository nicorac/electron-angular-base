import { BrowserWindow, ipcMain, IpcMainInvokeEvent } from 'electron';

import type {
  BroadcastTarget,
  IpcInvokeArgs,
  IpcInvokeCommand,
  IpcInvokeResult,
  IpcSendMap,
  IpcSendMessage,
  RendererRole,
  RendererToRendererEnvelope
} from '@local/shared';

const CHANNEL_SEND_TO_MAIN = 'ipc:send-to-main';
const CHANNEL_SEND_TO_RENDERER = 'ipc:send-to-renderer';
const CHANNEL_FROM_MAIN = 'ipc:from-main';
const CHANNEL_INVOKE = 'ipc:invoke';

export interface WindowGetters {
  getControlWindow: () => BrowserWindow | null;
  getPublicWindow: () => BrowserWindow | null;
}

export type InvokeHandler<C extends IpcInvokeCommand> = (
  args: IpcInvokeArgs<C>,
  event: IpcMainInvokeEvent
) => Promise<IpcInvokeResult<C>> | IpcInvokeResult<C>;

type AnyInvokeHandler = (
  args: unknown,
  event: IpcMainInvokeEvent
) => unknown;

export class AppIpcRouter {
  private readonly sendListeners = new Set<
    (msg: IpcSendMessage, senderRole: RendererRole | 'unknown') => void
  >();

  private readonly invokeHandlers = new Map<IpcInvokeCommand, AnyInvokeHandler>();

  constructor(private readonly windows: WindowGetters) {}

  public register(): void {
    this.registerSendListeners();
    this.registerInvokeListener();
  }

  public handle<C extends IpcInvokeCommand>(command: C, handler: InvokeHandler<C>): void {
    // Bridge generic handler signature through unknown for heterogeneous map storage
    this.invokeHandlers.set(command, handler as unknown as AnyInvokeHandler);
  }

  public onRendererMessage(
    listener: (msg: IpcSendMessage, senderRole: RendererRole | 'unknown') => void
  ): () => void {
    this.sendListeners.add(listener);
    return () => {
      this.sendListeners.delete(listener);
    };
  }

  public sendToControl<T extends keyof IpcSendMap>(
    type: T,
    args?: IpcSendMap[T]
  ): void {
    const message = { type, args } as unknown as IpcSendMessage;
    this.safeSend(this.windows.getControlWindow(), {
      from: 'main',
      message
    });
  }

  public sendToPublic<T extends keyof IpcSendMap>(
    type: T,
    args?: IpcSendMap[T]
  ): void {
    const message = { type, args } as unknown as IpcSendMessage;
    this.safeSend(this.windows.getPublicWindow(), {
      from: 'main',
      message
    });
  }

  public broadcastToRenderers<T extends keyof IpcSendMap>(
    type: T,
    args?: IpcSendMap[T]
  ): void {
    const message = { type, args } as unknown as IpcSendMessage;
    this.safeSend(this.windows.getControlWindow(), { from: 'main', message });
    this.safeSend(this.windows.getPublicWindow(), { from: 'main', message });
  }

  private registerSendListeners(): void {

    ipcMain.on(CHANNEL_SEND_TO_MAIN, (event, message: IpcSendMessage) => {
      const senderRole = this.resolveRoleBySenderId(event.sender.id);
      for (const listener of this.sendListeners) {
        listener(message, senderRole);
      }
    });

    ipcMain.on(
      CHANNEL_SEND_TO_RENDERER,
      (event, envelope: RendererToRendererEnvelope) => {
        const senderRole = this.resolveRoleBySenderId(event.sender.id);
        const fromRole: RendererRole = senderRole === 'unknown' ? 'control' : senderRole;
        this.deliverToTarget(envelope.target, envelope.message, fromRole, event.sender.id);
      }
    );

  }

  private registerInvokeListener(): void {
    ipcMain.handle(
      CHANNEL_INVOKE,
      async (
        event: IpcMainInvokeEvent,
        command: IpcInvokeCommand,
        args: unknown
      ): Promise<unknown> => {
        const handler = this.invokeHandlers.get(command);
        if (!handler) {
          throw new Error(`No IPC invoke handler registered for command: ${String(command)}`);
        }
        return await handler(args, event);
      }
    );
  }

  private resolveRoleBySenderId(senderId: number): RendererRole | 'unknown' {
    const controlWin = this.windows.getControlWindow();
    if (controlWin && !controlWin.isDestroyed() && controlWin.webContents.id === senderId) {
      return 'control';
    }

    const publicWin = this.windows.getPublicWindow();
    if (publicWin && !publicWin.isDestroyed() && publicWin.webContents.id === senderId) {
      return 'public';
    }

    return 'unknown';
  }

  private deliverToTarget(
    target: BroadcastTarget,
    message: IpcSendMessage,
    from: RendererRole,
    senderWebContentsId: number
  ): void {
    const controlWin = this.windows.getControlWindow();
    const publicWin = this.windows.getPublicWindow();

    if (target === 'control' || target === 'all') {
      if (controlWin && !controlWin.isDestroyed() && controlWin.webContents.id !== senderWebContentsId) {
        this.safeSend(controlWin, { from, message });
      }
    }

    if (target === 'public' || target === 'all') {
      if (publicWin && !publicWin.isDestroyed() && publicWin.webContents.id !== senderWebContentsId) {
        this.safeSend(publicWin, { from, message });
      }
    }
  }

  private safeSend(
    win: BrowserWindow | null,
    payload: { from: 'main' | RendererRole; message: IpcSendMessage }
  ): void {
    if (!win || win.isDestroyed() || win.webContents.isDestroyed()) {
      return;
    }
    win.webContents.send(CHANNEL_FROM_MAIN, payload);
  }
}
