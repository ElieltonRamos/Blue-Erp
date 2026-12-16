import { Component, inject, ElementRef, ViewChild, afterNextRender, computed, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { alertLoading, closeLoading } from '../../../shared/alerts/custom-alerts';
import { Router } from '@angular/router';
import { ServiceLogin } from '../services/login.service';
import { NotificationService } from '../../../shared/toastr/notification.service';
import { LicenseService } from '../../../core/services/license.service';
import { version } from '../../../../../package.json';
import { ThemeService } from '../../../core/services/theme.service';
import { CompanyService } from '../../company/services/company.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { environment } from '../../../core/services/environment';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
})
export class Login {
  version = version;
  private route = inject(Router);
  themeService = inject(ThemeService);
  private loginService = inject(ServiceLogin);
  private notification = inject(NotificationService);
  private licenseService = inject(LicenseService);
  private companyService = inject(CompanyService);

  @ViewChild('usernameInput') usernameInput!: ElementRef<HTMLInputElement>;
  @ViewChild('passwordInput') passwordInput!: ElementRef<HTMLInputElement>;

  form = new FormGroup({
    username: new FormControl('', [Validators.required]),
    password: new FormControl('', [Validators.required]),
  });

  constructor() {
    afterNextRender(() => {
      this.usernameInput.nativeElement.focus();
    });
  }

  ngOnInit() {
    localStorage.removeItem('token');
  }

  private companyInfo = toSignal(this.companyService.getBusinessType().pipe(catchError(() => of(null))), {
    initialValue: undefined,
  });

  loaded = computed(() => this.companyInfo() !== undefined);
  private isPdv = computed(() => this.companyInfo()?.businessType === 'PDV');
  logo = computed(() => (this.isPdv() ? 'blue-pdv.png' : 'blue-erp.png'));
  productName = computed(() => (this.isPdv() ? 'Blue PDV' : 'Blue ERP'));

  private lastError = signal<string | null>(null);
  focusPassword() {
    this.passwordInput.nativeElement.focus();
  }

  async openSupport() {
    const company = this.companyInfo();
    const username = this.form.value.username?.trim();

    const lines = [
      `Olá, preciso de ajuda para acessar o ${this.productName()}.`,
      '',
      company?.tradeName ? `Empresa: ${company.tradeName}` : null,
      company?.cnpj ? `CNPJ: ${company.cnpj}` : null,
      username ? `Usuário: ${username}` : null,
      `Versão: ${this.version}`,
      `Data/hora: ${new Date().toLocaleString('pt-BR')}`,
      (window as any).__TAURI_OFFLINE__ ? 'Conexão com o servidor: offline' : null,
      this.lastError() ? `Último erro: ${this.lastError()}` : null,
    ].filter((l) => l !== null);

    const url = `https://wa.me/${environment.supportWhatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;

    if ('__TAURI_INTERNALS__' in window) {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(url);
    } else {
      window.open(url, '_blank', 'noopener');
    }
  }

  onSubmit() {
    const { username, password } = this.form.value;

    if (typeof username !== 'string' || typeof password !== 'string' || this.form.invalid) {
      return;
    }

    alertLoading();

    this.loginService.login(username, password).subscribe({
      next: (response) => {
        localStorage.setItem('token', response.token);
        closeLoading();

        if (response.licenseWarning) {
          this.notification.warning(response.licenseWarning, 'Atenção');
        }

        this.licenseService.getTokenInfo().subscribe({
          next: (info) => {
            localStorage.setItem('licensePlan', info.plan);
          },
        });

        this.notification.success(`Bem Vindo! 👋`);
        this.form.reset();
        this.route.navigate(['/dashboard']);
      },
      error: (err) => {
        closeLoading();
        localStorage.removeItem('token');

        const message = err.status === 0 ? 'Servidor indisponível' : err.error?.message || 'Credenciais inválidas';
        this.lastError.set(message);
        this.notification.error(message);

        this.form.reset();
      },
    });
  }
}
