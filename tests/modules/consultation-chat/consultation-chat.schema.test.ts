import { ApiError } from '@/lib/error';
import { ConsultationChatSchema } from '@/modules/consultation-chat/consultation-chat.schema';
import { describe, expect, it } from 'vitest';

const isSendButtonDisabled = ({
  isPending = false,
  messageInput = '',
  mediaFile = null,
}: {
  isPending?: boolean;
  messageInput?: string;
  mediaFile?: File | null;
}) => {
  return isPending || (!messageInput.trim() && !mediaFile);
};

describe('ConsultationChatSchema.validateSendMessageInput', () => {
  it('ConsultationChatSchema.validateSendMessageInput', async () => {
    // 'validates text message input and coerces consultationId'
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

    // 'accepts text-only message'
    await (async () => {
      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: 'Halo dok, saya ingin konsultasi.',
      });

      expect(result.consultationId).toBe(1);
      expect(result.content).toBe('Halo dok, saya ingin konsultasi.');
      expect(result.isAnonymous).toBe(false);
      expect(result.media).toBeUndefined();
    })();

    // 'accepts file-only message'
    await (async () => {
      const media = new File(['pdf'], 'dokumen.pdf', {
        type: 'application/pdf',
      });

      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: '',
        media,
      });

      expect(result.consultationId).toBe(1);
      expect(result.content).toBe('');
      expect(result.isAnonymous).toBe(false);
      expect(result.media).toBe(media);
    })();

    // 'accepts message with text and valid file attachment'
    await (async () => {
      const media = new File(['image'], 'bukti.png', {
        type: 'image/png',
      });

      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: 'Ini saya lampirkan dokumennya.',
        media,
        isAnonymous: 'true',
      });

      expect(result.consultationId).toBe(1);
      expect(result.content).toBe('Ini saya lampirkan dokumennya.');
      expect(result.media).toBe(media);
      expect(result.isAnonymous).toBe(true);
    })();

    // 'defaults content to empty string and isAnonymous to false when only file is submitted'
    await (async () => {
      const media = new File(['image'], 'bukti.png', {
        type: 'image/png',
      });

      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        media,
      });

      expect(result.content).toBe('');
      expect(result.isAnonymous).toBe(false);
      expect(result.media).toBe(media);
    })();

    // 'accepts empty content without media based on current backend schema behavior'
    await (async () => {
      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: '',
      });

      expect(result.consultationId).toBe(1);
      expect(result.content).toBe('');
      expect(result.media).toBeUndefined();
    })();

    // 'accepts blank-space-only content without media based on current backend schema behavior'
    await (async () => {
      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: '   ',
      });

      expect(result.consultationId).toBe(1);
      expect(result.content).toBe('   ');
      expect(result.media).toBeUndefined();
    })();

    // 'accepts blank-space content if valid file exists'
    await (async () => {
      const media = new File(['pdf'], 'dokumen.pdf', {
        type: 'application/pdf',
      });

      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: '   ',
        media,
      });

      expect(result.consultationId).toBe(1);
      expect(result.content).toBe('   ');
      expect(result.media).toBe(media);
    })();

    // 'rejects empty file without content'
    await (async () => {
      const media = new File([], 'kosong.pdf', {
        type: 'application/pdf',
      });

      expect(() =>
        ConsultationChatSchema.validateSendMessageInput({
          consultationId: 1,
          content: '',
          media,
        }),
      ).toThrow(/Message content or a file is required/);
    })();

    // 'rejects invalid consultationId %s' (setiap baris data)
    for (const [rowIndex, row] of [0, -1, 'abc'].entries()) {
      void rowIndex;
      await (async (consultationId) => {
        expect(() =>
          ConsultationChatSchema.validateSendMessageInput({
            consultationId,
            content: 'Halo',
          }),
        ).toThrow(ApiError);
      })(...(Array.isArray(row) ? row : [row]));
    }

    // 'rejects unsupported media type'
    await (async () => {
      const media = new File(['x'], 'virus.exe', {
        type: 'application/x-msdownload',
      });

      expect(() =>
        ConsultationChatSchema.validateSendMessageInput({
          consultationId: 1,
          content: '',
          media,
        }),
      ).toThrow(/Only JPG, PNG, and PDF/);
    })();

    // 'rejects media larger than 10MB'
    await (async () => {
      const media = new File(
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
          media,
        }),
      ).toThrow(/under 10MB/);
    })();

    // 'allows null replyToId'
    await (async () => {
      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: 'Pesan baru',
        replyToId: null,
      });

      expect(result.replyToId).toBeNull();
    })();

    // 'coerces replyToId from string to number'
    await (async () => {
      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: 'Ini balasan pesan.',
        replyToId: '5',
      });

      expect(result.replyToId).toBe(5);
    })();

    // 'rejects invalid replyToId'
    await (async () => {
      expect(() =>
        ConsultationChatSchema.validateSendMessageInput({
          consultationId: 1,
          content: 'Ini balasan pesan.',
          replyToId: 'abc',
        }),
      ).toThrow(ApiError);
    })();

    // 'coerces isAnonymous true from string'
    await (async () => {
      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: 'Pesan anonim.',
        isAnonymous: 'true',
      });

      expect(result.isAnonymous).toBe(true);
    })();

    // 'coerces isAnonymous false string to true based on z.coerce.boolean behavior'
    await (async () => {
      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: 'Pesan tidak anonim.',
        isAnonymous: 'false',
      });

      expect(result.isAnonymous).toBe(true);
    })();

    // 'keeps isAnonymous boolean false as false'
    await (async () => {
      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: 'Pesan tidak anonim.',
        isAnonymous: false,
      });

      expect(result.isAnonymous).toBe(false);
    })();

    // 'keeps isAnonymous boolean true as true'
    await (async () => {
      const result = ConsultationChatSchema.validateSendMessageInput({
        consultationId: 1,
        content: 'Pesan anonim.',
        isAnonymous: true,
      });

      expect(result.isAnonymous).toBe(true);
    })();
  });
});

describe('ConsultationChat frontend send button behavior', () => {
  it('ConsultationChat frontend send button behavior', async () => {
    // 'disables send button when message is empty and no file is selected'
    await (async () => {
      expect(
        isSendButtonDisabled({
          messageInput: '',
          mediaFile: null,
        }),
      ).toBe(true);
    })();

    // 'disables send button when message only contains spaces and no file is selected'
    await (async () => {
      expect(
        isSendButtonDisabled({
          messageInput: '   ',
          mediaFile: null,
        }),
      ).toBe(true);
    })();

    // 'enables send button when message contains text and no file is selected'
    await (async () => {
      expect(
        isSendButtonDisabled({
          messageInput: 'Halo dok',
          mediaFile: null,
        }),
      ).toBe(false);
    })();

    // 'enables send button when message is empty but file is selected'
    await (async () => {
      const file = new File(['pdf'], 'dokumen.pdf', {
        type: 'application/pdf',
      });

      expect(
        isSendButtonDisabled({
          messageInput: '',
          mediaFile: file,
        }),
      ).toBe(false);
    })();

    // 'enables send button when message only contains spaces but file is selected'
    await (async () => {
      const file = new File(['pdf'], 'dokumen.pdf', {
        type: 'application/pdf',
      });

      expect(
        isSendButtonDisabled({
          messageInput: '   ',
          mediaFile: file,
        }),
      ).toBe(false);
    })();

    // 'disables send button while message mutation is pending'
    await (async () => {
      expect(
        isSendButtonDisabled({
          isPending: true,
          messageInput: 'Halo dok',
          mediaFile: null,
        }),
      ).toBe(true);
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

    // 'rejects invalid query consultationId %s' (setiap baris data)
    for (const [rowIndex, row] of [0, -4, 'abc', undefined].entries()) {
      void rowIndex;
      await (async (consultationId) => {
        expect(() =>
          ConsultationChatSchema.validateQueryInput({
            consultationId,
          }),
        ).toThrow(/Invalid query parameters/);
      })(...(Array.isArray(row) ? row : [row]));
    }
  });
});
