import { Injectable, inject, signal } from '@angular/core';
import { Subject, Subscription, EMPTY, merge, timer } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { OrderService } from './order.service';
import { NotificationService } from '../../../shared/toastr/notification.service';
import { Order, OrderPaginatedResponse } from '../types/order';

@Injectable({ providedIn: 'root' })
export class OnlineOrdersPollingService {
  private orderService = inject(OrderService);
  private notification = inject(NotificationService);
  private readonly sound = new Audio('notification.mp3');
  private readonly intervalMs = 30000;
  private readonly refresh$ = new Subject<void>();
  private subscription?: Subscription;
  private knownIds: Set<number> | null = null;

  readonly pendingCount = signal(0);

  start(): void {
    if (this.subscription) return;
    this.sound.volume = 0.5;

    this.subscription = merge(timer(0, this.intervalMs), this.refresh$)
      .pipe(
        switchMap(() =>
          this.orderService
            .getOrders({ locationId: 'ONLINE', onlineStatus: 'RECEIVED', page: 1, limit: 100 })
            .pipe(catchError(() => EMPTY)),
        ),
      )
      .subscribe((response: OrderPaginatedResponse) => {
        const newOrders = this.knownIds !== null ? response.data.filter((order: Order) => !this.knownIds!.has(order.id)) : [];

        this.knownIds = new Set(response.data.map((order: Order) => order.id));
        this.pendingCount.set(response.total);

        if (newOrders.length) {
          this.playSound();
          this.notification.custom(
            'info',
            newOrders.length === 1 ? `Novo pedido online #${newOrders[0].id}` : `${newOrders.length} novos pedidos online`,
            'Pedido online',
            {
              timeOut: 10000,
              progressBar: true,
              closeButton: true,
              toastClass: 'info-toast ngx-toastr',
            },
          );
        }
      });
  }

  refresh(): void {
    this.refresh$.next();
  }

  stop(): void {
    this.subscription?.unsubscribe();
    this.subscription = undefined;
    this.knownIds = null;
    this.pendingCount.set(0);
  }

  private playSound(): void {
    this.sound.currentTime = 0;
    this.sound.play().catch((e) => console.log('Não foi possível reproduzir o som:', e));
  }
}
