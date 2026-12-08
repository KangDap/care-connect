import { ApiError } from '@/lib/error';
import { ConsultationChatSchema } from '@/modules/consultation-chat/consultation-chat.schema';
import { describe, expect, it } from 'vitest';

describe('ConsultationChatSchema.validateSendMessageInput', () => {
  it('ConsultationChatSchema.validateSendMessageInput', async () => {
    // 'accepts valid text message and coerces fields'
    await (async () => {
      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: '12',
        content: 'Halo dok, saya ingin konsultasi.',
        isAnonymous: 'true',
        replyToId: '3',
      });

      expect(result).toMatchObject({
        consultationId: 12,
        content: 'Halo dok, saya ingin konsultasi.',
        isAnonymous: true,
        replyToId: 3,
      });
    })();

    // 'accepts file-only message with valid media'
    await (async () => {
      const media = new File(['pdf'], 'dokumen.pdf', {
        type: 'application/pdf',
      });

      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: '',
        media,
      });

      expect(result).toMatchObject({
        consultationId: 1,
        content: '',
        isAnonymous: false,
        media,
      });
    })();

    // 'accepts empty content because frontend prevents empty submit'
    await (async () => {
      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: '',
        media: undefined,
      });

      expect(result).toMatchObject({
        consultationId: 1,
        content: '',
        isAnonymous: false,
      });
    })();

    // 'rejects invalid consultationId'
    await (async () => {
      expect(() =>
        ConsultationChatSchema.validateSendMessageInput({
          consultationId: 'abc',
          content: 'Halo',
        }),
      ).toThrow(ApiError);
    })();

    // 'rejects invalid media file'
    await (async () => {
      const unsupportedMedia = new File(['x'], 'virus.exe', {
        type: 'application/x-msdownload',
      });

      expect(() =>
        ConsultationChatSchema.validateSendMessageInput({
          consultationId: 1,
          content: '',
          media: unsupportedMedia,
        }),
      ).toThrow(/Only JPG, PNG, and PDF/);

      const oversizedMedia = new File(
        [new Uint8Array(10 * 1024 * 1024 + 1)],
        'besar.png',
        {
          type: 'image/png',
        },
      );

      expect(() =>
        ConsultationChatSchema.validateSendMessageInput({
          consultationId: 1,
          content: '',
          media: oversizedMedia,
        }),
      ).toThrow(/under 10MB/);
    })();

    // 'accepts nullable replyToId and coerces string replyToId'
    await (async () => {
      const nullReply = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: 'Pesan baru',
        replyToId: null,
      });

      expect(nullReply.replyToId).toBeNull();

      const stringReply = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: 'Ini balasan pesan.',
        replyToId: '5',
      });

      expect(stringReply.replyToId).toBe(5);
    })();
  });
});

describe('ConsultationChatSchema.validateQueryInput', () => {
  it('ConsultationChatSchema.validateQueryInput', async () => {
    // 'coerces consultationId query to number'
    await (async () => {
      const result = ConsultationChatSchema.validateQueryInput({
        consultationId: '7',
      });

      expect(result).toEqual({
        consultationId: 7,
      });
    })();

    // 'rejects invalid query consultationId'
    await (async () => {
      expect(() =>
        ConsultationChatSchema.validateQueryInput({
          consultationId: 'abc',
        }),
      ).toThrow(/Invalid query parameters/);
    })();
  });
});
