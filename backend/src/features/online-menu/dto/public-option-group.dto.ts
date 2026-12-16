import { ApiProperty } from '@nestjs/swagger';
import { PublicProductGroupLink } from '../online-menu.constants';
import { resolveGroupRules, toPublicGroupType } from '../online-menu.helpers';

export type PublicOptionSource = PublicProductGroupLink['group']['options'][number];

export class PublicOptionDto {
  @ApiProperty({ description: 'ID da opção', example: 12 })
  id: number;

  @ApiProperty({ example: 'Bacon' })
  name: string;

  @ApiProperty({ description: 'Acréscimo no preço, por unidade', example: 4.5 })
  price: number;

  @ApiProperty({
    description: 'Se a opção pode ser escolhida agora (cadastro e, quando há matéria-prima ligada, estoque)',
    example: true,
  })
  available: boolean;

  // available chega resolvido: a regra de disponibilidade fica no catálogo
  constructor(option: PublicOptionSource, available: boolean) {
    this.id = option.id;
    this.name = option.name;
    this.price = option.price.toNumber();
    this.available = available;
  }
}

export class PublicOptionGroupDto {
  @ApiProperty({ description: 'ID do grupo de opções', example: 1 })
  id: number;

  @ApiProperty({ example: 'Adicionais' })
  name: string;

  @ApiProperty({
    description: 'single escolhe uma opção (radio); multiple escolhe várias com quantidade',
    enum: ['single', 'multiple'],
    example: 'multiple',
  })
  type: 'single' | 'multiple';

  @ApiProperty({
    description: 'Mínimo de unidades somadas no grupo, neste produto. 0 = opcional, maior que 0 = obrigatório',
    example: 0,
  })
  min: number;

  @ApiProperty({
    description: 'Máximo de unidades somadas no grupo, neste produto. null = sem limite',
    type: Number,
    nullable: true,
    example: 20,
  })
  max: number | null;

  @ApiProperty({
    description: 'Máximo de unidades de uma mesma opção, neste produto. null = sem limite',
    type: Number,
    nullable: true,
    example: 10,
  })
  maxPerOption: number | null;

  @ApiProperty({ type: [PublicOptionDto], description: 'Opções do grupo, na ordem de exibição' })
  options: PublicOptionDto[];

  constructor(link: PublicProductGroupLink, isOptionAvailable: (option: PublicOptionSource) => boolean) {
    const rules = resolveGroupRules(link);

    this.id = link.group.id;
    this.name = link.group.name;
    this.type = toPublicGroupType(link.group.type);
    this.min = rules.min;
    this.max = rules.max;
    this.maxPerOption = rules.maxPerOption;
    this.options = link.group.options.map((option) => new PublicOptionDto(option, isOptionAvailable(option)));
  }
}
