import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { PaginatorComponent } from '../../../../shared/paginator/paginator.component';
import { alertConfirm } from '../../../../shared/alerts/custom-alerts';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { OptionGroupService } from '../../services/option-group.service';
import { PrimaryMaterialService } from '../../services/primary-material.service';
import { PrimaryMaterial } from '../../types/primary-material';
import { CreateOptionGroupDTO, FilterOptionGroupParams, Option, OptionGroup, OptionGroupType } from '../../types/option-group';

type OptionForm = FormGroup<{
  id: FormControl<number | null>;
  name: FormControl<string>;
  price: FormControl<number | null>;
  available: FormControl<boolean>;
  materialId: FormControl<number | null>;
}>;

const NAME_VALIDATORS = [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)];

@Component({
  selector: 'app-option-groups',
  imports: [ReactiveFormsModule, FormsModule, PaginatorComponent],
  templateUrl: './option-groups.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OptionGroups implements OnInit {
  private notification = inject(NotificationService);
  private optionGroupService = inject(OptionGroupService);
  private materialService = inject(PrimaryMaterialService);

  readonly typeLabels: Record<OptionGroupType, string> = { SINGLE: 'Escolha única', MULTIPLE: 'Múltipla escolha' };

  // Listagem
  readonly groups = signal<OptionGroup[]>([]);
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly totalPages = signal(0);
  readonly totalItems = signal(0);
  readonly searchTerm = signal('');
  readonly filterType = signal<OptionGroupType | ''>('');

  // Formulário (criação e edição)
  readonly editingId = signal<number | null>(null);
  readonly isSaving = signal(false);
  readonly materials = signal<PrimaryMaterial[]>([]);

  readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: NAME_VALIDATORS }),
    type: new FormControl<OptionGroupType>('SINGLE', { nonNullable: true }),
    min: new FormControl<number | null>(0, [Validators.required, Validators.min(0), Validators.max(999)]),
    max: new FormControl<number | null>(null, [Validators.min(1), Validators.max(999)]),
    maxPerOption: new FormControl<number | null>(null, [Validators.min(1), Validators.max(999)]),
    options: new FormArray<OptionForm>([], [Validators.maxLength(100)]),
  });

  get options() {
    return this.form.controls.options;
  }

  ngOnInit() {
    this.loadGroups();

    this.materialService.getAll(1, 100, { active: true }).subscribe({
      next: (res) => this.materials.set(res.data),
      error: (e) => this.notification.error(`Erro ao carregar matérias-primas: ${e.error?.message || e.message}`),
    });
  }

  // ---------------------------------------------------------------------------
  // Listagem
  // ---------------------------------------------------------------------------

  loadGroups() {
    const filters: FilterOptionGroupParams = {};
    if (this.searchTerm()) filters.search = this.searchTerm();
    if (this.filterType()) filters.type = this.filterType() as OptionGroupType;

    this.optionGroupService.getAll(this.page(), this.limit(), filters).subscribe({
      next: (res) => {
        this.groups.set(res.data);
        this.totalItems.set(res.total);
        this.page.set(res.page);
        this.limit.set(res.limit);
        this.totalPages.set(res.totalPages);
      },
      error: (e) => this.notification.error(`Erro ao buscar grupos: ${e.error?.message || e.message}`),
    });
  }

  onFilterChange() {
    this.page.set(1);
    this.loadGroups();
  }

  onPageChange(page: number) {
    this.page.set(page);
    this.loadGroups();
  }

  remove(group: OptionGroup) {
    const message =
      group.productsCount > 0
        ? `O grupo "${group.name}" é usado em ${group.productsCount} produto(s) e será removido deles. Deseja excluir?`
        : `Deseja excluir o grupo "${group.name}"?`;

    alertConfirm(message).then((confirmed) => {
      if (!confirmed) return;

      this.optionGroupService.delete(group.id).subscribe({
        next: () => {
          if (this.editingId() === group.id) this.resetForm();
          this.notification.success('Grupo excluído com sucesso!');
          this.loadGroups();
        },
        error: (e) => this.notification.error(`Erro ao excluir grupo: ${e.error?.message || e.message}`),
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Formulário
  // ---------------------------------------------------------------------------

  edit(group: OptionGroup) {
    this.resetForm();
    this.editingId.set(group.id);
    this.form.patchValue({
      name: group.name,
      type: group.type,
      min: group.min,
      max: group.max,
      maxPerOption: group.maxPerOption,
    });
    group.options.forEach((option) => this.options.push(this.createOptionForm(option)));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit() {
    this.resetForm();
  }

  addOption() {
    this.options.push(this.createOptionForm());
  }

  removeOption(index: number) {
    this.options.removeAt(index);
  }

  moveOption(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= this.options.length) return;

    const control = this.options.at(index);
    this.options.removeAt(index);
    this.options.insert(target, control);
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notification.error('Preencha corretamente os campos do grupo');
      return;
    }

    const raw = this.form.getRawValue();
    const dto: CreateOptionGroupDTO = {
      name: raw.name.trim(),
      type: raw.type,
      min: raw.min ?? 0,
      max: raw.max,
      maxPerOption: raw.maxPerOption,
      options: raw.options.map((option, i) => ({
        ...(option.id !== null ? { id: option.id } : {}),
        name: option.name.trim(),
        price: option.price ?? 0,
        available: option.available,
        sortOrder: i,
        materialId: option.materialId,
      })),
    };

    const id = this.editingId();
    const request$ = id === null ? this.optionGroupService.create(dto) : this.optionGroupService.update(id, dto);

    this.isSaving.set(true);
    request$.subscribe({
      next: (saved) => {
        this.isSaving.set(false);
        this.notification.success(`Grupo ${saved.name} ${id === null ? 'criado' : 'atualizado'} com sucesso!`);
        this.resetForm();
        this.loadGroups();
      },
      error: (e) => {
        this.isSaving.set(false);
        this.notification.error(`Erro ao salvar grupo: ${e.error?.message || e.message}`);
      },
    });
  }

  private createOptionForm(option?: Option): OptionForm {
    return new FormGroup({
      id: new FormControl<number | null>(option?.id ?? null),
      name: new FormControl(option?.name ?? '', { nonNullable: true, validators: NAME_VALIDATORS }),
      price: new FormControl<number | null>(option?.price ?? 0, [Validators.required, Validators.min(0)]),
      available: new FormControl(option?.available ?? true, { nonNullable: true }),
      materialId: new FormControl<number | null>(option?.materialId ?? null),
    });
  }

  private resetForm() {
    this.editingId.set(null);
    this.options.clear();
    this.form.reset({ name: '', type: 'SINGLE', min: 0, max: null, maxPerOption: null });
  }
}
