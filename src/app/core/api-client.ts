import { Injectable, Inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './api-url.token';

@Injectable({ providedIn: 'root' })
export class ApiClient {
  constructor(
    private http: HttpClient,
    @Inject(API_URL) private baseUrl: string
  ) {}

  private url(path: string): string {
    const base = this.baseUrl.replace(/\/$/, '');
    const p = path.startsWith('/') ? path : `/${path}`;
    return base + p;
  }

  get<T>(path: string, params?: Record<string, any>): Observable<T> {
    const httpParams = new HttpParams({ fromObject: params ?? {} });
    return this.http.get<T>(this.url(path), { params: httpParams });
  }

  post<T>(path: string, body?: any): Observable<T> {
    return this.http.post<T>(this.url(path), body);
  }

  delete<T>(path: string, body?: any): Observable<T> {
    return this.http.request<T>('DELETE', this.url(path), { body });
  }

  // helpers por si tu backend devuelve text/plain (txId)
  postText(path: string, body?: any): Observable<string> {
    return this.http.post(this.url(path), body, { responseType: 'text' }) as unknown as Observable<string>;
  }

  /** DELETE con body y respuesta text/plain */
  deleteText(path: string, body?: unknown): Observable<string> {
    return this.http.request('DELETE', this.url(path), {
      body,
      responseType: 'text' as const,   // fuerza el overload que devuelve string
    });
  }
}
