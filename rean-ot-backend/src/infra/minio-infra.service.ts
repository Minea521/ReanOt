import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { 
  S3Client, 
  GetObjectCommand, 
  PutObjectCommand, 
  HeadBucketCommand, 
  CreateBucketCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Readable } from 'stream';

@Injectable()
export class MinioInfraService implements OnModuleInit {
  private readonly log = new Logger(MinioInfraService.name);
  private s3Client: S3Client;
  private externalS3Client: S3Client;
  private readonly bucket: string;

  constructor(private readonly config: ConfigService) {
    this.bucket = this.config.get<string>('MINIO_BUCKET', 'reanot-uploads');
    
    // Shared configurations (DRY)
    const commonConfig = {
      forcePathStyle: true, 
      region: this.config.get<string>('MINIO_REGION', 'us-east-1'),
      credentials: {
        accessKeyId: this.config.get<string>('MINIO_ROOT_USER', 'minioadmin'),
        secretAccessKey: this.config.get<string>('MINIO_ROOT_PASSWORD', 'minioadmin123'),
      },
    };

    // Internal client — Uses Docker hostname for container-to-container talk
    this.s3Client = new S3Client({
      ...commonConfig,
      endpoint: this.config.get<string>('MINIO_ENDPOINT', 'http://reanot-minio-dev:9000'),
      responseChecksumValidation: 'WHEN_REQUIRED',
    });

    // Public client — signs URLs with external/localhost endpoint for browser access
    this.externalS3Client = new S3Client({
      ...commonConfig,
      endpoint: this.config.get<string>('MINIO_PUBLIC_URL', 'http://localhost:9000'),
    });
  }

  async onModuleInit() {
    this.log.log('Connecting to MinIO storage cluster engine...');
    try {
      await this.s3Client.send(new HeadBucketCommand({ Bucket: this.bucket }));
      this.log.log(`MinIO Bucket "${this.bucket}" found and ready.`);
    } catch (error: any) {
      if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        this.log.warn(`Bucket "${this.bucket}" does not exist. Auto-creating...`);
        await this.s3Client.send(new CreateBucketCommand({ Bucket: this.bucket }));
        this.log.log(`MinIO Bucket "${this.bucket}" created successfully.`);
      } else {
        this.log.error(`Failed to connect to MinIO instance: ${error.message}`);
      }
    }
  }

  getBucket(): string {
    return this.bucket;
  }

  /**
   * Uses external client — URL signed for browser access.
   * With `contentLength`, the size is part of the signature: the upload is rejected unless the
   * browser sends exactly that many bytes (so a small allowed size can't be swapped for a huge file).
   */
  async getPresignedPutUrl(key: string, contentType: string, expiresIn = 3600, contentLength?: number): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
      ContentLength: contentLength,
    });
    return getSignedUrl(this.externalS3Client, command, { expiresIn });
  }

  /** Signed URL for a profile picture, only for keys under avatars/ (never course or other files). */
  async getAvatarUrl(key: string | null | undefined, expiresIn = 3600): Promise<string | undefined> {
    if (!key || !key.startsWith('avatars/')) return undefined;
    try {
      return await this.getPresignedGetUrl(key, expiresIn);
    } catch (err) {
      this.log.warn(`Could not sign avatar ${key}: ${err instanceof Error ? err.message : err}`);
      return undefined;
    }
  }

  /** Deletes one object. Never throws: storage cleanup must not break the request that triggered it. */
  async deleteObject(key: string | null | undefined): Promise<void> {
    if (!key?.trim()) return;
    try {
      await this.s3Client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
    } catch (err) {
      this.log.warn(`Failed to delete ${key}: ${err instanceof Error ? err.message : err}`);
    }
  }

  /**
   * Deletes every object under a folder-like prefix, e.g. "courses/<id>/". Returns how many were deleted.
   * Refuses short or non-folder prefixes so a bug can never wipe the whole bucket. Never throws.
   */
  async deletePrefix(prefix: string): Promise<number> {
    if (!prefix.endsWith('/') || prefix.split('/').filter(Boolean).length < 2) {
      this.log.error(`Refusing to delete unsafe prefix "${prefix}"`);
      return 0;
    }
    let deleted = 0;
    try {
      for await (const page of this.listPages(prefix)) {
        if (!page.length) continue;
        await this.s3Client.send(
          new DeleteObjectsCommand({
            Bucket: this.bucket,
            Delete: { Objects: page.map((o) => ({ Key: o.key })), Quiet: true },
          }),
        );
        deleted += page.length;
      }
    } catch (err) {
      this.log.warn(`Failed to delete prefix ${prefix}: ${err instanceof Error ? err.message : err}`);
    }
    return deleted;
  }

  /** Every object (optionally under a prefix), in pages of up to 1000. */
  async *listPages(prefix?: string): AsyncGenerator<{ key: string; size: number; lastModified?: Date }[]> {
    let token: string | undefined;
    do {
      const res = await this.s3Client.send(
        new ListObjectsV2Command({ Bucket: this.bucket, Prefix: prefix, ContinuationToken: token }),
      );
      yield (res.Contents ?? [])
        .filter((o) => o.Key)
        .map((o) => ({ key: o.Key!, size: o.Size ?? 0, lastModified: o.LastModified }));
      token = res.IsTruncated ? res.NextContinuationToken : undefined;
    } while (token);
  }

  // Uses external client — URL signed for browser access
  async getPresignedGetUrl(key: string, expiresIn = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });
    return getSignedUrl(this.externalS3Client, command, { expiresIn });
  }

  // Uses internal client — backend uploads directly to MinIO
  async putObjectBuffer(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  // Uses internal client — backend reads metadata directly
  async headObject(key: string): Promise<{ contentLength?: number; contentType?: string; etag?: string }> {
    const res = await this.s3Client.send(
      new HeadObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
    return {
      contentLength: res.ContentLength,
      contentType: res.ContentType,
      etag: res.ETag,
    };
  }

  // Uses internal client — backend streams directly, returns full metadata
  async getObjectStream(key: string, range?: string): Promise<{
    Body: Readable;
    ContentType?: string;
    ContentLength?: number;
    ContentRange?: string;
    ETag?: string;
  }> {
    const res = await this.s3Client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Range: range,
      }),
    );
    return {
      Body: res.Body as Readable,
      ContentType: res.ContentType,
      ContentLength: res.ContentLength,
      ContentRange: res.ContentRange,
      ETag: res.ETag,
    };
  }
}