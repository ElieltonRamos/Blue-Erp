export type OptionGroupType = 'SINGLE' | 'MULTIPLE';

export interface Option {
  id: number;
  name: string;
  price: number;
  available: boolean;
  sortOrder: number;
  materialId: number | null;
}

export interface OptionGroup {
  id: number;
  name: string;
  type: OptionGroupType;
  min: number;
  max: number | null;
  maxPerOption: number | null;
  options: Option[];
  productsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductOptionGroup {
  groupId: number;
  sortOrder: number;
  minOverride: number | null;
  maxOverride: number | null;
  maxPerOptionOverride: number | null;
  min: number;
  max: number | null;
  maxPerOption: number | null;
  group: OptionGroup;
}

export interface OptionDTO {
  id?: number;
  name: string;
  price?: number;
  available?: boolean;
  sortOrder?: number;
  materialId?: number | null;
}

export interface CreateOptionGroupDTO {
  name: string;
  type: OptionGroupType;
  min?: number;
  max?: number | null;
  maxPerOption?: number | null;
  options?: OptionDTO[];
}

export type UpdateOptionGroupDTO = Partial<CreateOptionGroupDTO>;

export interface ProductOptionGroupItemDTO {
  groupId: number;
  sortOrder?: number;
  minOverride?: number | null;
  maxOverride?: number | null;
  maxPerOptionOverride?: number | null;
}

export interface UpdateProductOptionGroupsDTO {
  groups: ProductOptionGroupItemDTO[];
}

export interface FilterOptionGroupParams {
  search?: string;
  type?: OptionGroupType;
}
