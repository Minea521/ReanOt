import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
// import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CoursesModule } from './courses/courses.module';
import { EnrollmentsModule } from './enrollments/enrollment.module';
// import { TeachersModule } from './teachers/teachers.module';
import { TeachersModule } from './teachers/teachers.module';
import { CartModule } from './cart/cart.module';
// import { SeedModule } from './seed/seed.module';
import { InfraModule } from './infra/infra.module';

// import { MessagingModule } from './messaging/messaging.module';
import { AdminModule } from './admin/admin.module';
import { MetricsController } from './metrics.controller';
import { RequestsModule } from './requests/requests.module';
import { PaymentsModule } from './payments/payments.module';
import { SeedModule } from './seed/seed.module';

@Module({
  controllers: [MetricsController],
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.get<string>('DATABASE_URL');
        if (url) {
          return {
            type: 'postgres' as const,
            url,
            autoLoadEntities: true,
            synchronize: config.get('TYPEORM_SYNC', 'false') === 'true',
            logging: config.get('TYPEORM_LOG', 'false') === 'true',
          };
        }

        const host = config.get<string>('DB_HOST');
        const port = parseInt(config.get<string>('DB_PORT') ?? '5432', 10);
        const username = config.get<string>('DB_USERNAME');
        const password = config.get<string>('DB_PASSWORD');
        const database = config.get<string>('DB_DATABASE');

        if (!host || !username || !password || !database) {
          throw new Error(
            'Database connection is required. Set DATABASE_URL or DB_HOST/DB_PORT/DB_USERNAME/DB_PASSWORD/DB_DATABASE in rean-ot-backend/.env.',
          );
        }

        return {
          type: 'postgres' as const,
          host,
          port,
          username,
          password,
          database,
          autoLoadEntities: true,
          synchronize: config.get('TYPEORM_SYNC', 'false') === 'true',
          logging: config.get('TYPEORM_LOG', 'false') === 'true',
        };
      },
    }),
    InfraModule,
    // HealthModule,
    forwardRef(() => AuthModule),
    forwardRef(() => UsersModule),
    CoursesModule,
    EnrollmentsModule,
    CartModule,
    AdminModule,
    TeachersModule,
    SeedModule,
    // MessagingModule,
    // AdminModule,
    RequestsModule,
    PaymentsModule,
  ],
})
export class AppModule {}
