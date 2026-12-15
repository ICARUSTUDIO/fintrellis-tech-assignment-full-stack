import type { FieldErrors, PostInput } from '../types';

// Keep these in sync with backend/src/modules/posts/post.schemas.ts
export const POST_LIMITS = {
  titleMin: 3,
  titleMax: 150,
  contentMin: 10,
  contentMax: 20_000,
} as const;

export function validatePost({ title, content }: PostInput): FieldErrors {
  const errors: FieldErrors = {};
  const t = title.trim();
  const c = content.trim();

  if (!t) errors.title = 'Title is required';
  else if (t.length < POST_LIMITS.titleMin)
    errors.title = `Title must be at least ${POST_LIMITS.titleMin} characters`;
  else if (t.length > POST_LIMITS.titleMax)
    errors.title = `Title must be at most ${POST_LIMITS.titleMax} characters`;

  if (!c) errors.content = 'Content is required';
  else if (c.length < POST_LIMITS.contentMin)
    errors.content = `Content must be at least ${POST_LIMITS.contentMin} characters`;
  else if (c.length > POST_LIMITS.contentMax)
    errors.content = `Content must be at most ${POST_LIMITS.contentMax} characters`;

  return errors;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!EMAIL_RE.test(email.trim())) errors.email = 'Please enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateRegister(name: string, email: string, password: string): FieldErrors {
  const errors = validateLogin(email, password);
  if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (password && password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (password && !(/[A-Za-z]/.test(password) && /\d/.test(password)))
    errors.password = 'Password must contain a letter and a number';
  return errors;
}

export const hasErrors = (errors: FieldErrors) => Object.keys(errors).length > 0;
