import { DestroyRef, inject, Injectable } from '@angular/core';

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

export type IpcMessageListener = (
  msg: IpcSendMessage,
  meta: { from: 'main' | RendererRole }
) => void;

@Injectable({
  providedIn: 'root'
})
export class ElectronService {

  private readonly destroyRef = inject(DestroyRef);
  private readonly api: AppIpcApi | undefined = globalThis.window?.appIpc;
  private readonly listeners = new Set<IpcMessageListener>();
  private readonly detachBridgeListener: (() => void) | null = null;

  public constructor() {
    if (this.api) {
      // Fan out incoming bridge messages to all Angular subscribers
      this.detachBridgeListener = this.api.onMessage((msg, meta) => {
        for (const listener of this.listeners) {
          listener(msg, meta);
        }
      });
    }

    this.destroyRef.onDestroy(() => {
      this.detachBridgeListener?.();
      this.listeners.clear();
    });
  }

  public sendToMain<T extends keyof IpcSendMap>(type: T, args?: IpcSendMap[T]): void {
    this.api?.sendToMain(type, args);
  }

  public sendToRenderer<T extends keyof IpcSendMap>(
    target: BroadcastTarget,
    type: T,
    args?: IpcSendMap[T]
  ): void {
    this.api?.sendToRenderer(target, type, args);
  }

  public invoke<C extends IpcInvokeCommand>(
    command: C,
    args?: IpcInvokeArgs<C>
  ): Promise<IpcInvokeResult<C>> {
    if (!this.api) {
      return Promise.reject(new Error('Electron IPC bridge is not available in this context'));
    }

    return this.api.invoke(command, args);
  }

  public onMessage(listener: IpcMessageListener): () => void {
    this.listeners.add(listener);

    // Return unsubscribe callback for component/service cleanup
    return () => {
      this.listeners.delete(listener);
    };
  }

}
