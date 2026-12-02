import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { OnlineMenuService } from './online-menu.service';
import { CreateOnlineMenuDto } from './dto/create-online-menu.dto';
import { UpdateOnlineMenuDto } from './dto/update-online-menu.dto';

@Controller('online-menu')
export class OnlineMenuController {
  constructor(private readonly onlineMenuService: OnlineMenuService) {}

  @Post()
  create(@Body() createOnlineMenuDto: CreateOnlineMenuDto) {
    return this.onlineMenuService.create(createOnlineMenuDto);
  }

  @Get()
  findAll() {
    return this.onlineMenuService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.onlineMenuService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateOnlineMenuDto: UpdateOnlineMenuDto) {
    return this.onlineMenuService.update(+id, updateOnlineMenuDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.onlineMenuService.remove(+id);
  }
}
