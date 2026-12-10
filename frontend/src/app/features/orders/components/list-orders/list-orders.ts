import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EditOrderModal } from '../edit-order-modal/edit-order-modal';
import { OnlineOrderStatus, Order, OrderStatus } from '../../types/order';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { alertConfirm } from '../../../../shared/alerts/custom-alerts';
import { OrderService } from '../../services/order.service';
import { OnlineOrdersPollingService } from '../../services/online-orders-polling.service';
import { ModalOrderNote } from '../modal-order-note/modal-order-note';

@Component({
  selector: 'app-list-orders',
  imports: [FormsModule, CommonModule, EditOrderModal, ModalOrderNote],
  templateUrl: './list-orders.html',
})
export class ListOrders {
  private notification = inject(NotificationService);
  private cdr = inject(ChangeDetectorRef);
  private orderService = inject(OrderService);
  private router = inject(Router);
  private polling = inject(OnlineOrdersPollingService);

  searchName: string = '';
  searchTable: string = '';
  searchWaiterOpen: string = '';
  searchWaiterClose: string = '';
  statusFilter: string = 'all';
  originFilter: string = 'all';
  onlineStatusFilter: string = 'all';
  startDate: string = '';
  endDate: string = '';
  currentPage: number = 1;
  itemsPerPage: number = 100;
  totalPages: number = 1;
  totalOrders: number = 0;
  isPrintModalOpen: boolean = false;
  selectedOrderForPrint: Order | null = null;

  orders: Order[] = [];
  isLoading: boolean = false;
  private isRefreshing: boolean = false;

  isModalOpen: boolean = false;
  selectedOrder: Order | null = null;

  detailOrder: Order | null = null;
  cancelOnlineOrder: Order | null = null;
  cancelReason: string = '';
  isCancelling: boolean = false;
  advancingOrderId: number | null = null;

  constructor() {
    this.setDefaultDates();
    this.loadOrders();
  }

  private setDefaultDates(): void {
    const now = new Date();
    const referenceDate = now.getHours() < 6 ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1) : now;

    const year = referenceDate.getFullYear();
    const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
    const day = String(referenceDate.getDate()).padStart(2, '0');

    this.startDate = `${year}-${month}-${day}`;
    this.endDate = `${year}-${month}-${day}`;
  }

  loadOrders(silent: boolean = false): void {
    if (silent && this.isRefreshing) return;

    if (!silent) this.isLoading = true;
    this.isRefreshing = true;

    this.orderService
      .getOrders({
        searchName: this.searchName || undefined,
        searchTable: this.searchTable || undefined,
        searchWaiterOpen: this.searchWaiterOpen || undefined,
        searchWaiterClose: this.searchWaiterClose || undefined,
        status: this.statusFilter !== 'all' ? (this.statusFilter as OrderStatus) : undefined,
        locationId: this.originFilter !== 'all' ? this.originFilter : undefined,
        onlineStatus: this.onlineStatusFilter !== 'all' ? (this.onlineStatusFilter as OnlineOrderStatus) : undefined,
        startDate: this.startDate || undefined,
        endDate: this.endDate || undefined,
        page: this.currentPage,
        limit: this.itemsPerPage,
      })
      .subscribe({
        next: (response) => {
          this.orders = response.data;
          this.totalOrders = response.total;
          this.totalPages = response.totalPages;

          if (this.detailOrder) {
            const detailId = this.detailOrder.id;
            this.detailOrder = response.data.find((order) => order.id === detailId) ?? this.detailOrder;
          }

          this.isLoading = false;
          this.isRefreshing = false;
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Erro ao carregar pedidos:', error);
          if (!silent) this.notification.error('Erro ao carregar pedidos');
          this.isLoading = false;
          this.isRefreshing = false;
          this.cdr.detectChanges();
        },
      });
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadOrders();
  }

  clearFilters(): void {
    this.searchName = '';
    this.searchTable = '';
    this.searchWaiterOpen = '';
    this.searchWaiterClose = '';
    this.statusFilter = 'all';
    this.originFilter = 'all';
    this.onlineStatusFilter = 'all';
    this.setDefaultDates();
    this.currentPage = 1;
    this.loadOrders();
  }

  isOnline(order: Order): boolean {
    return !!order.publicToken;
  }

  getStatusLabel(status: OrderStatus): string {
    const labels: Record<OrderStatus, string> = {
      OPEN: 'Aberto',
      CLOSED: 'Fechado',
      CANCELED: 'Cancelado',
      PAID: 'Pago',
    };
    return labels[status];
  }

  getStatusClass(status: OrderStatus): string {
    const styles: Record<OrderStatus, string> = {
      OPEN: 'bg-success/20 text-success border border-success/30',
      CLOSED: 'bg-overlay text-text-muted border border-border',
      PAID: 'bg-overlay text-text-muted border border-border',
      CANCELED: 'bg-danger/20 text-danger border border-danger/30',
    };
    return styles[status];
  }

  getOnlineStatusLabel(status: OnlineOrderStatus): string {
    const labels: Record<OnlineOrderStatus, string> = {
      RECEIVED: 'Aguardando aceite',
      PREPARING: 'Em preparo',
      OUT_FOR_DELIVERY: 'Saiu para entrega',
      READY_FOR_PICKUP: 'Pronto para retirada',
      COMPLETED: 'Concluído',
      CANCELED: 'Cancelado',
    };
    return labels[status];
  }

  getOnlineStatusClass(status: OnlineOrderStatus): string {
    const styles: Record<OnlineOrderStatus, string> = {
      RECEIVED: 'bg-warning/20 text-warning border border-warning/30',
      PREPARING: 'bg-info/20 text-info border border-info/30',
      OUT_FOR_DELIVERY: 'bg-info/20 text-info border border-info/30',
      READY_FOR_PICKUP: 'bg-info/20 text-info border border-info/30',
      COMPLETED: 'bg-success/20 text-success border border-success/30',
      CANCELED: 'bg-danger/20 text-danger border border-danger/30',
    };
    return styles[status];
  }

  getAdvanceLabel(order: Order, next: OnlineOrderStatus): string {
    if (next === 'PREPARING') return order.onlineStatus === 'RECEIVED' ? 'Aceitar' : 'Em preparo';
    const labels: Partial<Record<OnlineOrderStatus, string>> = {
      OUT_FOR_DELIVERY: 'Saiu para entrega',
      READY_FOR_PICKUP: 'Pronto para retirada',
      COMPLETED: 'Concluir',
    };
    return labels[next] ?? next;
  }

  getTypeLabel(type: string): string {
    const labels: Record<string, string> = { DINE_IN: 'Mesa', DELIVERY: 'Entrega', PICKUP: 'Retirada' };
    return labels[type] ?? type;
  }

  formatPhone(phone?: string | null): string {
    if (!phone) return '-';
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return phone;
  }

  advanceOnlineStatus(order: Order, next: OnlineOrderStatus): void {
    this.advancingOrderId = order.id;

    this.orderService.updateOnlineStatus(order.id, next).subscribe({
      next: () => {
        this.advancingOrderId = null;
        this.notification.success('Andamento do pedido atualizado');
        this.loadOrders(true);
        this.polling.refresh();
      },
      error: (error) => {
        console.error('Erro ao atualizar andamento do pedido:', error);
        this.advancingOrderId = null;
        this.notification.error(error?.error?.message ?? 'Erro ao atualizar andamento do pedido');
        this.loadOrders(true);
        this.cdr.detectChanges();
      },
    });
  }

  openDetails(order: Order): void {
    this.detailOrder = order;
  }

  closeDetails(): void {
    this.detailOrder = null;
  }

  editOrder(orderId: number): void {
    const order = this.orders.find((o) => o.id === orderId);
    if (order) {
      this.selectedOrder = JSON.parse(JSON.stringify(order));
      this.isModalOpen = true;
    }
  }

  closeModal(): void {
    this.isModalOpen = false;
    this.selectedOrder = null;
  }

  onOrderUpdated(updatedOrder: Order): void {
    const index = this.orders.findIndex((o) => o.id === updatedOrder.id);
    if (index !== -1) {
      this.orders[index] = updatedOrder;
    }
    this.notification.success('Pedido atualizado com sucesso');
    this.cdr.detectChanges();
  }

  async finishOrder(orderId: number): Promise<void> {
    const confirmed = await alertConfirm('Deseja realmente fechar este pedido?');

    if (confirmed) {
      this.orderService.updateOrder(orderId, { status: 'CLOSED' }).subscribe({
        next: () => {
          this.notification.success('Pedido fechado com sucesso');
          this.router.navigate(['/comandas', orderId]);
          this.loadOrders();
        },
        error: (error) => {
          console.error('Erro ao fechar pedido:', error);
          this.notification.error('Erro ao fechar pedido');
        },
      });
    }
  }

  async cancelOrder(orderId: number): Promise<void> {
    const order = this.orders.find((o) => o.id === orderId);

    if (order && this.isOnline(order)) {
      this.cancelOnlineOrder = order;
      this.cancelReason = '';
      return;
    }

    const confirmed = await alertConfirm('Deseja realmente cancelar este pedido?');

    if (confirmed) {
      this.orderService.cancelOrder(orderId).subscribe({
        next: () => {
          this.notification.success('Pedido cancelado com sucesso');
          this.loadOrders();
        },
        error: (error) => {
          console.error('Erro ao cancelar pedido:', error);
          this.notification.error(error?.error?.message ?? 'Erro ao cancelar pedido');
        },
      });
    }
  }

  closeCancelModal(): void {
    this.cancelOnlineOrder = null;
    this.cancelReason = '';
    this.isCancelling = false;
  }

  confirmCancelOnline(): void {
    const order = this.cancelOnlineOrder;
    const reason = this.cancelReason.trim();
    if (!order) return;

    if (!reason) {
      this.notification.error('Informe o motivo do cancelamento');
      return;
    }

    this.isCancelling = true;

    this.orderService.cancelOrder(order.id, reason).subscribe({
      next: () => {
        this.notification.success('Pedido cancelado com sucesso');
        this.closeCancelModal();
        this.loadOrders();
        this.polling.refresh();
      },
      error: (error) => {
        console.error('Erro ao cancelar pedido:', error);
        this.isCancelling = false;
        this.notification.error(error?.error?.message ?? 'Erro ao cancelar pedido');
        this.cdr.detectChanges();
      },
    });
  }

  printOrder(orderId: number): void {
    const order = this.orders.find((o) => o.id === orderId);
    if (order) {
      this.selectedOrderForPrint = order;
      this.isPrintModalOpen = true;
    }
  }

  closePrintModal(): void {
    this.isPrintModalOpen = false;
    this.selectedOrderForPrint = null;
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadOrders();
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadOrders();
    }
  }

  async reopenOrder(orderId: number): Promise<void> {
    const confirmed = await alertConfirm('Deseja realmente reabrir este pedido?');

    if (confirmed) {
      this.orderService.reopenOrder(orderId).subscribe({
        next: () => {
          this.notification.success('Pedido reaberto com sucesso');
          this.loadOrders();
        },
        error: (error) => {
          console.error('Erro ao reabrir pedido:', error);
          this.notification.error(error?.error?.message ?? 'Erro ao reabrir pedido');
        },
      });
    }
  }
}
