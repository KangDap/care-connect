import { fail, ok } from '@/lib/api-response';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { headers } from 'next/headers';

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return fail('UNAUTHORIZED', 'Silakan login terlebih dahulu', 401);
    }

    const counts = await prisma.report.groupBy({
      by: ['status'],
      where: session.user.role === 'ADMIN' ? {} : { userId: session.user.id },
      _count: { id: true },
    });

    const summary = { PENDING: 0, REVIEWED: 0, RESOLVED: 0, REJECTED: 0 };
    for (const item of counts) {
      summary[item.status] = item._count.id;
    }

    return ok(summary);
  } catch (error) {
    console.error('REPORT SUMMARY ROUTE ERROR:', error);
    return fail('INTERNAL_SERVER_ERROR', 'Internal server error', 500);
  }
}
