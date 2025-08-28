import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '@core/api-client';
import {TransaccionModel} from '@models/Transaccion.model';

@Injectable({ providedIn: 'root' })
export class TransactionsService {
  constructor(private api: ApiClient) {}
  getTransacciones(limit = 20): Observable<TransaccionModel[]> {
    return this.api.get<TransaccionModel[]>('/transacciones', { limit });
  }
}
