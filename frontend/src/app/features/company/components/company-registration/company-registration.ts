import { ChangeDetectorRef, Component, inject, OnInit, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CompanyService } from '../../services/company.service';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { Company } from '../../types/company';
import { alertConfirm } from '../../../../shared/alerts/custom-alerts';
import { environment } from '../../../../core/services/environment';

const FIELD_LABELS: Record<string, string> = {
  cnpj: 'CNPJ',
  corporateName: 'Razão Social',
  tradeName: 'Nome Fantasia',
  stateRegistration: 'Inscrição Estadual',
  taxRegime: 'Regime Tributário',
  phone: 'Telefone',
  email: 'E-mail',
  zipCode: 'CEP',
  street: 'Logradouro',
  number: 'Número',
  neighborhood: 'Bairro',
  city: 'Município',
  cityCode: 'Código do Município',
  state: 'UF',
};

const LOGO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const LOGO_MAX_SIZE = 2 * 1024 * 1024;

@Component({
  selector: 'app-company-registration',
  imports: [ReactiveFormsModule],
  templateUrl: './company-registration.html',
})
export class CompanyRegistration implements OnInit {
  private fb = inject(FormBuilder);
  private companyService = inject(CompanyService);
  private notification = inject(NotificationService);
  private cdr = inject(ChangeDetectorRef);
  logoUrl: string | null = null;
  isUploadingLogo = false;

  dirtyChange = output<boolean>();

  isLoading = false;

  readonly states = [
    'AC',
    'AL',
    'AP',
    'AM',
    'BA',
    'CE',
    'DF',
    'ES',
    'GO',
    'MA',
    'MT',
    'MS',
    'MG',
    'PA',
    'PB',
    'PR',
    'PE',
    'PI',
    'RJ',
    'RN',
    'RS',
    'RO',
    'RR',
    'SC',
    'SP',
    'SE',
    'TO',
  ];

  form = this.fb.nonNullable.group({
    cnpj: ['', Validators.required],
    corporateName: ['', Validators.required],
    tradeName: ['', Validators.required],
    stateRegistration: ['', Validators.required],
    taxRegime: ['1' as Company['taxRegime'], Validators.required],
    phone: ['', Validators.required],
    email: ['', Validators.email],
    zipCode: ['', Validators.required],
    street: ['', Validators.required],
    number: ['', Validators.required],
    complement: [''],
    neighborhood: ['', Validators.required],
    city: ['', Validators.required],
    cityCode: ['', Validators.required],
    state: ['', Validators.required],
  });

  ngOnInit(): void {
    this.form.valueChanges.subscribe(() => this.dirtyChange.emit(this.form.dirty));
    this.load();
    this.loadLogo();
  }

  private load(): void {
    this.isLoading = true;
    this.companyService.getCompanyInfo().subscribe({
      next: (company) => {
        this.form.patchValue({
          ...company,
          complement: company.complement ?? '',
          email: company.email ?? '',
        });
        this.form.markAsPristine();
        this.dirtyChange.emit(false);
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.notification.error('Erro ao carregar dados da empresa');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  hasError(name: string): boolean {
    const control = this.form.get(name);
    return !!control && control.invalid && control.touched;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const invalid = Object.keys(this.form.controls)
        .filter((key) => this.form.get(key)?.invalid)
        .map((key) => FIELD_LABELS[key] ?? key);
      this.notification.error(`Preencha os campos obrigatórios: ${invalid.join(', ')}`);
      return;
    }

    this.isLoading = true;
    this.companyService.updateCompany(this.form.getRawValue()).subscribe({
      next: () => {
        this.notification.success('Dados da empresa atualizados com sucesso!');
        this.form.markAsPristine();
        this.dirtyChange.emit(false);
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.notification.error('Erro ao atualizar empresa');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  /** Endereço completo da logo para a pré-visualização (o backend guarda o caminho relativo). */
  get logoSrc(): string | null {
    if (!this.logoUrl) return null;
    if (/^https?:\/\//i.test(this.logoUrl)) return this.logoUrl;
    return `${new URL(environment.apiUrl).origin}${this.logoUrl}`;
  }

  private loadLogo(): void {
    this.companyService.getOnlineMenuLogo().subscribe({
      next: (logoUrl) => {
        this.logoUrl = logoUrl;
        this.cdr.detectChanges();
      },
      error: () => {
        // sem empresa cadastrada ainda: a logo fica vazia
      },
    });
  }

  onLogoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (!LOGO_TYPES.includes(file.type)) {
      this.notification.error('Formato inválido. Use JPEG, PNG ou WebP');
      return;
    }
    if (file.size > LOGO_MAX_SIZE) {
      this.notification.error('A imagem deve ter no máximo 2 MB');
      return;
    }

    this.isUploadingLogo = true;
    this.companyService.uploadLogo(file).subscribe({
      next: (logoUrl) => {
        this.logoUrl = logoUrl;
        this.isUploadingLogo = false;
        this.notification.success('Logo atualizada com sucesso');
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.notification.error(error?.error?.message ?? 'Erro ao enviar a logo');
        this.isUploadingLogo = false;
        this.cdr.detectChanges();
      },
    });
  }

  async removeLogo(): Promise<void> {
    const confirmed = await alertConfirm('Deseja realmente remover a logo?');
    if (!confirmed) return;

    this.isUploadingLogo = true;
    this.companyService.removeLogo().subscribe({
      next: (logoUrl) => {
        this.logoUrl = logoUrl;
        this.isUploadingLogo = false;
        this.notification.success('Logo removida com sucesso');
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.notification.error(error?.error?.message ?? 'Erro ao remover a logo');
        this.isUploadingLogo = false;
        this.cdr.detectChanges();
      },
    });
  }
}
