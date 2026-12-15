import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp } from './helpers/fakes.js';

type TestApp = ReturnType<typeof buildTestApp>;

async function registerUser(app: TestApp['app'], email = 'ada@example.com') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Ada', email, password: 'secret123' })
    .expect(201);
  return res.body.token as string;
}

const validPost = { title: 'My first post', content: 'This is the body of my first post.' };

describe('Posts API', () => {
  let ctx: TestApp;
  let token: string;

  beforeEach(async () => {
    ctx = buildTestApp();
    token = await registerUser(ctx.app);
  });

  const createPost = (body: object = validPost, authToken = token) =>
    request(ctx.app).post('/api/posts').set('Authorization', `Bearer ${authToken}`).send(body);

  describe('POST /api/posts', () => {
    it('creates a post for the logged-in user', async () => {
      const res = await createPost().expect(201);

      expect(res.body).toMatchObject({ ...validPost, author: { name: 'Ada' } });
      expect(res.headers.location).toBe(`/api/posts/${res.body.id}`);
    });

    it('requires authentication', async () => {
      const res = await request(ctx.app).post('/api/posts').send(validPost).expect(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects an invalid token', async () => {
      await createPost(validPost, 'not-a-real-token').expect(401);
    });

    it('returns field-level validation errors', async () => {
      const res = await createPost({ title: 'a', content: '' }).expect(400);

      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      const fields = res.body.error.details.map((d: { field: string }) => d.field);
      expect(fields).toEqual(expect.arrayContaining(['title', 'content']));
    });

    it('rejects unknown fields instead of silently ignoring them', async () => {
      await createPost({ ...validPost, authorId: 'someone-else' }).expect(400);
    });

    it('trims whitespace around the title', async () => {
      const res = await createPost({ ...validPost, title: '   Padded title   ' }).expect(201);
      expect(res.body.title).toBe('Padded title');
    });

    it('handles malformed JSON gracefully', async () => {
      const res = await request(ctx.app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json')
        .send('{"title": ')
        .expect(400);

      expect(res.body.error.code).toBe('BAD_REQUEST');
    });
  });

  describe('GET /api/posts', () => {
    it('lists posts newest first with pagination metadata', async () => {
      for (let i = 1; i <= 3; i++) {
        await createPost({ title: `Post number ${i}`, content: 'Some interesting content' });
        await new Promise((r) => setTimeout(r, 5));
      }

      const res = await request(ctx.app).get('/api/posts?limit=2').expect(200);

      expect(res.body.data.map((p: { title: string }) => p.title)).toEqual([
        'Post number 3',
        'Post number 2',
      ]);
      expect(res.body.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
    });

    it('filters by search term', async () => {
      await createPost({ title: 'Learning TypeScript', content: 'Types are nice to have' });
      await createPost({ title: 'Cooking pasta', content: 'Boil water, add salt' });

      const res = await request(ctx.app).get('/api/posts?search=typescript').expect(200);

      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].title).toBe('Learning TypeScript');
    });

    it('rejects an out-of-range limit', async () => {
      await request(ctx.app).get('/api/posts?limit=500').expect(400);
    });
  });

  describe('GET /api/posts/:id', () => {
    it('returns a single post', async () => {
      const { body: created } = await createPost();

      const res = await request(ctx.app).get(`/api/posts/${created.id}`).expect(200);

      expect(res.body.id).toBe(created.id);
    });

    it('returns 404 for an unknown id', async () => {
      const res = await request(ctx.app)
        .get('/api/posts/3f1c1f6e-5a4b-4c1d-9a6b-2b7c8d9e0f11')
        .expect(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('returns 400 for a malformed id', async () => {
      await request(ctx.app).get('/api/posts/123').expect(400);
    });
  });

  describe('PUT /api/posts/:id', () => {
    it('lets the author update their post', async () => {
      const { body: created } = await createPost();
      const changes = { title: 'Edited title', content: 'Edited content for the post' };

      const res = await request(ctx.app)
        .put(`/api/posts/${created.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send(changes)
        .expect(200);

      expect(res.body).toMatchObject(changes);
    });

    it('forbids other users from editing', async () => {
      const { body: created } = await createPost();
      const otherToken = await registerUser(ctx.app, 'mallory@example.com');

      const res = await request(ctx.app)
        .put(`/api/posts/${created.id}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ title: 'Hijacked', content: 'Not my post but whatever' })
        .expect(403);

      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('DELETE /api/posts/:id', () => {
    it('lets the author delete their post', async () => {
      const { body: created } = await createPost();

      await request(ctx.app)
        .delete(`/api/posts/${created.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(204);

      await request(ctx.app).get(`/api/posts/${created.id}`).expect(404);
    });

    it('forbids other users from deleting', async () => {
      const { body: created } = await createPost();
      const otherToken = await registerUser(ctx.app, 'mallory@example.com');

      await request(ctx.app)
        .delete(`/api/posts/${created.id}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .expect(403);

      expect(ctx.postRepository.posts).toHaveLength(1);
    });
  });

  it('returns a JSON 404 for unknown routes', async () => {
    const res = await request(ctx.app).get('/api/nope').expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('sets basic security headers', async () => {
    const res = await request(ctx.app).get('/api/posts');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
