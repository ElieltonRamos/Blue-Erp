import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../dashboard/services/dashboard.service';
import { StoreInfo } from '../types/store';
import { formatStoreHours } from '../../../shared/utils/store-hours';

type TabId = 'about' | 'hours' | 'payment';

@Component({
  selector: 'app-store-info',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: 'store-info.html',
})
export class StoreInfoPage {
  private readonly dashboardService = inject(DashboardService);

  protected readonly tabs: { id: TabId; label: string }[] = [
    { id: 'about', label: 'Sobre' },
    { id: 'hours', label: 'Horários' },
    { id: 'payment', label: 'Pagamento' },
  ];

  protected readonly store = signal<StoreInfo | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly activeTab = signal<TabId>('about');

  protected readonly hours = computed(() => {
    const store = this.store();
    return store ? formatStoreHours(store.hours) : [];
  });

  constructor() {
    this.load();
  }

  protected load() {
    this.loading.set(true);
    this.error.set(false);

    this.dashboardService.getMenu().subscribe({
      next: (menu) => {
        this.store.set(menu.store);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  protected mapUrl(store: StoreInfo): string | null {
    if (store.latitude === null || store.longitude === null) return null;
    return `https://www.google.com/maps/search/?api=1&query=${store.latitude},${store.longitude}`;
  }

  protected formatWhatsapp(digits: string): string {
    const local = digits.length > 11 && digits.startsWith('55') ? digits.slice(2) : digits;
    if (local.length === 11) return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
    if (local.length === 10) return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
    return digits;
  }
}
