import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import {FondoModel} from '../../models/Fondo.model';

export type Channel = 'EMAIL' | 'SMS';

@Injectable({ providedIn: 'root' })
export class FundsService {
  constructor(private api: ApiClient) {}

  /** Lista de fondos disponibles */
  getFondos(): Observable<FondoModel[]> {
    return this.api.get<FondoModel[]>('/fondos');
  }

  /**
   * Suscribirse a un fondo (apertura).
   * Devuelve un txId (string) si el backend responde text/plain.
   */
  subscribe(fondoId: string, channel: Channel, destination: string): Observable<string> {
    return this.api.postText(`/suscripciones/${encodeURIComponent(fondoId)}`, { channel, destination });
  }

  /**
   * Cancelar suscripción (cancelación).
   * Devuelve un txId (string) si el backend responde text/plain.
   */
  cancel(fondoId: string, channel: Channel, destination: string): Observable<string> {
    return this.api.deleteText(`/suscripciones/${encodeURIComponent(fondoId)}`, { channel, destination });
  }
}
