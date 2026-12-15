import { z } from 'zod';

export const TITLE_MIN = 3;
export const TITLE_MAX = 150;
export const CONTENT_MIN = 10;
export const CONTENT_MAX = 20_000;

export const postBodySchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(TITLE_MIN, `Title must be at least ${TITLE_MIN} characters`)
    .max(TITLE_MAX, `Title must be at most ${TITLE_MAX} characters`),
  content: z
    .string({ required_error: 'Content is required' })
    .trim()
    .min(CONTENT_MIN, `Content must be at least ${CONTENT_MIN} characters`)
    .max(CONTENT_MAX, `Content must be at most ${CONTENT_MAX} characters`),
});

// PUT replaces the editable fields, so it uses the same shape as create
export const createPostSchema = postBodySchema.strict();
export const updatePostSchema = postBodySchema.strict();

export const listPostsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(9),
  search: z.string().trim().max(100).optional(),
});

export const postIdSchema = z.object({
  id: z.string().uuid('Invalid post id'),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
