import { createPool } from './pool.js';
import { runMigrations } from './migrate.js';
import { logger } from '../lib/logger.js';

const pool = createPool();

runMigrations(pool)
  .then(() => logger.info('Migrations complete'))
  .catch((err) => {
    logger.error({ err }, 'Migration failed');
    process.exitCode = 1;
  })
  .finally(() => pool.end());
