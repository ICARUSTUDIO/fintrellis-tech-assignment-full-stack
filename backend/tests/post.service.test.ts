import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';
import { ForbiddenError, NotFoundError } from '../src/lib/errors.js';
import type { PostRepository } from '../src/modules/posts/post.repository.js';
import { PostService } from '../src/modules/posts/post.service.js';
import type { Post } from '../src/modules/posts/post.types.js';
import { silentLogger } from './helpers/fakes.js';

const OWNER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_ID = '22222222-2222-4222-8222-222222222222';

const samplePost = (overrides: Partial<Post> = {}): Post => ({
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  title: 'Hello world',
  content: 'Some content for the post',
  author: { id: OWNER_ID, name: 'Ada' },
  createdAt: new Date('2025-01-01T10:00:00Z'),
  updatedAt: new Date('2025-01-01T10:00:00Z'),
  ...overrides,
});

describe('PostService', () => {
  let repo: Mocked<PostRepository>;
  let service: PostService;

  beforeEach(() => {
    repo = {
      findMany: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };
    service = new PostService(repo, silentLogger);
  });

  describe('list', () => {
    it('wraps results with pagination metadata', async () => {
      repo.findMany.mockResolvedValue({ items: [samplePost()], total: 19 });

      const result = await service.list({ page: 2, limit: 9 });

      expect(repo.findMany).toHaveBeenCalledWith({ page: 2, limit: 9 });
      expect(result.meta).toEqual({ page: 2, limit: 9, total: 19, totalPages: 3 });
      expect(result.data).toHaveLength(1);
    });

    it('reports at least one page even when there are no posts', async () => {
      repo.findMany.mockResolvedValue({ items: [], total: 0 });

      const result = await service.list({ page: 1, limit: 9 });

      expect(result.meta.totalPages).toBe(1);
    });
  });

  describe('getById', () => {
    it('returns the post when it exists', async () => {
      const post = samplePost();
      repo.findById.mockResolvedValue(post);

      await expect(service.getById(post.id)).resolves.toBe(post);
    });

    it('throws NotFoundError when the post does not exist', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(service.getById('missing')).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('create', () => {
    it('passes the author id through to the repository', async () => {
      const post = samplePost();
      repo.create.mockResolvedValue(post);

      const result = await service.create({ title: post.title, content: post.content }, OWNER_ID);

      expect(repo.create).toHaveBeenCalledWith({
        title: post.title,
        content: post.content,
        authorId: OWNER_ID,
      });
      expect(result).toBe(post);
    });
  });

  describe('update', () => {
    const changes = { title: 'Updated title', content: 'Updated content here' };

    it('updates a post owned by the user', async () => {
      const updated = samplePost(changes);
      repo.findById.mockResolvedValue(samplePost());
      repo.update.mockResolvedValue(updated);

      await expect(service.update(updated.id, changes, OWNER_ID)).resolves.toBe(updated);
      expect(repo.update).toHaveBeenCalledWith(updated.id, changes);
    });

    it("refuses to update someone else's post", async () => {
      repo.findById.mockResolvedValue(samplePost());

      await expect(service.update('id', changes, OTHER_ID)).rejects.toBeInstanceOf(ForbiddenError);
      expect(repo.update).not.toHaveBeenCalled();
    });

    it('throws NotFoundError for an unknown post', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(service.update('id', changes, OWNER_ID)).rejects.toBeInstanceOf(NotFoundError);
    });

    it('throws NotFoundError if the post disappears mid-update', async () => {
      repo.findById.mockResolvedValue(samplePost());
      repo.update.mockResolvedValue(null);

      await expect(service.update('id', changes, OWNER_ID)).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('delete', () => {
    it('deletes a post owned by the user', async () => {
      repo.findById.mockResolvedValue(samplePost());
      repo.delete.mockResolvedValue(true);

      await service.delete('id', OWNER_ID);

      expect(repo.delete).toHaveBeenCalledWith('id');
    });

    it("refuses to delete someone else's post", async () => {
      repo.findById.mockResolvedValue(samplePost());

      await expect(service.delete('id', OTHER_ID)).rejects.toBeInstanceOf(ForbiddenError);
      expect(repo.delete).not.toHaveBeenCalled();
    });
  });
});
