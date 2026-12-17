import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ElectronService } from '../../services/electron/electron.service';

@Component({
  selector: 'app-control-page',
  styleUrl: './control-page.scss',
  templateUrl: './control-page.html',
  imports: [],
})
export class ControlPageComponent {

  private readonly destroyRef = inject(DestroyRef);
  private readonly ipc = inject(ElectronService);
  public readonly lastPingSender = signal<string | null>(null);
  public readonly pingCount = signal<number>(0);

  constructor() {

    // Subscribe to incoming IPC messages routed from main or peer renderer
    const unsubscribe = this.ipc.onMessage((msg, meta) => {
      if (msg.type === 'app:ping') {
        this.lastPingSender.set(meta.from);
        this.pingCount.update((count) => count + 1);
      }
    });

    // Clean up IPC listener when the component is destroyed
    this.destroyRef.onDestroy(() => {
      unsubscribe();
    });

  }

  sendToPublicPage() {
    this.ipc.sendToRenderer('public', 'app:ping');
  }

}
