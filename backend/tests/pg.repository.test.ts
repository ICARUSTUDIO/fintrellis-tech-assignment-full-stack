import { newDb } from 'pg-mem';
import { beforeEach, describe, expect, it } from 'vitest';
import { runMigrations } from '../src/db/migrate.js';
import type { Queryable } from '../src/db/pool.js';
import { PgUserRepository } from '../src/modules/auth/user.repository.pg.js';
import { PgPostRepository } from '../src/modules/posts/post.repository.pg.js';

// pg-mem gives us an in-process Postgres emulator, so the real SQL in the
// repositories (and the migration file) gets exercised without Docker.
async function freshDatabase(): Promise<Queryable> {
  const db = newDb();
  const { Pool } = db.adapters.createPg();
  const pool = new Pool() as Queryable;
  await runMigrations(pool);
  return pool;
}

describe('Postgres repositories', () => {
  let posts: PgPostRepository;
  let users: PgUserRepository;
  let authorId: string;

  beforeEach(async () => {
    const db = await freshDatabase();
    posts = new PgPostRepository(db);
    users = new PgUserRepository(db);
    const author = await users.create({
      name: 'Ada',
      email: 'ada@example.com',
      passwordHash: 'hash',
    });
    authorId = author.id;
  });

  it('creates and reads back a post with its author', async () => {
    const created = await posts.create({ title: 'Hello', content: 'World content', authorId });

    const found = await posts.findById(created.id);

    expect(found).toMatchObject({
      title: 'Hello',
      content: 'World content',
      author: { id: authorId, name: 'Ada' },
    });
    expect(found?.createdAt).toBeInstanceOf(Date);
  });

  it('paginates and counts', async () => {
    for (let i = 0; i < 5; i++) {
      await posts.create({ title: `Post ${i}`, content: 'Body text here', authorId });
    }

    const page = await posts.findMany({ page: 2, limit: 2 });

    expect(page.total).toBe(5);
    expect(page.items).toHaveLength(2);
  });

  it('searches title and content case-insensitively', async () => {
    await posts.create({ title: 'React hooks', content: 'useState and friends', authorId });
    await posts.create({ title: 'Gardening', content: 'Tomatoes need SUN', authorId });

    const byTitle = await posts.findMany({ page: 1, limit: 10, search: 'react' });
    const byContent = await posts.findMany({ page: 1, limit: 10, search: 'sun' });

    expect(byTitle.items.map((p) => p.title)).toEqual(['React hooks']);
    expect(byContent.items.map((p) => p.title)).toEqual(['Gardening']);
  });

  it('updates a post and returns null for a missing one', async () => {
    const created = await posts.create({ title: 'Old', content: 'Old content', authorId });

    const updated = await posts.update(created.id, { title: 'New', content: 'New content' });
    const missing = await posts.update('3f1c1f6e-5a4b-4c1d-9a6b-2b7c8d9e0f11', {
      title: 'x',
      content: 'y',
    });

    expect(updated).toMatchObject({ title: 'New', content: 'New content' });
    expect(missing).toBeNull();
  });

  it('deletes a post', async () => {
    const created = await posts.create({ title: 'Bye', content: 'Going away', authorId });

    expect(await posts.delete(created.id)).toBe(true);
    expect(await posts.findById(created.id)).toBeNull();
    expect(await posts.delete(created.id)).toBe(false);
  });

  it('enforces unique emails at the database level', async () => {
    await expect(
      users.create({ name: 'Copy', email: 'ada@example.com', passwordHash: 'x' }),
    ).rejects.toThrow();
  });
});
