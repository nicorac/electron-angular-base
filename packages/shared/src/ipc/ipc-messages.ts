export type RendererRole = 'control' | 'public';
export type BroadcastTarget = RendererRole | 'all';

// Fire-and-forget messages (no return value)
export interface IpcSendMap {
  'app:ping': undefined;
  'app:ready': {
    route?: string;
  };
  'state:publish': {
    key?: string;
    value?: unknown;
  };
  'view:navigate': {
    route?: string;
  };
  'ui:notify': {
    message?: string;
    level?: 'info' | 'warning' | 'error';
  };
}

// Request/response commands (always return a Promise resolved by main)
export interface IpcInvokeMap {
  'app:get-version': {
    args?: undefined;
    result: string;
  };
  'config:get-value': {
    args?: {
      key?: string;
    };
    result: unknown;
  };
  'config:set-value': {
    args?: {
      key?: string;
      value?: unknown;
    };
    result: { ok: boolean };
  };
}

export type IpcSendType = keyof IpcSendMap;
export type IpcInvokeCommand = keyof IpcInvokeMap;

export type IpcSendMessage<T extends IpcSendType = IpcSendType> = {
  [K in T]: IpcSendMap[K] extends undefined
    ? { type: K; args?: undefined }
    : { type: K; args?: IpcSendMap[K] };
}[T];

export type IpcInvokeArgs<C extends IpcInvokeCommand> = IpcInvokeMap[C]['args'];
export type IpcInvokeResult<C extends IpcInvokeCommand> = IpcInvokeMap[C]['result'];

export interface RendererToRendererEnvelope<T extends IpcSendType = IpcSendType> {
  target: BroadcastTarget;
  message: IpcSendMessage<T>;
}

export interface AppIpcApi {
  // Fire-and-forget renderer -> main
  sendToMain: <T extends IpcSendType>(
    type: T,
    args?: IpcSendMap[T]
  ) => void;

  // Fire-and-forget renderer -> control / public / all via main
  sendToRenderer: <T extends IpcSendType>(
    target: BroadcastTarget,
    type: T,
    args?: IpcSendMap[T]
  ) => void;

  // Request/response renderer -> main -> renderer
  invoke: <C extends IpcInvokeCommand>(
    command: C,
    args?: IpcInvokeArgs<C>
  ) => Promise<IpcInvokeResult<C>>;

  // Subscribe to fire-and-forget messages pushed from main or another renderer
  onMessage: (
    listener: (msg: IpcSendMessage, meta: { from: 'main' | RendererRole }) => void
  ) => () => void;
}

declare global {
  interface Window {
    appIpc?: AppIpcApi;
  }
}
