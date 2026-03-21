/**
 * Cloudflare R2 / S3 Client configuration
 */

import { S3Client } from '@aws-sdk/client-s3';

/**
 * Get R2 endpoint from environment variables
 * R2_ENDPOINT が設定されていない場合は R2_ACCOUNT_ID から生成
 */
function getR2Endpoint(): string {
  const endpoint = process.env.R2_ENDPOINT;
  if (endpoint) {
    return endpoint;
  }

  // R2_ENDPOINT が設定されていない場合は、R2_ACCOUNT_ID から生成
  const accountId = process.env.R2_ACCOUNT_ID;
  if (!accountId) {
    throw new Error('R2_ACCOUNT_ID or R2_ENDPOINT environment variable is not set');
  }

  // Cloudflare R2 の標準エンドポイント形式
  return `https://${accountId}.r2.cloudflarestorage.com`;
}

/**
 * Create and configure R2/S3 client
 */
export function createR2Client(): S3Client {
  const endpoint = getR2Endpoint();

  return new S3Client({
    region: 'auto',
    endpoint,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
    },
  });
}

/**
 * Get R2 bucket name from environment variables
 */
export function getR2BucketName(): string {
  const bucketName = process.env.R2_BUCKET_NAME;
  if (!bucketName) {
    throw new Error('R2_BUCKET_NAME environment variable is not set');
  }
  return bucketName;
}

/**
 * Singleton R2 client instance
 */
let r2ClientInstance: S3Client | null = null;

export function getR2Client(): S3Client {
  if (!r2ClientInstance) {
    r2ClientInstance = createR2Client();
  }
  return r2ClientInstance;
}
