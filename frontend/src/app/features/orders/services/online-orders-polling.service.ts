import { Injectable, inject, signal } from '@angular/core';
import { Subject, Subscription, EMPTY, merge, timer } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { OrderService } from './order.service';

@Injectable({ providedIn: 'root' })
export class OnlineOrdersPollingService {
  private orderService = inject(OrderService);
  private readonly sound = new Audio('notification.mp3');
  private readonly intervalMs = 30000;
  private readonly refresh$ = new Subject<void>();
  private subscription?: Subscription;
  private knownIds: Set<number> | null = null;

  readonly pendingCount = signal(0);
  readonly newOrder$ = new Subject<void>();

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
      .subscribe((response) => {
        const hasNew = this.knownIds !== null && response.data.some((order) => !this.knownIds!.has(order.id));

        this.knownIds = new Set(response.data.map((order) => order.id));
        this.pendingCount.set(response.total);

        if (hasNew) {
          this.playSound();
          this.newOrder$.next();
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
