import { ForbiddenError, NotFoundError } from '../../lib/errors.js';
import type { Logger } from 'pino';
import type { PostRepository } from './post.repository.js';
import type { CreatePostInput, UpdatePostInput } from './post.schemas.js';
import type { ListPostsQuery, Paginated, Post } from './post.types.js';

export class PostService {
  constructor(
    private readonly posts: PostRepository,
    private readonly logger: Logger,
  ) {}

  async list(query: ListPostsQuery): Promise<Paginated<Post>> {
    const { items, total } = await this.posts.findMany(query);
    return {
      data: items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getById(id: string): Promise<Post> {
    const post = await this.posts.findById(id);
    if (!post) throw new NotFoundError('Post');
    return post;
  }

  async create(input: CreatePostInput, authorId: string): Promise<Post> {
    const post = await this.posts.create({ ...input, authorId });
    this.logger.info({ postId: post.id, authorId }, 'Post created');
    return post;
  }

  async update(id: string, input: UpdatePostInput, userId: string): Promise<Post> {
    await this.assertOwnership(id, userId);

    const updated = await this.posts.update(id, input);
    // Could have been deleted between the ownership check and the update
    if (!updated) throw new NotFoundError('Post');

    this.logger.info({ postId: id, userId }, 'Post updated');
    return updated;
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.assertOwnership(id, userId);
    await this.posts.delete(id);
    this.logger.info({ postId: id, userId }, 'Post deleted');
  }

  private async assertOwnership(postId: string, userId: string): Promise<Post> {
    const post = await this.getById(postId);
    if (post.author.id !== userId) {
      this.logger.warn({ postId, userId }, 'Blocked attempt to modify another user\'s post');
      throw new ForbiddenError('You can only modify your own posts');
    }
    return post;
  }
}
