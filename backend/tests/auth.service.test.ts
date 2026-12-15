import { beforeEach, describe, expect, it } from 'vitest';
import { ConflictError, UnauthorizedError } from '../src/lib/errors.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { BcryptPasswordHasher, JwtTokenService } from '../src/modules/auth/security.js';
import { fakeHasher, InMemoryUserRepository, silentLogger } from './helpers/fakes.js';

describe('AuthService', () => {
  const tokens = new JwtTokenService('test-secret-that-is-long-enough-123', '1h');
  let users: InMemoryUserRepository;
  let service: AuthService;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    service = new AuthService(users, fakeHasher, tokens, silentLogger);
  });

  const registration = { name: 'Ada Lovelace', email: 'ada@example.com', password: 'secret123' };

  it('registers a user and returns a valid token', async () => {
    const { token, user } = await service.register(registration);

    expect(user).toMatchObject({ name: 'Ada Lovelace', email: 'ada@example.com' });
    expect(user).not.toHaveProperty('passwordHash');
    expect(tokens.verify(token).id).toBe(user.id);
  });

  it('never stores the plain text password', async () => {
    await service.register(registration);

    expect(users.users[0]?.passwordHash).not.toBe(registration.password);
  });

  it('rejects a duplicate email', async () => {
    await service.register(registration);

    await expect(service.register(registration)).rejects.toBeInstanceOf(ConflictError);
  });

  it('logs in with the right credentials', async () => {
    await service.register(registration);

    const result = await service.login({ email: registration.email, password: 'secret123' });

    expect(result.user.email).toBe(registration.email);
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    await service.register(registration);

    const wrongPassword = service.login({ email: registration.email, password: 'nope12345' });
    const unknownEmail = service.login({ email: 'ghost@example.com', password: 'secret123' });

    await expect(wrongPassword).rejects.toThrow('Invalid email or password');
    await expect(unknownEmail).rejects.toThrow('Invalid email or password');
    await expect(unknownEmail).rejects.toBeInstanceOf(UnauthorizedError);
  });
});

describe('JwtTokenService', () => {
  const user = { id: 'u1', name: 'Ada', email: 'ada@example.com' };

  it('round-trips a user through a token', () => {
    const tokens = new JwtTokenService('test-secret-that-is-long-enough-123', '1h');
    expect(tokens.verify(tokens.sign(user))).toEqual(user);
  });

  it('rejects a token signed with a different secret', () => {
    const issuer = new JwtTokenService('another-secret-that-is-long-123', '1h');
    const verifier = new JwtTokenService('test-secret-that-is-long-enough-123', '1h');

    expect(() => verifier.verify(issuer.sign(user))).toThrow(UnauthorizedError);
  });

  it('rejects garbage', () => {
    const tokens = new JwtTokenService('test-secret-that-is-long-enough-123', '1h');
    expect(() => tokens.verify('not-a-jwt')).toThrow(UnauthorizedError);
  });
});

describe('BcryptPasswordHasher', () => {
  it('verifies the original password and rejects others', async () => {
    const hasher = new BcryptPasswordHasher(4);
    const hash = await hasher.hash('secret123');

    expect(await hasher.verify('secret123', hash)).toBe(true);
    expect(await hasher.verify('secret124', hash)).toBe(false);
  });
});
