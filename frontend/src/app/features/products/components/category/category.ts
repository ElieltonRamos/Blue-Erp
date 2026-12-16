import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { CategoryService } from '../../services/category.service';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { PaginatorComponent } from '../../../../shared/paginator/paginator.component';
import { alertConfirm } from '../../../../shared/alerts/custom-alerts';
import Category from '../../types/category';

@Component({
  selector: 'app-category',
  imports: [ReactiveFormsModule, FormsModule, PaginatorComponent],
  templateUrl: './category.html',
})
export class CategoryComponent {
  private categoryService = inject(CategoryService);
  private notification = inject(NotificationService);
  private cdr = inject(ChangeDetectorRef);

  // Lista
  listCategories: Category[] = [];
  page = 1;
  limit = 20;
  totalPages = 0;
  totalItems = 0;
  filterSearch = '';
  filterStatus = 'all';

  // Formulário (criação e edição)
  editingId: number | null = null;

  private readonly formDefaults = { name: '', active: true, onlineVisible: false, onlineSortOrder: 0 };

  form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    active: new FormControl(true, { nonNullable: true }),
    onlineVisible: new FormControl(false, { nonNullable: true }),
    onlineSortOrder: new FormControl(0, { nonNullable: true, validators: [Validators.required, Validators.min(0)] }),
  });

  ngOnInit() {
    this.getCategories(this.page, this.limit);
  }

  getCategories(page: number, limit: number) {
    this.categoryService.getCategories(page, limit, this.filterSearch, this.filterStatus).subscribe({
      next: (res) => {
        this.listCategories = res.data;
        this.totalItems = res.total;
        this.page = res.page;
        this.limit = res.limit;
        this.totalPages = res.totalPages;
        this.cdr.detectChanges();
      },
      error: (e) => this.notification.error(`Erro ao buscar categorias: ${e.error?.message || e.message}`),
    });
  }

  applyFilters() {
    this.page = 1;
    this.getCategories(this.page, this.limit);
  }

  clearFilters() {
    this.filterSearch = '';
    this.filterStatus = 'all';
    this.page = 1;
    this.getCategories(this.page, this.limit);
  }

  startEdit(category: Category) {
    this.editingId = category.id ?? null;
    this.form.reset({
      name: category.name,
      active: category.active,
      onlineVisible: category.onlineVisible,
      onlineSortOrder: category.onlineSortOrder,
    });

    document.getElementById('category-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  cancelEdit() {
    this.editingId = null;
    this.form.reset(this.formDefaults);
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload: Category = {
      name: value.name.trim(),
      active: value.active,
      onlineVisible: value.onlineVisible,
      onlineSortOrder: value.onlineSortOrder,
    };

    if (this.editingId !== null) {
      this.categoryService.updateCategory(this.editingId, payload).subscribe({
        next: () => {
          this.notification.success('Categoria editada com sucesso');
          this.cancelEdit();
          this.getCategories(this.page, this.limit);
        },
        error: (e) => this.notification.error(`Erro ao editar categoria: ${e.error?.message || e.message}`),
      });
      return;
    }

    this.categoryService.createCategory(payload).subscribe({
      next: (res) => {
        this.notification.success(`Categoria "${res.name}" criada com sucesso!`);
        this.form.reset(this.formDefaults);
        this.getCategories(this.page, this.limit);
      },
      error: (e) => this.notification.error(`Erro ao criar categoria: ${e.error?.message || e.message}`),
    });
  }

  deleteCategory(category: Category) {
    alertConfirm('Excluir Categoria?').then((result) => {
      if (result) {
        this.categoryService.deleteCategory(category.id!).subscribe({
          next: () => {
            this.notification.success('Categoria excluída com sucesso');
            if (this.editingId === category.id) this.cancelEdit();
            this.getCategories(this.page, this.limit);
          },
          error: (e) => this.notification.error(`Erro ao deletar categoria: ${e.error?.message || e.message}`),
        });
      }
    });
  }
}
