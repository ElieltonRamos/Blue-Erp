import { Injectable } from '@nestjs/common';
import { CreateOnlineMenuDto } from './dto/create-online-menu.dto';
import { UpdateOnlineMenuDto } from './dto/update-online-menu.dto';

@Injectable()
export class OnlineMenuService {
  create(createOnlineMenuDto: CreateOnlineMenuDto) {
    return 'This action adds a new onlineMenu';
  }

  findAll() {
    return `This action returns all onlineMenu`;
  }

  findOne(id: number) {
    return `This action returns a #${id} onlineMenu`;
  }

  update(id: number, updateOnlineMenuDto: UpdateOnlineMenuDto) {
    return `This action updates a #${id} onlineMenu`;
  }

  remove(id: number) {
    return `This action removes a #${id} onlineMenu`;
  }
}
