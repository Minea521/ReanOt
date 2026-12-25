// import { Body, Controller, Get, Post, Req } from '@nestjs/common';
// import { RequestsService } from './requests.service';
// import { CreateRequestDto } from './dto/create-request.dto';
// import { UseGuards } from '@nestjs/common';
// import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
// import { CurrentUser } from '../common/decorators/current-user.decorator';
// import { User } from '../entities/user.entity';

// @Controller('requests')
// export class RequestsController {
//   constructor(private readonly requestsService: RequestsService) {}

//   @Get()
//   findAll() {
//     return this.requestsService.findAll();
//   }
//   @Post()
//   @UseGuards(JwtAuthGuard)
//   create(@Body() dto: CreateRequestDto, @CurrentUser() user: User) {
//     return this.requestsService.create(dto, user.id);
//   }
//   @Get('my')
//   @UseGuards(JwtAuthGuard)
//   getMyRequests(@CurrentUser() user: User) {
//     return this.requestsService.findByStudent(user.id);
//   }
// }
import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';

import { RequestsService } from './requests.service';
import { CreateRequestDto } from './dto/create-request.dto';
import { CreateResponseDto } from './dto/create-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('requests')
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Get()
  findAll() {
    return this.requestsService.findAll();
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateRequestDto, @CurrentUser() user: User) {
    return this.requestsService.create(dto, user.id);
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  getMyRequests(@CurrentUser() user: User) {
    return this.requestsService.findByStudent(user.id);
  }

  @Patch(':id/close')
  @UseGuards(JwtAuthGuard)
  close(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() user: User) {
    return this.requestsService.close(id, user.id);
  }

  @Post(':id/responses')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  respond(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateResponseDto,
    @CurrentUser() user: User,
  ) {
    return this.requestsService.respond(id, user.id, dto);
  }

  @Get(':id/responses')
  @UseGuards(JwtAuthGuard)
  responses(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() user: User) {
    return this.requestsService.findResponses(id, user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.requestsService.remove(id);
  }
}
