import { Injectable, Logger } from '@nestjs/common';
import { PrinterService } from 'src/printer/printer.service';
import { PrintJob, PrintItem } from 'src/printer/dto/print-job.dto';
import { OrderItemOptionEntity } from './entities/order.entity';

export interface PrintJobContext {
  orderId: number;
  table: string | null;
  customerName: string | null;
  operatorName?: string;
  isReprint?: boolean;
}

export interface PrintJobBuilder {
  map: Map<string, PrintJob>;
  addItem: (location: string, item: PrintItem) => void;
  addItemIfLocation: (location: string | null | undefined, item: PrintItem) => void;
}

export interface OnlinePrintItem {
  name: string;
  quantity: number;
  observation: string | null;
  selectedOptions: OrderItemOptionEntity[] | null;
  productionLocation: string | null;
  isProduced: boolean;
}

@Injectable()
export class OrderPrintService {
  private readonly logger = new Logger(OrderPrintService.name);

  constructor(private readonly printerService: PrinterService) {}

  createBuilder(context: PrintJobContext): PrintJobBuilder {
    const map = new Map<string, PrintJob>();

    const addItem = (location: string, item: PrintItem) => {
      if (!map.has(location)) {
        map.set(location, {
          orderId: context.orderId,
          table: context.table,
          customerName: context.customerName,
          operatorName: context.operatorName,
          location,
          isReprint: context.isReprint,
          items: [],
        });
      }
      map.get(location)!.items.push(item);
    };

    const addItemIfLocation = (location: string | null | undefined, item: PrintItem) => {
      const loc = location?.trim();
      if (loc) addItem(loc, item);
    };

    return { map, addItem, addItemIfLocation };
  }

  /**
   * Monta os tickets do aceite do pedido online. Item produzido sem local vai
   * para LOCAL_01; item de revenda só imprime se tiver local. As opções do
   * cliente entram no texto da observação: "2x Bacon, 1x Cheddar | Sem cebola".
   */
  buildOnlineAcceptJobs(context: PrintJobContext, items: OnlinePrintItem[]): Map<string, PrintJob> {
    const builder = this.createBuilder(context);

    for (const item of items) {
      const printItem: PrintItem = {
        name: item.name,
        quantity: item.quantity,
        observation: this.buildOnlineObservation(item.selectedOptions, item.observation),
      };

      if (item.isProduced) {
        builder.addItem(item.productionLocation?.trim() || 'LOCAL_01', printItem);
      } else {
        builder.addItemIfLocation(item.productionLocation, printItem);
      }
    }

    return builder.map;
  }

  private buildOnlineObservation(selectedOptions: OrderItemOptionEntity[] | null, observation: string | null): string | null {
    const optionsText = selectedOptions?.map((option) => `${option.quantity}x ${option.name}`).join(', ') ?? '';
    const parts = [optionsText, observation?.trim() ?? ''].filter(Boolean);

    return parts.length > 0 ? parts.join(' | ') : null;
  }

  dispatchAsync(orderId: number, map: Map<string, PrintJob>): void {
    if (map.size === 0) return;

    this.printerService.printOrder([...map.values()]).catch((err) => {
      const message = err?.message ?? 'Erro desconhecido';
      this.logger.warn(`Falha ao imprimir pedido ${orderId}: ${message}`);
    });
  }

  async dispatchSync(orderId: number, map: Map<string, PrintJob>): Promise<void> {
    try {
      await this.printerService.printOrder([...map.values()]);
    } catch (err: any) {
      const message = err?.message ?? 'Erro desconhecido';
      this.logger.error(`Falha ao reimprimir pedido ${orderId}: ${message}`);
      throw err;
    }
  }
}
