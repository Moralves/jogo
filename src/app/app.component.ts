import { Component } from '@angular/core';
import { MuseumShellComponent } from './features/museum/museum-shell.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [MuseumShellComponent],
  template: `<app-museum-shell />`,
})
export class AppComponent {}
