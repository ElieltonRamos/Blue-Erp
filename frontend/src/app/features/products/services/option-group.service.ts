import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../core/services/environment';
import { PaginatedResponse } from '../../../core/guards/types/paginator';
import {
  CreateOptionGroupDTO,
  FilterOptionGroupParams,
  OptionGroup,
  ProductOptionGroup,
  UpdateOptionGroupDTO,
  UpdateProductOptionGroupsDTO,
} from '../types/option-group';

@Injectable({
  providedIn: 'root',
})
export class OptionGroupService {
  private apiUrl = environment.apiUrl;
  private client = inject(HttpClient);

  getAll(
    page: number = 1,
    limit: number = 10,
    filters?: FilterOptionGroupParams,
    sortKey: string = 'name',
    sortOrder: string = 'asc',
  ): Observable<PaginatedResponse<OptionGroup>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString())
      .set('sortKey', sortKey)
      .set('sortOrder', sortOrder);

    if (filters?.search) params = params.set('search', filters.search);
    if (filters?.type) params = params.set('type', filters.type);

    return this.client.get<PaginatedResponse<OptionGroup>>(`${this.apiUrl}/option-groups`, { params });
  }

  getById(id: number): Observable<OptionGroup> {
    return this.client.get<OptionGroup>(`${this.apiUrl}/option-groups/${id}`);
  }

  create(group: CreateOptionGroupDTO): Observable<OptionGroup> {
    return this.client.post<OptionGroup>(`${this.apiUrl}/option-groups`, group);
  }

  update(id: number, group: UpdateOptionGroupDTO): Observable<OptionGroup> {
    return this.client.put<OptionGroup>(`${this.apiUrl}/option-groups/${id}`, group);
  }

  delete(id: number): Observable<void> {
    return this.client.delete<void>(`${this.apiUrl}/option-groups/${id}`);
  }

  // Vínculo produto <-> grupos

  getByProduct(productId: number): Observable<ProductOptionGroup[]> {
    return this.client.get<ProductOptionGroup[]>(`${this.apiUrl}/products/${productId}/option-groups`);
  }

  updateByProduct(productId: number, dto: UpdateProductOptionGroupsDTO): Observable<ProductOptionGroup[]> {
    return this.client.put<ProductOptionGroup[]>(`${this.apiUrl}/products/${productId}/option-groups`, dto);
  }
}
