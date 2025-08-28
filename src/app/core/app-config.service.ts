import { Injectable } from '@angular/core';

export interface AppRuntimeConfig { apiUrl: string; }

@Injectable({ providedIn: 'root' })
export class AppConfigService {
  private _config?: AppRuntimeConfig;

  async load(): Promise<void> {
    const res = await fetch('assets/config.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('No se pudo cargar assets/config.json');
    this._config = await res.json();
  }

  get apiUrl(): string { return this._config?.apiUrl ?? ''; }
}

export function appConfigInitializer(cfg: AppConfigService) { return () => cfg.load(); }
