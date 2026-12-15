import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../../lib/errors.js';
import type { AuthUser, PasswordHasher, TokenService } from './auth.types.js';

export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly rounds = 10) {}

  hash(plain: string) {
    return bcrypt.hash(plain, this.rounds);
  }

  verify(plain: string, hash: string) {
    return bcrypt.compare(plain, hash);
  }
}

interface TokenPayload {
  sub: string;
  name: string;
  email: string;
}

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign(user: AuthUser): string {
    const payload: TokenPayload = { sub: user.id, name: user.name, email: user.email };
    return jwt.sign(payload, this.secret, {
      algorithm: 'HS256',
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  verify(token: string): AuthUser {
    try {
      // Pin the algorithm so a token signed with "none" or RS256 can't sneak through
      const payload = jwt.verify(token, this.secret, { algorithms: ['HS256'] }) as TokenPayload;
      return { id: payload.sub, name: payload.name, email: payload.email };
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }
}
