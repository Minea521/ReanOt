import { Controller, Get, Patch, Body, UseGuards, Param, ParseUUIDPipe } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Roles } from 'src/common/decorators/roles.decorator';
import { UserRole } from 'src/common/enums/user-role.enum';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { User } from '../entities/user.entity';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminUsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getAllUsers() {
    return this.usersService.findAll();
  }

  @Get(':id')
  async getUserById(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.usersService.findById(id);
  }

  @Patch(':id')
  async updateUser(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateProfileDto
  ) {
    const updated = await this.usersService.updateProfile(id, dto);
    return this.sanitizeUser(updated);
  }

  @Patch(':id/suspend')
  async suspendUser(@Param('id', new ParseUUIDPipe()) id: string) {
    const updated = await this.usersService.setSuspension(id, true);
    return this.sanitizeUser(updated);
  }

  @Patch(':id/unsuspend')
  async unsuspendUser(@Param('id', new ParseUUIDPipe()) id: string) {
    const updated = await this.usersService.setSuspension(id, false);
    return this.sanitizeUser(updated);
  }

  private sanitizeUser(u: User) {
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      avatar: u.avatar,
      avatarColor: u.avatarColor,
      isSuspended: u.isSuspended,
    };
  }
}