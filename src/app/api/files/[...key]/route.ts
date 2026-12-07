import { auth } from '@/lib/auth/auth';
import { ApiError } from '@/lib/error';
import { parseStorageKey, readStoredObject } from '@/lib/storage';
import { canReadStoredFile } from '@/lib/storage-access';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const privateHeaders = {
  'Cache-Control': 'private, no-store',
  Vary: 'Cookie',
  'X-Content-Type-Options': 'nosniff',
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ key: string[] }> },
) {
  try {
    const key = (await params).key.join('/');
    if (!parseStorageKey(key))
      return Response.json(
        { error: 'File not found' },
        { status: 404, headers: privateHeaders },
      );
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user)
      return Response.json(
        { error: 'Unauthorized' },
        { status: 401, headers: privateHeaders },
      );
    if (!(await canReadStoredFile(key, session.user)))
      return Response.json(
        { error: 'File not found' },
        { status: 404, headers: privateHeaders },
      );
    const object = await readStoredObject(key);
    const filename = key.split('/').pop()!;
    const headers = new Headers(privateHeaders);
    headers.set('Content-Type', object.contentType);
    headers.set(
      'Content-Disposition',
      `${object.contentType.startsWith('image/') ? 'inline' : 'attachment'}; filename="${filename}"`,
    );
    if (object.contentLength !== undefined)
      headers.set('Content-Length', String(object.contentLength));
    return new Response(object.body, { headers });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500;
    return Response.json(
      { error: status === 404 ? 'File not found' : 'Unable to read file' },
      { status, headers: privateHeaders },
    );
  }
}
