import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ElectronService } from './services/electron/electron.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  private readonly electron = inject(ElectronService);

  get version(): string | undefined {
    return this.electron.versions()?.app;
  }

  // Only show the year when the edit happened in a different year than today.
  dateFormat(date: Date): string {
    const sameYear = date.getFullYear() === new Date().getFullYear();
    return sameYear ? "MMM d 'at' h:mm a" : "MMM d, y 'at' h:mm a";
  }
}
