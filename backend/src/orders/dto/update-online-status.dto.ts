import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { OnlineOrderStatus } from 'generated/prisma/client';
import { ValidationMessages } from 'src/common/utils/validation';

// Destinos possíveis ao avançar o pedido online: todos, menos RECEIVED (estado inicial,
// ninguém volta a ele por aqui) e CANCELED (passa pelo cancel, que recebe o motivo).
// Quais deles valem para cada pedido é decidido pela máquina de estados do service.
export const ONLINE_ADVANCE_STATUSES = Object.values(OnlineOrderStatus).filter(
  (status) => status !== OnlineOrderStatus.RECEIVED && status !== OnlineOrderStatus.CANCELED,
);

export class UpdateOnlineStatusDto {
  @ApiProperty({
    description:
      'Novo andamento do pedido online. PREPARING aceita o pedido. Para recusar ou cancelar, use PATCH /orders/:id/cancel',
    enum: ONLINE_ADVANCE_STATUSES,
    example: OnlineOrderStatus.PREPARING,
  })
  @IsIn(ONLINE_ADVANCE_STATUSES, { message: ValidationMessages.IS_ENUM('O status online') })
  status: OnlineOrderStatus;
}
