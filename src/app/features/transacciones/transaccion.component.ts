import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MessageBarComponent } from '../../shared/message-bar.component';
import {TransaccionModel} from '../../models/Transaccion.model';
import {TransactionsService} from './transaccion.service';

@Component({
  standalone: true,
  selector: 'app-transactions',
  imports: [CommonModule, MessageBarComponent],
  templateUrl: './transaccion.component.html',
  styleUrls: ['./transaccion.component.scss']
})
export class TransaccionComponent implements OnInit {
  transacciones: TransaccionModel[] = [];
  loading = false;
  message = '';

  constructor(private tx: TransactionsService) {}

  ngOnInit(): void { this.refresh(); }

  refresh(): void {
    this.loading = true;
    this.message = '';
    this.tx.getTransacciones(20).subscribe({
      next: (data) => { this.transacciones = data; this.loading = false; },
      error: (e) => { this.message = this.readError(e); this.loading = false; }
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
