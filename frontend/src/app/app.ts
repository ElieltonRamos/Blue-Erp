import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/services/theme.service';
import { OnlineOrdersPollingService } from './features/orders/services/online-orders-polling.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('frontend');
  private readonly polling = inject(OnlineOrdersPollingService);

  constructor(private theme: ThemeService) {
    this.polling.start();
  }
}
