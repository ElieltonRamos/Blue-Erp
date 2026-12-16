import { inject, Injectable } from '@angular/core';
import { environment } from '../../../core/services/environment';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Company } from '../types/company';
import { OnlineMenuSettings, OnlineMenuSettingsUpdate, OpeningHour } from '../types/online-menu';

export type CompanyUpdate = Partial<Company> & {
  nfceCsc?: string;
  nfceCscId?: string;
};

export type BusinessTypeInfo = {
  businessType: Company['businessType'] | null;
  tradeName: string | null;
  cnpj: string | null;
};

@Injectable({
  providedIn: 'root',
})
export class CompanyService {
  private apiUrl = environment.apiUrl;
  private client = inject(HttpClient);
  // POST /company - Cria uma nova empresa
  createCompany(company: Company) {
    return this.client.post<Company>(`${this.apiUrl}/company`, company);
  }

  // GET /company/:id - Busca uma empresa pelo ID
  getCompanyInfo() {
    return this.client.get<Company>(`${this.apiUrl}/company`);
  }

  // DELETE /company/:id - Deleta uma empresa pelo ID
  deleteCompany() {
    return this.client.delete<{ message: string }>(`${this.apiUrl}/company`);
  }

  // POST /company/nfceIncrement/:id - Incrementa e retorna o próximo número de NFC-e
  incrementNfceNumber() {
    return this.client.post<{ data: number }>(`${this.apiUrl}/company/nfceIncrement`, {});
  }

  // GET /company/certificado/:id - Consulta existência e info do certificado digital
  getCertificadoConfig() {
    return this.client.get<{
      existe: boolean;
      certificadoInfo?: {
        temSenha: boolean;
      };
    }>(`${this.apiUrl}/company/certificado`);
  }

  uploadCompanyCertificate(file: File, certificadoSenha: string) {
    const formData = new FormData();
    formData.append('certificado', file); // mesmo nome do campo no multer
    formData.append('certificadoSenha', certificadoSenha);

    return this.client.patch<Company>(`${this.apiUrl}/company/certificate`, formData);
  }

  getBusinessType() {
    return this.client.get<BusinessTypeInfo>(`${this.apiUrl}/company/business-type`);
  }

  importIbptFromCsv(file: File) {
    const formData = new FormData();
    formData.append('file', file);

    return this.client.post<{ message: string }>(`${this.apiUrl}/ibpt/import-csv`, formData);
  }

  updateCompany(company: CompanyUpdate) {
    return this.client.patch<Company>(`${this.apiUrl}/company`, company);
  }

  getOnlineMenuSettings() {
    return this.client.get<OnlineMenuSettings>(`${this.apiUrl}/company/online-menu`);
  }

  updateOnlineMenuSettings(settings: OnlineMenuSettingsUpdate) {
    return this.client.patch<OnlineMenuSettings>(`${this.apiUrl}/company/online-menu`, settings);
  }

  replaceOpeningHours(hours: OpeningHour[]) {
    return this.client.put<OnlineMenuSettings>(`${this.apiUrl}/company/online-menu/opening-hours`, {
      hours,
    });
  }

  // GET /company/online-menu - Caminho da logo gravado no banco (relativo, ou URL absoluta externa)
  getOnlineMenuLogo(): Observable<string | null> {
    return this.client
      .get<{ logoUrl: string | null }>(`${this.apiUrl}/company/online-menu`)
      .pipe(map((settings) => settings.logoUrl ?? null));
  }

  // POST /company/online-menu/logo - Envia a logo (JPEG, PNG ou WebP, até 2 MB)
  uploadLogo(file: File): Observable<string | null> {
    const body = new FormData();
    body.append('logo', file);

    return this.client
      .post<{ logoUrl: string | null }>(`${this.apiUrl}/company/online-menu/logo`, body)
      .pipe(map((settings) => settings.logoUrl ?? null));
  }

  // DELETE /company/online-menu/logo - Remove a logo
  removeLogo(): Observable<string | null> {
    return this.client
      .delete<{ logoUrl: string | null }>(`${this.apiUrl}/company/online-menu/logo`)
      .pipe(map((settings) => settings.logoUrl ?? null));
  }
}
