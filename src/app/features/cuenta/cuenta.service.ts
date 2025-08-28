import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {ApiClient} from '@core/api-client';
import {CuentaModel} from '@models/Cuenta.model';

@Injectable({ providedIn: 'root' })
export class CuentaService {
  constructor(private api: ApiClient) {}
  getCuenta(): Observable<CuentaModel> { return this.api.get('/cuenta'); }
}
