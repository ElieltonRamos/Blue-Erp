import { PartialType } from '@nestjs/swagger';
import { CreateOnlineMenuDto } from './create-online-menu.dto';

export class UpdateOnlineMenuDto extends PartialType(CreateOnlineMenuDto) {}
