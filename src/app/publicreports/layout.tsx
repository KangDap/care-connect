import { auth } from '@/lib/auth/auth';
import { canViewPublicReports } from '@/lib/auth/public-reports-access';
import { prisma } from '@/lib/prisma';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import React from 'react';

export const dynamic = 'force-dynamic';

// Guards /publicreports and /publicreports/[id]: only admins and
// psychologists. The role is read from the database, like the dashboard
// layouts, so a stale session cannot keep access.
export default async function PublicReportsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let session = null;
  try {
    session = await auth.api.getSession({ headers: await headers() });
  } catch (e) {
    const err = e as { message?: string; digest?: string };
    if (
      err?.message?.includes('Dynamic server usage') ||
      err?.digest === 'DYNAMIC_SERVER_USAGE'
    ) {
      throw e;
    }
    console.error('Failed to get session (public reports layout):', e);
  }

  if (!session?.user) {
    redirect('/login');
  }

  let user = null;
  try {
    user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });
  } catch (e) {
    console.error('Failed to fetch user role (public reports layout):', e);
  }

  if (!canViewPublicReports(user?.role)) {
    redirect('/');
  }

  return <>{children}</>;
}
