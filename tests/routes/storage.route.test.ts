// @vitest-environment node
import { GET } from '@/app/api/files/[...key]/route';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  allowed: vi.fn(),
  read: vi.fn(),
}));
vi.mock('@/lib/auth/auth', () => ({
  auth: { api: { getSession: mocks.session } },
}));
vi.mock('@/lib/storage-access', () => ({ canReadStoredFile: mocks.allowed }));
vi.mock('@/lib/storage', async (original) => ({
  ...(await original<typeof import('@/lib/storage')>()),
  readStoredObject: mocks.read,
}));
const key = [
  'community-chat-files',
  '11111111-1111-4111-8111-111111111111.png',
];
function request() {
  return GET(
    new Request('https://app.example.test/api/files/' + key.join('/')),
    { params: Promise.resolve({ key }) },
  );
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.session.mockResolvedValue({ user: { id: 'member', role: 'USER' } });
  mocks.allowed.mockResolvedValue(true);
});
describe('private file download route', () => {
  it('does not read any object for an unauthenticated caller', async () => {
    mocks.session.mockResolvedValue(null);
    expect((await request()).status).toBe(401);
    expect(mocks.read).not.toHaveBeenCalled();
  });
  it('does not read any object when database access is denied', async () => {
    mocks.allowed.mockResolvedValue(false);
    const response = await request();
    expect(response.status).toBe(404);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(mocks.read).not.toHaveBeenCalled();
  });
  it('streams allowed files with private caching and nosniff headers', async () => {
    mocks.read.mockResolvedValue({
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('image'));
          controller.close();
        },
      }),
      contentType: 'image/png',
      contentLength: 5,
    });
    const response = await request();
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('vary')).toBe('Cookie');
    expect(await response.text()).toBe('image');
  });
});
