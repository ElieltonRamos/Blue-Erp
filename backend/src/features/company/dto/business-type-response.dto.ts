import { ApiProperty } from '@nestjs/swagger';
import { BusinessType } from 'generated/prisma/enums';

export class BusinessTypeResponseDto {
  @ApiProperty({ enum: BusinessType, nullable: true, description: 'Tipo de negócio da empresa', example: 'PDV' })
  businessType: BusinessType | null;

  @ApiProperty({ type: String, nullable: true, description: 'Nome fantasia da empresa', example: 'Mercado Central' })
  tradeName: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'CNPJ formatado', example: '12.345.678/0001-90' })
  cnpj: string | null;

  constructor(data: BusinessTypeResponseDto) {
    this.businessType = data.businessType;
    this.tradeName = data.tradeName;
    this.cnpj = data.cnpj;
  }
}
