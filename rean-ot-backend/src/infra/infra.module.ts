// rean-ot-backend/src/infra/infra.module.ts
import { Global, Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { MinioInfraService } from './minio-infra.service';
import { StorageController } from './storage.controller';
import { ResendInfraService } from './resend-infra.service';
import { AlertService } from './alert.service';
import { StorageCleanupService } from './storage-cleanup.service';
import { TurnstileService } from './turnstile.service';

@Global()
@Module({
  imports: [ConfigModule, forwardRef(() => AuthModule)],
  controllers: [StorageController],
  providers: [
    MinioInfraService,
    ResendInfraService,
    AlertService,
    StorageCleanupService,
    TurnstileService,
  ],
  exports: [
    MinioInfraService,
    ResendInfraService,
    AlertService,
    TurnstileService,
  ],
})
export class InfraModule {}
