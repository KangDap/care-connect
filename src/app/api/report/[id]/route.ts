import { fail, ok } from '@/lib/api-response';
import { auth } from '@/lib/auth/auth';
import { ApiError } from '@/lib/error';
import { prisma } from '@/lib/prisma';
import { headers } from 'next/headers';

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);

    if (!Number.isInteger(id) || id <= 0) {
      return fail('BAD_REQUEST', 'id must be a positive integer', 400);
    }

    const report = await prisma.report.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        category: true,
        province: true,
        city: true,
        district: true,
        status: true,
        incidentDate: true,
        description: true,
        isPublic: true,
        isAnonymous: true,
        user: {
          select: {
            name: true,
          },
        },
        evidences: {
          select: {
            id: true,
            fileUrl: true,
            mimeType: true,
          },
        },
      },
    });

    if (!report) {
      return fail('NOT_FOUND', 'Report not found', 404);
    }

    return ok({
      ...report,
      coverImage:
        report.evidences.find((e) => e.mimeType?.startsWith('image/')) ?? null,

      images: report.evidences.filter((e) => e.mimeType?.startsWith('image/')),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return fail(error.code, error.message, error.status, error.details);
    }

    console.error('REPORT GET ROUTE ERROR:', error);
    return fail('INTERNAL_SERVER_ERROR', 'Internal server error', 500);
  }
}

export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return fail('UNAUTHORIZED', 'Silakan login terlebih dahulu', 401);
    }

    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return fail('BAD_REQUEST', 'id harus bilangan bulat positif', 400);
    }

    const report = await prisma.report.findUnique({ where: { id } });
    if (!report) {
      return fail('NOT_FOUND', 'Laporan tidak ditemukan', 404);
    }

    if (report.userId !== session.user.id && session.user.role !== 'ADMIN') {
      return fail(
        'FORBIDDEN',
        'Hanya pemilik atau admin yang boleh mengubah laporan',
        403,
      );
    }

    const body = await req.json();
    const title = body?.title;
    const description = body?.description;

    if (
      typeof title !== 'string' ||
      title.trim().length < 5 ||
      title.trim().length > 255
    ) {
      return fail(
        'BAD_REQUEST',
        'title harus berisi 5 sampai 255 karakter',
        400,
      );
    }

    if (
      typeof description !== 'string' ||
      description.trim().length < 20 ||
      description.trim().length > 2000
    ) {
      return fail(
        'BAD_REQUEST',
        'description harus berisi 20 sampai 2000 karakter',
        400,
      );
    }

    const updated = await prisma.report.update({
      where: { id },
      data: { title: title.trim(), description: description.trim() },
      select: { id: true, title: true, description: true, updatedAt: true },
    });

    return ok(updated);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return fail('BAD_REQUEST', 'Body harus berupa JSON yang valid', 400);
    }
    console.error('REPORT PATCH ROUTE ERROR:', error);
    return fail('INTERNAL_SERVER_ERROR', 'Internal server error', 500);
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return fail('UNAUTHORIZED', 'Silakan login terlebih dahulu', 401);
    }

    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return fail('BAD_REQUEST', 'id harus bilangan bulat positif', 400);
    }

    const report = await prisma.report.findUnique({ where: { id } });
    if (!report) {
      return fail('NOT_FOUND', 'Laporan tidak ditemukan', 404);
    }

    if (report.userId !== session.user.id && session.user.role !== 'ADMIN') {
      return fail(
        'FORBIDDEN',
        'Hanya pemilik atau admin yang boleh menghapus laporan',
        403,
      );
    }

    await prisma.report.delete({ where: { id } });
    return ok({ id, message: 'Laporan berhasil dihapus' });
  } catch (error) {
    console.error('REPORT DELETE ROUTE ERROR:', error);
    return fail('INTERNAL_SERVER_ERROR', 'Internal server error', 500);
  }
}
