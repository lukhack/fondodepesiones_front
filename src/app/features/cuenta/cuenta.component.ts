import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {CuentaService} from './cuenta.service';
import {MessageBarComponent} from '@shared/message-bar.component';
import {CuentaModel} from '@models/Cuenta.model';

@Component({
  standalone: true,
  selector: 'app-account',
  imports: [CommonModule, MessageBarComponent],
  templateUrl: './cuenta.component.html',
  styleUrls: ['./cuenta.component.scss']
})
export class CuentaComponent implements OnInit {
  cuenta?: CuentaModel;
  message = '';
  loading = false;

  constructor(private account: CuentaService) {}

  ngOnInit(): void {
    this.loading = true;
    this.account.getCuenta().subscribe({
      next: (c) => { this.cuenta = c; this.loading = false; },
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
