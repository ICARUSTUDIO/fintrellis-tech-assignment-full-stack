import { Router, type RequestHandler } from 'express';
import type { AuthController } from './auth.controller.js';

export function authRouter(
  controller: AuthController,
  authenticate: RequestHandler,
  authLimiter: RequestHandler,
): Router {
  const router = Router();

  router.post('/register', authLimiter, controller.register);
  router.post('/login', authLimiter, controller.login);
  router.get('/me', authenticate, controller.me);

  return router;
}
