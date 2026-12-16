import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../core/services/environment';
import { Order, OrderRequest } from '../types/order';

/** Único dado guardado no navegador: o token do último pedido (o carrinho não é persistido). */
const LAST_ORDER_KEY = 'cardapio-web:last-order';
const LAST_ORDER_MAX_AGE_MS = 24 * 60 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  /** Token do último pedido feito neste navegador (para o atalho "Acompanhar pedido"). */
  readonly lastOrderId = signal<string | null>(this.readLastOrderId());

  create(request: OrderRequest): Observable<Order> {
    return this.http
      .post<Order>(`${environment.apiUrl}/public/orders`, request)
      .pipe(tap((order) => this.rememberOrder(order.id)));
  }

  get(token: string): Observable<Order> {
    return this.http.get<Order>(`${environment.apiUrl}/public/orders/${encodeURIComponent(token)}`);
  }

  /** Esquece o pedido guardado (pedido finalizado ou inexistente). */
  forgetOrder() {
    this.lastOrderId.set(null);
    try {
      localStorage.removeItem(LAST_ORDER_KEY);
    } catch {
      // armazenamento indisponível: o atalho some só nesta sessão
    }
  }

  private rememberOrder(id: string) {
    this.lastOrderId.set(id);
    try {
      localStorage.setItem(LAST_ORDER_KEY, JSON.stringify({ id, savedAt: Date.now() }));
    } catch {
      // armazenamento indisponível: o atalho vale só nesta sessão
    }
  }

  private readLastOrderId(): string | null {
    try {
      const saved = JSON.parse(localStorage.getItem(LAST_ORDER_KEY) ?? 'null');
      const fresh = saved && Date.now() - Number(saved.savedAt) < LAST_ORDER_MAX_AGE_MS;
      return fresh && typeof saved.id === 'string' ? saved.id : null;
    } catch {
      return null;
    }
  }
}
