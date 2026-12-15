import { randomUUID } from 'node:crypto';
import pino from 'pino';
import { createApp } from '../../src/app.js';
import type {
  PasswordHasher,
  UserRecord,
  UserRepository,
} from '../../src/modules/auth/auth.types.js';
import { JwtTokenService } from '../../src/modules/auth/security.js';
import type { PostRepository } from '../../src/modules/posts/post.repository.js';
import type { ListPostsQuery, NewPost, Post, PostChanges } from '../../src/modules/posts/post.types.js';

export const silentLogger = pino({ level: 'silent' });

export class InMemoryUserRepository implements UserRepository {
  users: UserRecord[] = [];

  async findByEmail(email: string) {
    return this.users.find((u) => u.email === email) ?? null;
  }

  async findById(id: string) {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(input: { name: string; email: string; passwordHash: string }) {
    const user: UserRecord = { id: randomUUID(), createdAt: new Date(), ...input };
    this.users.push(user);
    return user;
  }
}

export class InMemoryPostRepository implements PostRepository {
  posts: Post[] = [];

  constructor(private readonly users: InMemoryUserRepository) {}

  async findMany({ page, limit, search }: ListPostsQuery) {
    const term = search?.toLowerCase();
    const matching = this.posts
      .filter((p) => !term || `${p.title} ${p.content}`.toLowerCase().includes(term))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const start = (page - 1) * limit;
    return { items: matching.slice(start, start + limit), total: matching.length };
  }

  async findById(id: string) {
    return this.posts.find((p) => p.id === id) ?? null;
  }

  async create({ title, content, authorId }: NewPost) {
    const author = await this.users.findById(authorId);
    const now = new Date();
    const post: Post = {
      id: randomUUID(),
      title,
      content,
      author: { id: authorId, name: author?.name ?? 'Unknown' },
      createdAt: now,
      updatedAt: now,
    };
    this.posts.push(post);
    return post;
  }

  async update(id: string, changes: PostChanges) {
    const post = this.posts.find((p) => p.id === id);
    if (!post) return null;
    Object.assign(post, changes, { updatedAt: new Date() });
    return post;
  }

  async delete(id: string) {
    const before = this.posts.length;
    this.posts = this.posts.filter((p) => p.id !== id);
    return this.posts.length < before;
  }
}

// bcrypt is slow on purpose; for API tests we only care that hashing happens
export const fakeHasher: PasswordHasher = {
  hash: async (plain) => `hashed:${plain}`,
  verify: async (plain, hash) => hash === `hashed:${plain}`,
};

export function buildTestApp() {
  const userRepository = new InMemoryUserRepository();
  const postRepository = new InMemoryPostRepository(userRepository);
  const tokenService = new JwtTokenService('test-secret-that-is-long-enough-123', '1h');

  const app = createApp({
    userRepository,
    postRepository,
    tokenService,
    passwordHasher: fakeHasher,
    logger: silentLogger,
    corsOrigin: 'http://localhost:5173',
    enableRateLimit: false,
  });

  return { app, userRepository, postRepository, tokenService };
}
