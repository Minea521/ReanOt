import { Controller, Patch, Body, UseGuards, Get, Param } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../entities/user.entity';
import { TeachersService } from './teachers.service';
import { UpdateTeacherProfileDto } from './dto/update-teacher-profile.dto';

@Controller('teachers')
export class TeachersController {
  constructor(private readonly teachersService: TeachersService) {}
  @Get()
  findAll() {
    return this.teachersService.findAll();
  }
  @Get('me')
  @Roles(UserRole.TEACHER)
  @UseGuards(JwtAuthGuard, RolesGuard)
  async getMyProfile(@CurrentUser() user: User) {
    return this.teachersService.findByUserId(user.id);
  }

  @Patch('me')
  @Roles(UserRole.TEACHER)
  @UseGuards(JwtAuthGuard, RolesGuard)
  async updateMyProfile(
    @CurrentUser() user: User,
    @Body() dto: UpdateTeacherProfileDto,
  ) {
    return this.teachersService.updateProfile(user.id, dto);
  }
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.teachersService.findOne(id);
  }
}
