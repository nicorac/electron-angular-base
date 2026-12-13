import { Component, inject, OnInit } from '@angular/core';
import { ElectronService } from '../../services/electron/electron.service';

@Component({
  imports: [],
  selector: 'app-control-page',
  styleUrl: './control-page.scss',
  templateUrl: './control-page.html',
})
export class ControlPageComponent implements OnInit {

  private ipc = inject(ElectronService);

  ngOnInit(): void {
    //Called after the constructor, initializing input properties, and the first call to ngOnChanges.
    //Add 'implements OnInit' to the class.
    console.log('init');
  }

  ping() {
    console.log('ping');
    this.ipc.ping();
  }

}
