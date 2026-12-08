// @vitest-environment node
import { canReadStoredFile } from '@/lib/storage-access';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  reportEvidence: { findFirst: vi.fn() },
  consultation: { findFirst: vi.fn() },
  consultationChat: { findFirst: vi.fn() },
  chat: { findFirst: vi.fn() },
  channel: { findFirst: vi.fn() },
}));
vi.mock('@/lib/prisma', () => ({ prisma: db }));
const file = '11111111-1111-4111-8111-111111111111.png';
beforeEach(() => {
  for (const model of Object.values(db)) model.findFirst.mockReset();
});
describe('private file access', () => {
  it('allows evidence only to its owner or an admin, even if the report is public', async () => {
    db.reportEvidence.findFirst.mockResolvedValue({
      report: { userId: 'owner' },
    });
    expect(
      await canReadStoredFile(`reports-evidence/${file}`, {
        id: 'owner',
        role: 'USER',
      }),
    ).toBe(true);
    expect(
      await canReadStoredFile(`reports-evidence/${file}`, {
        id: 'other',
        role: 'USER',
      }),
    ).toBe(false);
    expect(
      await canReadStoredFile(`reports-evidence/${file}`, {
        id: 'admin',
        role: 'ADMIN',
      }),
    ).toBe(true);
  });
  it('does not allow an unrelated psychologist to read consultation attachments', async () => {
    db.consultation.findFirst.mockResolvedValue({
      userId: 'patient',
      psychologistId: 'assigned',
    });
    expect(
      await canReadStoredFile(`consultation-files/${file}`, {
        id: 'assigned',
        role: 'PSYCHOLOGIST',
      }),
    ).toBe(true);
    expect(
      await canReadStoredFile(`consultation-files/${file}`, {
        id: 'other',
        role: 'PSYCHOLOGIST',
      }),
    ).toBe(false);
  });
  it('rejects banned and non-member access to chat media', async () => {
    db.chat.findFirst.mockResolvedValue({
      channel: { members: [{ role: 'BANNED' }] },
    });
    expect(
      await canReadStoredFile(`community-chat-files/${file}`, {
        id: 'banned',
        role: 'USER',
      }),
    ).toBe(false);
    db.chat.findFirst.mockResolvedValue({ channel: { members: [] } });
    expect(
      await canReadStoredFile(`community-chat-files/${file}`, {
        id: 'outsider',
        role: 'USER',
      }),
    ).toBe(false);
    db.chat.findFirst.mockResolvedValue({
      channel: { members: [{ role: 'MEMBER' }] },
    });
    expect(
      await canReadStoredFile(`community-chat-files/${file}`, {
        id: 'member',
        role: 'USER',
      }),
    ).toBe(true);
  });
  it('does not grant access to an object without a database association', async () => {
    db.reportEvidence.findFirst.mockResolvedValue(null);
    expect(
      await canReadStoredFile(`reports-evidence/${file}`, {
        id: 'admin',
        role: 'ADMIN',
      }),
    ).toBe(false);
  });
});

describe('channel cover policy', () => {
  it('allows logged-in public covers but denies banned users and private non-members', async () => {
    const key = `community-chat-profile/${file}`;
    db.channel.findFirst.mockResolvedValue({ type: 'PUBLIC', members: [] });
    expect(await canReadStoredFile(key, { id: 'viewer', role: 'USER' })).toBe(
      true,
    );
    db.channel.findFirst.mockResolvedValue({ type: 'PRIVATE', members: [] });
    expect(await canReadStoredFile(key, { id: 'viewer', role: 'USER' })).toBe(
      false,
    );
    db.channel.findFirst.mockResolvedValue({
      type: 'PUBLIC',
      members: [{ role: 'BANNED' }],
    });
    expect(await canReadStoredFile(key, { id: 'viewer', role: 'USER' })).toBe(
      false,
    );
  });
  it('keeps consultation chat attachments limited to the patient or assigned psychologist', async () => {
    const key = `consultations-chat-files/${file}`;
    db.consultationChat.findFirst.mockResolvedValue({
      consultation: { userId: 'patient', psychologistId: 'assigned' },
    });
    expect(await canReadStoredFile(key, { id: 'patient', role: 'USER' })).toBe(
      true,
    );
    expect(
      await canReadStoredFile(key, { id: 'unrelated-admin', role: 'ADMIN' }),
    ).toBe(false);
  });
});
