import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageBarComponent } from '@shared/message-bar.component';
import {FondoModel} from '@models/Fondo.model';
import {Channel} from '@models/Channel';
import {FundsService} from './fondo.service';

@Component({
  standalone: true,
  selector: 'app-funds',
  imports: [CommonModule, FormsModule, MessageBarComponent],
  templateUrl: './fondo.component.html',
  styleUrls: ['./fondo.component.scss']
})
export class FondoComponent implements OnInit {
  fondos: FondoModel[] = [];
  form: Record<string, { channel: Channel; destination: string }> = {};
  message = '';
  loading = false;

  constructor(private funds: FundsService) {}

  ngOnInit(): void { this.refresh(); }

  refresh(): void {
    this.loading = true;
    this.message = '';
    this.funds.getFondos().subscribe({
      next: (fs) => {
        this.fondos = fs;
        fs.forEach(f => this.form[f.id] ??= { channel: 'EMAIL', destination: '' });
        this.loading = false;
      },
      error: (e) => { this.message = this.readError(e); this.loading = false; }
    });
  }

  subscribe(f: FondoModel) {
    const { channel, destination } = this.form[f.id];
    this.message = '';
    this.funds.subscribe(f.id, channel, destination).subscribe({
      next: (tx) => { this.message = `✅ Suscripción exitosa. Tx: ${tx}`; this.refresh(); },
      error: (e) => this.message = this.readError(e)
    });
  }

  cancel(f: FondoModel) {
    const { channel, destination } = this.form[f.id];
    this.message = '';
    this.funds.cancel(f.id, channel, destination).subscribe({
      next: (tx) => { this.message = `✅ Cancelación exitosa. Tx: ${tx}`; this.refresh(); },
      error: (e) => this.message = this.readError(e)
    });
  }

  private readError(e: any): string {
    if (e?.error) {
      if (typeof e.error === 'string') return e.error;
      if (typeof e.error?.message === 'string') return e.error.message;
    }
    return '❌ Ocurrió un error';
  }
}
