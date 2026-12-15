import pg from 'pg';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';

// Minimal interface the repositories depend on. Keeping it this narrow means
// tests can hand in a pg-mem pool (or anything else that speaks `query`).
export interface Queryable {
  query<R extends pg.QueryResultRow = pg.QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<pg.QueryResult<R>>;
}

export function createPool(connectionString = env.DATABASE_URL): pg.Pool {
  const pool = new pg.Pool({ connectionString, max: 10 });
  pool.on('error', (err) => logger.error({ err }, 'Unexpected idle client error'));
  return pool;
}
