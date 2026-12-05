import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { tap } from 'rxjs';
import { environment } from '../../../core/services/environment';
import { Menu } from '../types/dashboard';
import { BrandingService } from '../../../core/services/branding.service';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly branding = inject(BrandingService);

  getMenu() {
    return this.http
      .get<Menu>(`${environment.apiUrl}/public/menu`)
      .pipe(tap((menu) => this.branding.apply(menu.store)));
  }
}
