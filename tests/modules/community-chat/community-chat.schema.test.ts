import {
  createChannelSchema,
  joinChannelSchema,
  sendMessageSchema,
} from '@/modules/community-chat/community-chat.schema';
import { describe, expect, it } from 'vitest';

describe('Community Chat Schema - createChannelSchema', () => {
  it('Community Chat Schema - createChannelSchema', async () => {
    // 'accepts valid channel data and sets default type to PUBLIC'
    await (async () => {
      const result = createChannelSchema.parse({
        name: 'Safe Space',
        description: 'Tempat aman untuk berbagi cerita.',
        coverUrl: '',
      });

      expect(result).toEqual({
        name: 'Safe Space',
        description: 'Tempat aman untuk berbagi cerita.',
        coverUrl: '',
        type: 'PUBLIC',
      });
    })();

    // 'accepts PRIVATE channel type and valid coverUrl'
    await (async () => {
      const result = createChannelSchema.parse({
        name: 'Private Support',
        description: 'Private community channel',
        coverUrl: 'https://example.com/cover.png',
        type: 'PRIVATE',
      });

      expect(result.type).toBe('PRIVATE');
      expect(result.coverUrl).toBe('https://example.com/cover.png');
    })();

    // 'rejects channel name shorter than 3 characters'
    await (async () => {
      expect(() =>
        createChannelSchema.parse({
          name: 'ab',
        }),
      ).toThrow();
    })();

    // 'rejects channel name longer than 100 characters'
    await (async () => {
      expect(() =>
        createChannelSchema.parse({
          name: 'a'.repeat(101),
        }),
      ).toThrow();
    })();

    // 'rejects description longer than 500 characters'
    await (async () => {
      expect(() =>
        createChannelSchema.parse({
          name: 'Safe Space',
          description: 'a'.repeat(501),
        }),
      ).toThrow();
    })();

    // 'rejects invalid coverUrl'
    await (async () => {
      expect(() =>
        createChannelSchema.parse({
          name: 'Safe Space',
          coverUrl: 'not-a-url',
        }),
      ).toThrow();
    })();

    // 'rejects unsupported channel type'
    await (async () => {
      expect(() =>
        createChannelSchema.parse({
          name: 'Safe Space',
          type: 'SECRET',
        }),
      ).toThrow();
    })();
  });
});

describe('Community Chat Schema - sendMessageSchema', () => {
  it('Community Chat Schema - sendMessageSchema', async () => {
    // 'accepts valid message data and sets default isAnonymous to false'
    await (async () => {
      const result = sendMessageSchema.parse({
        channelId: 1,
        content: 'Halo semua.',
        mediaUrl: null,
        replyToId: null,
      });

      expect(result).toEqual({
        channelId: 1,
        content: 'Halo semua.',
        mediaUrl: null,
        isAnonymous: false,
        replyToId: null,
      });
    })();

    // 'accepts anonymous reply message with mediaUrl'
    await (async () => {
      const result = sendMessageSchema.parse({
        channelId: 1,
        content: 'Ini reply anonim.',
        mediaUrl: 'https://example.com/media.png',
        isAnonymous: true,
        replyToId: 10,
      });

      expect(result).toEqual({
        channelId: 1,
        content: 'Ini reply anonim.',
        mediaUrl: 'https://example.com/media.png',
        isAnonymous: true,
        replyToId: 10,
      });
    })();

    // 'accepts empty content because schema allows min 0'
    await (async () => {
      const result = sendMessageSchema.parse({
        channelId: 1,
        content: '',
      });

      expect(result.content).toBe('');
    })();

    // 'rejects content longer than 5000 characters'
    await (async () => {
      expect(() =>
        sendMessageSchema.parse({
          channelId: 1,
          content: 'a'.repeat(5001),
        }),
      ).toThrow();
    })();

    // 'rejects invalid mediaUrl'
    await (async () => {
      expect(() =>
        sendMessageSchema.parse({
          channelId: 1,
          content: 'Halo.',
          mediaUrl: 'invalid-url',
        }),
      ).toThrow();
    })();

    // 'rejects missing channelId'
    await (async () => {
      expect(() =>
        sendMessageSchema.parse({
          content: 'Halo.',
        }),
      ).toThrow();
    })();

    // 'rejects string channelId because schema expects number'
    await (async () => {
      expect(() =>
        sendMessageSchema.parse({
          channelId: '1',
          content: 'Halo.',
        }),
      ).toThrow();
    })();
  });
});

describe('Community Chat Schema - joinChannelSchema', () => {
  it('Community Chat Schema - joinChannelSchema', async () => {
    // 'accepts valid channelId'
    await (async () => {
      const result = joinChannelSchema.parse({
        channelId: 1,
      });

      expect(result).toEqual({
        channelId: 1,
      });
    })();

    // 'rejects missing channelId'
    await (async () => {
      expect(() => joinChannelSchema.parse({})).toThrow();
    })();

    // 'rejects string channelId because schema expects number'
    await (async () => {
      expect(() =>
        joinChannelSchema.parse({
          channelId: '1',
        }),
      ).toThrow();
    })();
  });
});

describe('MinIO cover references', () => {
  it('accepts the stable application URL on channel edits', () => {
    expect(
      createChannelSchema.safeParse({
        name: 'Example',
        coverUrl:
          '/api/files/community-chat-profile/11111111-1111-4111-8111-111111111111.png',
      }).success,
    ).toBe(true);
  });
  it('rejects paths outside channel cover storage', () => {
    expect(
      createChannelSchema.safeParse({
        name: 'Example',
        coverUrl:
          '/api/files/reports-evidence/11111111-1111-4111-8111-111111111111.png',
      }).success,
    ).toBe(false);
  });
});
