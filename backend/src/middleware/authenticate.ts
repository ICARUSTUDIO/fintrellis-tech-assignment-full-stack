import type { RequestHandler } from 'express';
import { UnauthorizedError } from '../lib/errors.js';
import type { TokenService } from '../modules/auth/auth.types.js';

export function authenticate(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return next(new UnauthorizedError());
    }

    try {
      req.user = tokens.verify(header.slice('Bearer '.length).trim());
      next();
    } catch (err) {
      next(err);
    }
  };
}
