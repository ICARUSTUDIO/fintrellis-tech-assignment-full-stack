import { randomUUID } from 'node:crypto';
import cors from 'cors';
import express, { type Express } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import type { Logger } from 'pino';
import type { Queryable } from './db/pool.js';
import { authenticate } from './middleware/authenticate.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { AuthController } from './modules/auth/auth.controller.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { AuthService } from './modules/auth/auth.service.js';
import type { PasswordHasher, TokenService, UserRepository } from './modules/auth/auth.types.js';
import { PostController } from './modules/posts/post.controller.js';
import type { PostRepository } from './modules/posts/post.repository.js';
import { postRouter } from './modules/posts/post.routes.js';
import { PostService } from './modules/posts/post.service.js';

export interface AppDependencies {
  postRepository: PostRepository;
  userRepository: UserRepository;
  passwordHasher: PasswordHasher;
  tokenService: TokenService;
  logger: Logger;
  corsOrigin: string | string[];
  db?: Queryable;
  enableRateLimit?: boolean;
}

/**
 * Builds the express app from its dependencies. Nothing in here knows about
 * Postgres or bcrypt directly - server.ts wires up the real implementations
 * and the tests wire up fakes.
 */
export function createApp(deps: AppDependencies): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    pinoHttp({
      logger: deps.logger,
      genReqId: (req, res) => {
        const id = (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
        res.setHeader('x-request-id', id);
        return id;
      },
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
    }),
  );
  app.use(helmet());
  app.use(cors({ origin: deps.corsOrigin, exposedHeaders: ['x-request-id', 'location'] }));
  app.use(express.json({ limit: '100kb' }));

  const passthrough: express.RequestHandler = (_req, _res, next) => next();
  const rateLimitOn = deps.enableRateLimit ?? true;

  const apiLimiter = rateLimitOn
    ? rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false })
    : passthrough;

  // Much stricter limit on login/register to slow down brute forcing
  const authLimiter = rateLimitOn
    ? rateLimit({
        windowMs: 15 * 60_000,
        limit: 20,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        message: {
          error: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts, try again later' },
        },
      })
    : passthrough;

  const requireAuth = authenticate(deps.tokenService);

  const postService = new PostService(deps.postRepository, deps.logger);
  const authService = new AuthService(
    deps.userRepository,
    deps.passwordHasher,
    deps.tokenService,
    deps.logger,
  );

  app.get('/api/health', async (_req, res) => {
    let database = 'skipped';
    if (deps.db) {
      try {
        await deps.db.query('SELECT 1');
        database = 'up';
      } catch {
        database = 'down';
      }
    }
    res.status(database === 'down' ? 503 : 200).json({ status: 'ok', database });
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth', authRouter(new AuthController(authService), requireAuth, authLimiter));
  app.use('/api/posts', postRouter(new PostController(postService), requireAuth));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
