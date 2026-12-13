import { Routes } from '@angular/router';
import { AppWindowType } from '@local/shared';
import { ControlPageComponent } from './pages/control-page/control-page';
import { PublicPageComponent } from './pages/public-page/public-page';

export const routes: Routes = [
  {
    path: 'main' as AppWindowType,
    title: 'Karaoke Show - Main window',
    component: ControlPageComponent,
    pathMatch: 'full'
  },
  {
    path: 'karaoke' as AppWindowType,
    title: 'Karaoke Show - Stage window',
    component: PublicPageComponent,
    pathMatch: 'full'
  },

];
