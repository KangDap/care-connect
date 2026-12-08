// @vitest-environment node
import { readStoredObject, uploadFile } from '@/lib/storage';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ send: vi.fn(), client: vi.fn() }));
vi.mock('@aws-sdk/client-s3', () => ({
  S3Client: class {
    constructor(config: unknown) {
      mocks.client(config);
    }
    send = mocks.send;
    destroy() {}
  },
  PutObjectCommand: class {
    constructor(public input: unknown) {}
  },
  GetObjectCommand: class {
    constructor(public input: unknown) {}
  },
}));
vi.mock('@/lib/supabase', () => ({ getSupabaseClient: () => null }));
beforeEach(() => {
  vi.clearAllMocks();
  for (const [key, value] of Object.entries({
    FILESYSTEM_DISK: 's3',
    AWS_ENDPOINT: 'https://storage.example.test',
    AWS_DEFAULT_REGION: 'example',
    AWS_BUCKET: 'example-staging',
    AWS_ACCESS_KEY_ID: 'test-key',
    AWS_SECRET_ACCESS_KEY: 'test-secret',
    AWS_USE_PATH_STYLE_ENDPOINT: 'true',
  }))
    vi.stubEnv(key, value);
  mocks.send.mockResolvedValue({});
});
afterEach(() => vi.unstubAllEnvs());
describe('storage adapter', () => {
  it('uploads into the configured single bucket using the feature prefix and returns a stable application URL', async () => {
    const file = new File(
      [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])],
      'photo.png',
      { type: 'image/png' },
    );
    const url = await uploadFile('community-chat-files', file);
    expect(url).toMatch(
      /^\/api\/files\/community-chat-files\/[a-f0-9-]+\.png$/,
    );
    expect(mocks.send.mock.calls[0][0].input).toMatchObject({
      Bucket: 'example-staging',
      Key: url.replace('/api/files/', ''),
      ContentType: 'image/png',
    });
    expect(mocks.client).toHaveBeenCalledWith(
      expect.objectContaining({
        forcePathStyle: true,
        endpoint: 'https://storage.example.test',
      }),
    );
  });
  it('fails instead of silently dropping a file when configuration is missing', async () => {
    vi.stubEnv('AWS_BUCKET', '');
    await expect(
      uploadFile(
        'community-chat-files',
        new File(['x'], 'x.png', { type: 'image/png' }),
      ),
    ).rejects.toMatchObject({ code: 'STORAGE_ERROR' });
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it('rejects active content and files over 10 MiB before uploading', async () => {
    await expect(
      uploadFile(
        'community-chat-profile',
        new File(['<svg/>'], 'x.svg', { type: 'image/svg+xml' }),
      ),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      uploadFile(
        'community-chat-files',
        new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'x.png', {
          type: 'image/png',
        }),
      ),
    ).rejects.toMatchObject({ status: 400 });
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it('rejects arbitrary keys and path traversal', async () => {
    await expect(readStoredObject('../other/secret')).rejects.toMatchObject({
      status: 404,
    });
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it('never falls back to Supabase when s3 upload fails', async () => {
    mocks.send.mockRejectedValue(
      new Error('upstream details must stay private'),
    );
    await expect(
      uploadFile(
        'community-chat-files',
        new File(['x'], 'x.png', { type: 'image/png' }),
      ),
    ).rejects.toMatchObject({
      code: 'STORAGE_ERROR',
      message: 'File upload failed',
    });
  });
});

describe('object streaming', () => {
  it('reads the configured bucket and releases a complete private response', async () => {
    mocks.send.mockResolvedValueOnce({
      ContentLength: 3,
      Body: {
        transformToWebStream: () =>
          new ReadableStream({
            start(controller) {
              controller.enqueue(new Uint8Array([1, 2, 3]));
              controller.close();
            },
          }),
      },
    });
    const object = await readStoredObject(
      'community-chat-files/11111111-1111-4111-8111-111111111111.png',
    );
    expect(object.contentType).toBe('image/png');
    expect((await new Response(object.body).arrayBuffer()).byteLength).toBe(3);
    expect(mocks.send.mock.calls[0][0].input).toMatchObject({
      Bucket: 'example-staging',
    });
  });
});
