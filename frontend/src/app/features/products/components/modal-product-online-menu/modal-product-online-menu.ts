import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, tap } from 'rxjs';
import { ProductService } from '../../services/product.service';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { Product } from '../../types/product';
import { environment } from '../../../../core/services/environment';
import { OptionGroupService } from '../../services/option-group.service';
import { OptionGroup, ProductOptionGroup } from '../../types/option-group';

interface Visibility {
  onlineVisible: boolean;
  featured: boolean;
  onlineSortOrder: number;
  description: string;
}

type OverrideKey = 'minOverride' | 'maxOverride' | 'maxPerOptionOverride';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

@Component({
  selector: 'app-modal-product-online-menu',
  imports: [FormsModule],
  templateUrl: './modal-product-online-menu.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModalProductOnlineMenu implements OnInit {
  private notification = inject(NotificationService);
  private productService = inject(ProductService);
  private optionGroupService = inject(OptionGroupService);

  readonly product = input.required<Product>();
  readonly closeModal = output<void>();

  readonly overrideFields: { key: OverrideKey; label: string; effective: 'min' | 'max' | 'maxPerOption' }[] = [
    { key: 'minOverride', label: 'Mínimo', effective: 'min' },
    { key: 'maxOverride', label: 'Máximo', effective: 'max' },
    { key: 'maxPerOptionOverride', label: 'Máx. por opção', effective: 'maxPerOption' },
  ];

  // Visibilidade
  readonly visibility = signal<Visibility>({ onlineVisible: false, featured: false, onlineSortOrder: 0, description: '' });

  // Imagem
  readonly imagePath = signal<string | null>(null);
  readonly imageSrc = computed(() => {
    const path = this.imagePath();
    return path ? `${environment.apiUrl}${path}` : null;
  });
  readonly isUploading = signal(false);

  // Grupos
  readonly linkedGroups = signal<ProductOptionGroup[]>([]);
  readonly allGroups = signal<OptionGroup[]>([]);
  readonly selectedGroupId = signal<number | null>(null);
  readonly availableGroups = computed(() => {
    const linked = new Set(this.linkedGroups().map((g) => g.groupId));
    return this.allGroups().filter((g) => !linked.has(g.id));
  });

  ngOnInit() {
    const p = this.product();

    this.visibility.set({
      onlineVisible: p.onlineVisible,
      featured: p.featured,
      onlineSortOrder: p.onlineSortOrder,
      description: p.description ?? '',
    });
    this.imagePath.set(p.imageUrl);

    this.optionGroupService.getByProduct(p.id).subscribe({
      next: (groups) => this.linkedGroups.set(groups),
      error: (e) => console.error('Erro ao carregar grupos do produto:', e),
    });

    this.optionGroupService.getAll(1, 100, {}).subscribe({
      next: (res) => this.allGroups.set(res.data),
      error: (e) => console.error('Erro ao carregar grupos de opções:', e),
    });
  }

  // ---------------------------------------------------------------------------
  // Visibilidade
  // ---------------------------------------------------------------------------

  setField<K extends keyof Visibility>(key: K, value: Visibility[K]) {
    this.visibility.update((v) => ({ ...v, [key]: value }));
  }

  saveVisibility() {
    const { description, onlineSortOrder, ...flags } = this.visibility();

    this.save(
      this.productService.update(this.product().id, {
        ...flags,
        onlineSortOrder: Number(onlineSortOrder),
        description: description.trim() || null,
      }),
      'Visibilidade atualizada com sucesso!',
      'Erro ao atualizar visibilidade',
    );
  }

  // ---------------------------------------------------------------------------
  // Imagem
  // ---------------------------------------------------------------------------

  onFileSelected(event: Event) {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    target.value = '';
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      this.notification.warning('Use uma imagem JPEG, PNG ou WebP');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      this.notification.warning('A imagem deve ter no máximo 2 MB');
      return;
    }

    this.isUploading.set(true);
    this.productService.uploadImage(this.product().id, file).subscribe({
      next: (res) => {
        this.imagePath.set(res.imageUrl);
        this.isUploading.set(false);
        this.notification.success('Imagem enviada com sucesso!');
      },
      error: (e) => {
        this.isUploading.set(false);
        this.notification.error(`Erro ao enviar imagem: ${e.error?.message || e.message}`);
      },
    });
  }

  removeImage() {
    this.productService.removeImage(this.product().id).subscribe({
      next: () => {
        this.imagePath.set(null);
        this.notification.success('Imagem removida com sucesso!');
      },
      error: (e) => this.notification.error(`Erro ao remover imagem: ${e.error?.message || e.message}`),
    });
  }

  // ---------------------------------------------------------------------------
  // Grupos de opções
  // ---------------------------------------------------------------------------

  addGroup() {
    const group = this.allGroups().find((g) => g.id === this.selectedGroupId());
    if (!group) return;

    this.linkedGroups.update((list) => [
      ...list,
      {
        groupId: group.id,
        sortOrder: list.length,
        minOverride: null,
        maxOverride: null,
        maxPerOptionOverride: null,
        min: group.min,
        max: group.max,
        maxPerOption: group.maxPerOption,
        group,
      },
    ]);
    this.selectedGroupId.set(null);
  }

  removeGroup(index: number) {
    this.linkedGroups.update((list) => list.filter((_, i) => i !== index));
  }

  moveGroup(index: number, direction: -1 | 1) {
    const target = index + direction;
    const list = [...this.linkedGroups()];
    if (target < 0 || target >= list.length) return;

    [list[index], list[target]] = [list[target], list[index]];
    this.linkedGroups.set(list);
  }

  setOverride(index: number, key: OverrideKey, value: number | null) {
    this.linkedGroups.update((list) => list.map((g, i) => (i === index ? { ...g, [key]: value } : g)));
  }

  saveGroups() {
    const groups = this.linkedGroups().map(({ groupId, minOverride, maxOverride, maxPerOptionOverride }, i) => ({
      groupId,
      sortOrder: i,
      minOverride,
      maxOverride,
      maxPerOptionOverride,
    }));

    this.save(
      this.optionGroupService
        .updateByProduct(this.product().id, { groups })
        .pipe(tap((saved) => this.linkedGroups.set(saved))),
      'Grupos de opções atualizados com sucesso!',
      'Erro ao atualizar grupos de opções',
    );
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
