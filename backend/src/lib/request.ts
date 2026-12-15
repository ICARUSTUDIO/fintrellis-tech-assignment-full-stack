import type { Request } from 'express';
import type { ZodType, ZodTypeDef } from 'zod';
import { UnauthorizedError, ValidationError } from './errors.js';

export function parseOrThrow<T>(schema: ZodType<T, ZodTypeDef, unknown>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || null,
      message: issue.message,
    }));
    throw new ValidationError(details);
  }
  return result.data;
}

export function requireUser(req: Request) {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
}
