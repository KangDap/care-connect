import { ApiError, Errors } from '@/lib/error';
import { getSupabaseClient } from '@/lib/supabase';
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { randomUUID } from 'node:crypto';

export const storagePrefixes = [
  'community-chat-profile',
  'community-chat-files',
  'reports-evidence',
  'consultations-chat-files',
  'consultation-files',
] as const;
export type StoragePrefix = (typeof storagePrefixes)[number];
const extensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
};
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export function parseStorageKey(key: string): StoragePrefix | null {
  const [prefix, name, ...rest] = key.split('/');
  if (
    rest.length ||
    !storagePrefixes.includes(prefix as StoragePrefix) ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.(jpg|png|webp|gif|pdf)$/.test(
      name || '',
    )
  )
    return null;
  return prefix as StoragePrefix;
}

function s3Storage() {
  const endpoint = process.env.AWS_ENDPOINT;
  const region = process.env.AWS_DEFAULT_REGION;
  const bucket = process.env.AWS_BUCKET;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  if (!endpoint || !region || !bucket || !accessKeyId || !secretAccessKey)
    throw Errors.storage('Object storage configuration is incomplete');
  const parsed = new URL(endpoint);
  if (
    !['http:', 'https:'].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password
  )
    throw Errors.storage('Invalid object storage endpoint');
  const client = new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: process.env.AWS_USE_PATH_STYLE_ENDPOINT === 'true',
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    maxAttempts: 2,
    requestHandler: { connectionTimeout: 5000, requestTimeout: 15000 },
  });
  return { client, bucket };
}

function reportStorageFailure(operation: string, error: unknown) {
  const name = error instanceof Error ? error.name : '';
  const category = [
    'AccessDenied',
    'NoSuchBucket',
    'NoSuchKey',
    'TimeoutError',
    'CredentialsProviderError',
  ].includes(name)
    ? name
    : 'StorageError';
  // Never log credentials, signed URLs, request bodies or SDK error metadata.
  console.error('[storage-failed]', { operation, category });
}

/** S3 returns a permanent application URL; Supabase preserves its existing URLs. */
export async function uploadFile(
  prefix: StoragePrefix,
  file: File,
): Promise<string> {
  if (!storagePrefixes.includes(prefix))
    throw Errors.badRequest('Invalid file category');
  const disk = process.env.FILESYSTEM_DISK || 'supabase';
  if (!['s3', 'supabase'].includes(disk))
    throw Errors.storage('Unsupported storage driver');
  const extension = Object.hasOwn(extensions, file.type)
    ? extensions[file.type]
    : undefined;
  const imageOnly = prefix === 'community-chat-profile';
  const restricted = [
    'reports-evidence',
    'consultations-chat-files',
    'consultation-files',
  ].includes(prefix);
  if (
    !file.size ||
    file.size > MAX_UPLOAD_BYTES ||
    !extension ||
    (imageOnly && extension === 'pdf') ||
    (restricted && !['png', 'jpg', 'pdf'].includes(extension))
  )
    throw Errors.badRequest(
      'File must be at most 10 MiB and have a supported image/PDF type',
    );
  const name = `${randomUUID()}.${extension}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length !== file.size || bytes.length > MAX_UPLOAD_BYTES)
    throw Errors.badRequest('Invalid file size');
  if (disk === 's3') {
    const { client, bucket } = s3Storage();
    try {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: `${prefix}/${name}`,
          Body: bytes,
          ContentType: file.type,
        }),
      );
    } catch (error) {
      reportStorageFailure('upload', error);
      throw Errors.storage('File upload failed');
    } finally {
      client.destroy();
    }
    return `/api/files/${prefix}/${name}`;
  }
  const supabase = getSupabaseClient();
  if (!supabase)
    throw Errors.storage('Object storage configuration is incomplete');
  const { error } = await supabase.storage
    .from(prefix)
    .upload(name, bytes, { contentType: file.type });
  if (error) throw Errors.storage('File upload failed');
  return supabase.storage.from(prefix).getPublicUrl(name).data.publicUrl;
}

export async function readStoredObject(key: string) {
  if (!parseStorageKey(key)) throw Errors.notFound('File not found');
  if (process.env.FILESYSTEM_DISK !== 's3')
    throw Errors.notFound('File not found');
  const { client, bucket } = s3Storage();
  try {
    const result = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: key }),
    );
    if (!result.Body) {
      client.destroy();
      throw Errors.notFound('File not found');
    }
    // The response stream owns the HTTP connection until consumed/cancelled.
    const source = result.Body.transformToWebStream();
    const reader = source.getReader();
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const item = await reader.read();
          if (item.done) {
            client.destroy();
            controller.close();
          } else controller.enqueue(item.value);
        } catch (error) {
          client.destroy();
          controller.error(error);
        }
      },
      async cancel(reason) {
        try {
          await reader.cancel(reason);
        } finally {
          client.destroy();
        }
      },
    });
    const extension = key.split('.').pop();
    const contentType =
      Object.entries(extensions).find(
        ([, value]) => value === extension,
      )?.[0] || 'application/octet-stream';
    return { body, contentType, contentLength: result.ContentLength };
  } catch (error) {
    client.destroy();
    if (error instanceof ApiError) throw error;
    if (
      error instanceof Error &&
      ['NoSuchKey', 'NotFound'].includes(error.name)
    )
      throw Errors.notFound('File not found');
    reportStorageFailure('download', error);
    throw Errors.storage('File download failed');
  }
}
