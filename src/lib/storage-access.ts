import { prisma } from '@/lib/prisma';
import { parseStorageKey } from '@/lib/storage';

type Reader = { id: string; role?: string | null };
/** A key alone is never authorization: require its live DB association. */
export async function canReadStoredFile(
  key: string,
  user: Reader,
): Promise<boolean> {
  const prefix = parseStorageKey(key);
  if (!prefix) return false;
  const url = `/api/files/${key}`;
  const admin = user.role === 'ADMIN';
  if (prefix === 'reports-evidence') {
    const evidence = await prisma.reportEvidence.findFirst({
      where: { fileUrl: url },
      select: { report: { select: { userId: true } } },
    });
    return !!evidence && (admin || evidence.report.userId === user.id);
  }
  if (
    prefix === 'consultation-files' ||
    prefix === 'consultations-chat-files'
  ) {
    const select = { userId: true, psychologistId: true } as const;
    const consultation =
      prefix === 'consultation-files'
        ? await prisma.consultation.findFirst({
            where: { attachmentUrl: url },
            select,
          })
        : (
            await prisma.consultationChat.findFirst({
              where: { mediaUrl: url },
              select: { consultation: { select } },
            })
          )?.consultation;
    return (
      !!consultation &&
      (consultation.userId === user.id ||
        consultation.psychologistId === user.id)
    );
  }
  const select = {
    type: true,
    members: { where: { userId: user.id }, select: { role: true } },
  } as const;
  const channel =
    prefix === 'community-chat-profile'
      ? await prisma.channel.findFirst({ where: { coverUrl: url }, select })
      : (
          await prisma.chat.findFirst({
            where: { mediaUrl: url },
            select: { channel: { select } },
          })
        )?.channel;
  if (!channel) return false;
  if (admin) return true;
  const membership = channel.members[0];
  if (membership?.role === 'BANNED') return false;
  return (
    !!membership ||
    (prefix === 'community-chat-profile' && channel.type === 'PUBLIC')
  );
}
