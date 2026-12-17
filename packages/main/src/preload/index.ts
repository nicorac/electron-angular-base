import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';

import type {
  AppIpcApi,
  BroadcastTarget,
  IpcInvokeArgs,
  IpcInvokeCommand,
  IpcInvokeResult,
  IpcSendMap,
  IpcSendMessage,
  RendererRole
} from '@local/shared';

const CHANNEL_SEND_TO_MAIN = 'ipc:send-to-main';
const CHANNEL_SEND_TO_RENDERER = 'ipc:send-to-renderer';
const CHANNEL_FROM_MAIN = 'ipc:from-main';
const CHANNEL_INVOKE = 'ipc:invoke';

interface IncomingRendererPayload {
  from: 'main' | RendererRole;
  message: IpcSendMessage;
}

const api: AppIpcApi = {

  sendToMain: <T extends keyof IpcSendMap>(type: T, args?: IpcSendMap[T]): void => {
    const payload = { type, args } as unknown as IpcSendMessage;
    ipcRenderer.send(CHANNEL_SEND_TO_MAIN, payload);
  },

  sendToRenderer: <T extends keyof IpcSendMap>(
    target: BroadcastTarget,
    type: T,
    args?: IpcSendMap[T]
  ): void => {
    const message = { type, args } as unknown as IpcSendMessage;
    ipcRenderer.send(CHANNEL_SEND_TO_RENDERER, { target, message });
  },

  invoke: <C extends IpcInvokeCommand>(
    command: C,
    args?: IpcInvokeArgs<C>
  ): Promise<IpcInvokeResult<C>> => {
    // Invoke is handled exclusively in main and resolves only for the calling renderer
    return ipcRenderer.invoke(CHANNEL_INVOKE, command, args) as Promise<IpcInvokeResult<C>>;
  },

  onMessage: (
    listener: (msg: IpcSendMessage, meta: { from: 'main' | RendererRole }) => void
  ): (() => void) => {
    const handler = (_event: IpcRendererEvent, data: IncomingRendererPayload): void => {
      listener(data.message, { from: data.from });
    };

    ipcRenderer.on(CHANNEL_FROM_MAIN, handler);

    // Return cleanup callback to detach listener when no longer needed
    return () => {
      ipcRenderer.removeListener(CHANNEL_FROM_MAIN, handler);
    };
  }

};

contextBridge.exposeInMainWorld('appIpc', api);
