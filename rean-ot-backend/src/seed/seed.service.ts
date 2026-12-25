import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { User } from '../entities/user.entity';
import { UserRole } from '../common/enums/user-role.enum';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly config: ConfigService,
  ) {
    console.log('🚀 SeedService has been constructed by NestJS!');
  }

  async onApplicationBootstrap() {
    console.log('🎬 onApplicationBootstrap triggered...');
    try {
      await this.createAdminUser();
      console.log('🏁 onApplicationBootstrap finished execution smoothly.');
    } catch (error) {
      console.error('❌ CRITICAL ERROR IN SEED LIFECYCLE HOOK:', error);
    }
  }

  async createAdminUser() {
    const email = this.config.get<string>('ADMIN_EMAIL', 'admin@reanot.com');
    const password = this.config.get<string>('ADMIN_PASSWORD', 'admin123456');

    console.log(`🔍 Checking if admin exists with email: ${email}`);

    const existingAdmin = await this.usersRepository.findOne({
      where: { email },
    });

    if (existingAdmin) {
      console.log(`✅ Admin user already exists: ${email}`);
      return existingAdmin;
    }

    console.log('🔑 Admin not found. Hashing password...');
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log('🏗️ Creating entity instance...');
    const admin = this.usersRepository.create({
      email,
      name: 'Admin',
      passwordHash: hashedPassword,
      role: UserRole.ADMIN,
      avatar: '👨‍💼',
      avatarColor: 'bg-red-600',
      isVerified: true,
    });

    console.log('💾 Saving admin to database...');
    await this.usersRepository.save(admin);

    console.log(`✅ Admin user created: ${email}`);
    console.log(`   Password: (from env or default)`);

    return admin;
  }
}