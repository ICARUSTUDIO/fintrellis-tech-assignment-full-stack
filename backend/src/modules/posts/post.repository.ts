import type { ListPostsQuery, NewPost, Post, PostChanges } from './post.types.js';

export interface PostRepository {
  findMany(query: ListPostsQuery): Promise<{ items: Post[]; total: number }>;
  findById(id: string): Promise<Post | null>;
  create(post: NewPost): Promise<Post>;
  update(id: string, changes: PostChanges): Promise<Post | null>;
  delete(id: string): Promise<boolean>;
}
