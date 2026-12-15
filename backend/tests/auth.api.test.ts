import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp } from './helpers/fakes.js';

describe('Auth API', () => {
  let app: ReturnType<typeof buildTestApp>['app'];

  beforeEach(() => {
    app = buildTestApp().app;
  });

  const user = { name: 'Ada', email: 'Ada@Example.com', password: 'secret123' };

  it('registers, normalises the email and hides the password hash', async () => {
    const res = await request(app).post('/api/auth/register').send(user).expect(201);

    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({ id: expect.any(String), name: 'Ada', email: 'ada@example.com' });
  });

  it('rejects a weak password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...user, password: 'short' })
      .expect(400);

    expect(res.body.error.details[0].field).toBe('password');
  });

  it('returns 409 when the email is already taken', async () => {
    await request(app).post('/api/auth/register').send(user).expect(201);
    await request(app).post('/api/auth/register').send(user).expect(409);
  });

  it('logs in and fetches the current user', async () => {
    await request(app).post('/api/auth/register').send(user).expect(201);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'secret123' })
      .expect(200);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.token}`)
      .expect(200);

    expect(me.body.email).toBe('ada@example.com');
  });

  it('returns 401 for bad credentials', async () => {
    await request(app).post('/api/auth/register').send(user).expect(201);

    await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'wrong-password1' })
      .expect(401);
  });
});
