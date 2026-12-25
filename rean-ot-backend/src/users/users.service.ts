import { BadRequestException, Injectable, NotFoundException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { UserRole } from '../common/enums/user-role.enum';
import { MinioInfraService } from '../infra/minio-infra.service';


// Sanitized user type for returning user data without sensitive fields like passwordHash to be imported
export type SanitizedUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  avatarUrl?: string;
  avatarColor: string;
  isSuspended: boolean;
};

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly minioService: MinioInfraService,
  ) {}

  async findAll(): Promise<SanitizedUser[]> {
    const users = await this.usersRepository.find();
    return Promise.all(users.map(u => this.sanitizeUser(u)));
  }

  async findById(id: string): Promise<SanitizedUser> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.sanitizeUser(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email: email.toLowerCase() } });
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('LOWER(u.email) = LOWER(:email)', { email })
      .getOne();
  }

  async findByEmailWithCodes(email: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('u')
      .addSelect(['u.verificationCode', 'u.verificationExpires', 'u.resetCode', 'u.resetExpires', 'u.passwordHash'])
      .where('LOWER(u.email) = LOWER(:email)', { email })
      .getOne();
  }

  async save(user: User): Promise<User> {
    return this.usersRepository.save(user);
  }

  async create(data: {
    email: string;
    passwordHash: string;
    name: string;
    role: UserRole;
    avatar: string;
    avatarColor: string;
    verificationCode?: string;
    verificationExpires?: Date;
  }): Promise<User> {
    const user = this.usersRepository.create({
      email: data.email.toLowerCase(),
      passwordHash: data.passwordHash,
      name: data.name,
      role: data.role,
      avatar: data.avatar,
      avatarColor: data.avatarColor,
      isSuspended: false,
      isVerified: false,
      verificationCode: data.verificationCode,
      verificationExpires: data.verificationExpires,
    });
    return this.usersRepository.save(user);
  }

  async updateProfile(
    id: string,
    patch: { name?: string; avatar?: string; avatarColor?: string },
  ): Promise<User> {
    const user = await this.findUserEntityById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (patch.name !== undefined) {
      user.name = patch.name;
    }
    const oldAvatar = user.avatar;
    if (patch.avatar !== undefined) {
      user.avatar = await this.validateAvatar(id, patch.avatar);
    }
    if (patch.avatarColor !== undefined) {
      user.avatarColor = patch.avatarColor;
    }
    const saved = await this.usersRepository.save(user);
    if (oldAvatar !== saved.avatar) {
      await this.deleteAvatarIfUnused(oldAvatar);
    }
    return saved;
  }

  /**
   * An avatar is either initials (no "/" or ".") or a file this user uploaded through
   * /storage/presign-upload, which always lands in avatars/<userId>/. Anything else is rejected,
   * so nobody can point their avatar at another user's file or at course content.
   */
  private async validateAvatar(userId: string, avatar: string): Promise<string> {
    const value = avatar.trim();
    if (!value.includes('/') && !value.includes('.')) return value;
    if (!value.startsWith(`avatars/${userId}/`)) {
      throw new BadRequestException('Invalid avatar');
    }
    try {
      await this.minioService.headObject(value);
    } catch {
      throw new BadRequestException('Avatar upload not found; please upload again');
    }
    return value;
  }

  /** Removes a replaced profile picture from storage, unless another account still uses that key. */
  private async deleteAvatarIfUnused(key: string | null | undefined) {
    if (!key?.startsWith('avatars/')) return;
    const stillUsed = await this.usersRepository.exists({ where: { avatar: key } });
    if (!stillUsed) await this.minioService.deleteObject(key);
  }

  async setRole(id: string, role: UserRole): Promise<User> {
    const user = await this.findUserEntityById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    user.role = role;
    return this.usersRepository.save(user);
  }

  async setSuspension(id: string, isSuspended: boolean): Promise<User> {
    const user = await this.findUserEntityById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    user.isSuspended = isSuspended;
    return this.usersRepository.save(user);
  }

  initialsFromName(name: string): string {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  private async findUserEntityById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async sanitizeUser(u: User): Promise<SanitizedUser> {
    const result: SanitizedUser = {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      avatar: u.avatar,
      avatarColor: u.avatarColor,
      isSuspended: u.isSuspended,
    };

    result.avatarUrl = await this.minioService.getAvatarUrl(u.avatar);

    return result;
  }
}
