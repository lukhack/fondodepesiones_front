import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-message-bar',
  standalone: true,
  imports: [CommonModule],
  template: `<p *ngIf="text" [class]="type">{{ text }}</p>`,
  styles: [`
    p{margin:8px 0;padding:8px 10px;border-radius:8px}
    .info{background:#eef6ff;color:#084298}
    .error{background:#fde2e2;color:#7a0612}
    .success{background:#e7f8ec;color:#0c5f2b}
  `]
})
export class MessageBarComponent {
  @Input() text = '';
  @Input() type: 'info'|'error'|'success' = 'info';
}
