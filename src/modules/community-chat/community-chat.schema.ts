import { z } from 'zod';

export const channelCoverUrlSchema = z.union([
  z.string().url(),
  z.literal(''),
  z
    .string()
    .regex(
      /^\/api\/files\/community-chat-profile\/[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.(jpg|png|webp|gif)$/,
    ),
]);

export const createChannelSchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().max(500).optional(),
  coverUrl: channelCoverUrlSchema.optional(),
  coverImage: z.any().optional().nullable(),
  type: z.enum(['PUBLIC', 'PRIVATE']).optional().default('PUBLIC'),
});

export const sendMessageSchema = z.object({
  channelId: z.number(),
  content: z.string().min(0).max(5000),
  mediaUrl: z.string().url().optional().nullable(),
  isAnonymous: z.boolean().optional().default(false),
  replyToId: z.number().optional().nullable(),
});

export const joinChannelSchema = z.object({
  channelId: z.number(),
});
