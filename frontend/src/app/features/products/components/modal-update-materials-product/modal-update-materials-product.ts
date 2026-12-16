import { Component, ChangeDetectionStrategy, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Observable, Subject, catchError, debounceTime, map, of, switchMap } from 'rxjs';
import { ProductService } from '../../services/product.service';
import { PrimaryMaterialService } from '../../services/primary-material.service';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { CompositionItem, PreparationStep, Product } from '../../types/product';

type ItemType = 'material' | 'sub_product';

interface ItemOption {
  id: number;
  name: string;
  code: string;
  unitCost: number;
  unit: string;
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

@Component({
  selector: 'app-modal-update-materials-product',
  imports: [FormsModule],
  templateUrl: './modal-update-materials-product.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModalUpdateMaterialsProduct implements OnInit {
  private notification = inject(NotificationService);
  private productService = inject(ProductService);
  private materialService = inject(PrimaryMaterialService);
  private search$ = new Subject<string>();

  readonly product = input.required<Product>();
  readonly closeModal = output<void>();

  readonly itemTypes = [
    { value: 'material', label: 'Matéria-Prima', activeClass: 'bg-accent' },
    { value: 'sub_product', label: 'Produto Semipronto', activeClass: 'bg-delivery' },
  ] as const;

  // Composição
  readonly composition = signal<CompositionItem[]>([]);
  readonly itemType = signal<ItemType>('material');
  readonly searchTerm = signal('');
  readonly results = signal<ItemOption[]>([]);
  readonly selected = signal<ItemOption | null>(null);
  readonly isSearching = signal(false);
  readonly quantity = signal(0);

  readonly totalCost = computed(() => this.composition().reduce((t, i) => t + (i.unitCost ?? 0) * i.quantity, 0));
  readonly canAdd = computed(() => !!this.selected() && this.quantity() > 0);

  // Preparo
  readonly steps = signal<PreparationStep[]>([]);
  readonly stepText = signal('');

  readonly formatCurrency = (value: number) => brl.format(value);

  constructor() {
    this.search$
      .pipe(
        debounceTime(300),
        switchMap((term) =>
          term.length < 2
            ? of([])
            : this.fetchOptions(term).pipe(
                catchError(() => {
                  this.notification.error('Erro ao buscar itens');
                  return of([]);
                }),
              ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((options) => {
        this.results.set(options);
        this.isSearching.set(false);
      });
  }

  ngOnInit() {
    const id = this.product().id;

    this.productService.getComposition(id).subscribe({
      next: (items) =>
        this.composition.set(
          items.map((item: any) => ({
            materialId: item.materialId ?? undefined,
            subProductId: item.subProductId ?? undefined,
            quantity: item.quantity,
            materialName: item.material?.name || item.subProduct?.name || 'Desconhecido',
            unitCost: item.material?.unitCost ?? item.subProduct?.costPrice ?? 0,
          })),
        ),
      error: (e) => console.error('Erro ao carregar composição:', e),
    });

    this.productService.getPreparation(id).subscribe({
      next: (steps) => this.steps.set(steps.map((s: any) => ({ order: s.order, description: s.description }))),
      error: (e) => console.error('Erro ao carregar preparo:', e),
    });
  }

  // ---------------------------------------------------------------------------
  // Composição
  // ---------------------------------------------------------------------------

  setItemType(type: ItemType) {
    this.itemType.set(type);
    this.resetSelection();
  }

  onSearch(term: string) {
    this.searchTerm.set(term);
    this.isSearching.set(term.length >= 2);
    this.search$.next(term);
  }

  select(option: ItemOption) {
    this.selected.set(option);
    this.searchTerm.set(option.name);
    this.results.set([]);
  }

  addItem() {
    const item = this.selected();
    const quantity = Number(this.quantity());
    if (!item || quantity <= 0) return;

    const isMaterial = this.itemType() === 'material';
    this.composition.update((list) => [
      ...list,
      {
        materialId: isMaterial ? item.id : undefined,
        subProductId: isMaterial ? undefined : item.id,
        quantity,
        materialName: item.name,
        unitCost: item.unitCost,
      },
    ]);
    this.resetSelection();
  }

  removeItem(index: number) {
    this.composition.update((list) => list.filter((_, i) => i !== index));
  }

  saveComposition() {
    const composition = this.composition()
      .filter((item) => Number(item.quantity) > 0)
      .map((item) => ({
        materialId: item.materialId,
        subProductId: item.subProductId,
        quantity: Number(item.quantity),
        materialName: item.materialName,
        unitCost: Number(item.unitCost),
      }));

    if (composition.length === 0) {
      this.notification.warning('Adicione pelo menos um item com quantidade válida');
      return;
    }

    this.save(
      this.productService.updateComposition(this.product().id, { composition }),
      'Composição atualizada com sucesso!',
      'Erro ao atualizar composição',
    );
  }

  private resetSelection() {
    this.searchTerm.set('');
    this.results.set([]);
    this.selected.set(null);
    this.quantity.set(0);
  }

  private fetchOptions(term: string): Observable<ItemOption[]> {
    if (this.itemType() === 'material') {
      return this.materialService
        .getAll(1, 20, { search: term, active: true })
        .pipe(
          map((res) =>
            res.data.map((m) => ({ id: Number(m.id), name: m.name, code: m.code, unitCost: m.unitCost, unit: m.unit })),
          ),
        );
    }

    return this.productService
      .getAll(1, 20, { search: term, active: true, productType: 'SEMI_MANUFACTURED' })
      .pipe(map((res) => res.data.map((p) => ({ id: p.id, name: p.name, code: p.code, unitCost: p.costPrice, unit: p.unit }))));
  }

  // ---------------------------------------------------------------------------
  // Preparo
  // ---------------------------------------------------------------------------

  addStep() {
    const description = this.stepText().trim();
    if (!description) return;

    this.steps.update((list) => [...list, { order: list.length + 1, description }]);
    this.stepText.set('');
  }

  removeStep(index: number) {
    this.setSteps(this.steps().filter((_, i) => i !== index));
  }

  moveStep(index: number, direction: -1 | 1) {
    const target = index + direction;
    const list = [...this.steps()];
    if (target < 0 || target >= list.length) return;

    [list[index], list[target]] = [list[target], list[index]];
    this.setSteps(list);
  }

  savePreparation() {
    this.save(
      this.productService.updatePreparation(this.product().id, { steps: this.steps() }),
      'Modo de preparo atualizado com sucesso!',
      'Erro ao atualizar preparo',
    );
  }

  private setSteps(list: PreparationStep[]) {
    this.steps.set(list.map((step, i) => ({ ...step, order: i + 1 })));
  }

  // ---------------------------------------------------------------------------
  // Comum
  // ---------------------------------------------------------------------------

  private save(request$: Observable<unknown>, successMsg: string, errorPrefix: string) {
    request$.subscribe({
      next: () => this.notification.success(successMsg),
      error: (e) => this.notification.error(`${errorPrefix}: ${e.error?.message || e.message}`),
    });
  }

  onClose() {
    this.closeModal.emit();
  }
}
