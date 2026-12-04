import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { ValidationMessages, trimOrNull } from 'src/common/utils/validation';

export class CancelOrderDto {
  @ApiPropertyOptional({
    description:
      'Motivo do cancelamento ou da recusa. Obrigatório em pedido online (o cliente vê o motivo na tela de acompanhamento). Nos demais pedidos é ignorado',
    maxLength: 255,
    example: 'Produto indisponível no momento',
    type: String,
    nullable: true,
  })
  @IsOptional()
  @Transform(trimOrNull)
  @IsString({ message: ValidationMessages.IS_STRING('O motivo') })
  @MaxLength(255, { message: ValidationMessages.MAX_LENGTH('O motivo', 255) })
  reason?: string | null;
}
