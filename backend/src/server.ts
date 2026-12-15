import { createApp } from './app.js';
import { env } from './config/env.js';
import { runMigrations } from './db/migrate.js';
import { createPool } from './db/pool.js';
import { logger } from './lib/logger.js';
import { BcryptPasswordHasher, JwtTokenService } from './modules/auth/security.js';
import { PgUserRepository } from './modules/auth/user.repository.pg.js';
import { PgPostRepository } from './modules/posts/post.repository.pg.js';

async function main() {
  const pool = createPool();
  await runMigrations(pool);

  const app = createApp({
    db: pool,
    postRepository: new PgPostRepository(pool),
    userRepository: new PgUserRepository(pool),
    passwordHasher: new BcryptPasswordHasher(),
    tokenService: new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN),
    logger,
    corsOrigin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
  });

  const server = app.listen(env.PORT, () => {
    logger.info(`API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, 'Shutting down');
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
    // Don't hang forever if a connection refuses to close
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
