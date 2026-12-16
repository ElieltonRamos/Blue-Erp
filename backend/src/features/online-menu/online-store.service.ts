import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/common/database/prisma.service';
import { COMPANY_ID } from '../company/company.service';
import { PublicStoreDto } from './dto/public-store.dto';
import { MENU_UNAVAILABLE, PUBLIC_COMPANY_SELECT, PublicCompany } from './online-menu.constants';
import { isWithinOpeningHours } from './online-menu.helpers';

// Situação da loja para receber pedidos agora
export type StoreStatus = 'open' | 'paused' | 'closed';

@Injectable()
export class OnlineStoreService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Empresa com os dados públicos (só os campos do select, nunca os fiscais).
   * 404 se a empresa não existir ou se o cardápio estiver desativado, com a
   * mesma mensagem nos dois casos, para a resposta não revelar qual deles é.
   */
  async findPublicCompany(): Promise<PublicCompany> {
    const company = await this.prisma.client.company.findUnique({ where: { id: COMPANY_ID }, select: PUBLIC_COMPANY_SELECT });

    if (!company || !company.onlineMenuEnabled) {
      throw new NotFoundException(MENU_UNAVAILABLE);
    }

    return company;
  }

  /**
   * Se a loja recebe pedidos agora. Pausa tem prioridade sobre o horário: com os
   * pedidos pausados o resultado é "paused", mesmo dentro do horário de funcionamento.
   */
  getStatus(company: PublicCompany, now: Date = new Date()): StoreStatus {
    if (company.onlineOrdersPaused) return 'paused';

    return isWithinOpeningHours(company.openingHours, company.timezone, now) ? 'open' : 'closed';
  }

  isOpen(company: PublicCompany, now: Date = new Date()): boolean {
    return this.getStatus(company, now) === 'open';
  }

  buildStore(company: PublicCompany, baseUrl: string, now: Date = new Date()): PublicStoreDto {
    return new PublicStoreDto(company, this.isOpen(company, now), baseUrl);
  }
}
