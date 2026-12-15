import { describe, expect, it } from 'vitest';
import { excerpt, readingTime } from './format';
import { validatePost, validateRegister } from './validation';

describe('validatePost', () => {
  it('accepts a valid post', () => {
    expect(validatePost({ title: 'Hello', content: 'This is fine content' })).toEqual({});
  });

  it('ignores surrounding whitespace when checking length', () => {
    const errors = validatePost({ title: '  ab  ', content: '          short     ' });
    expect(errors.title).toMatch(/at least 3/);
    expect(errors.content).toMatch(/at least 10/);
  });

  it('enforces the max title length', () => {
    expect(validatePost({ title: 'x'.repeat(151), content: 'valid content' }).title).toMatch(
      /at most 150/,
    );
  });
});

describe('validateRegister', () => {
  it('requires a letter and a number in the password', () => {
    expect(validateRegister('Ada', 'ada@example.com', 'abcdefgh').password).toBeDefined();
    expect(validateRegister('Ada', 'ada@example.com', 'abcdefg1')).toEqual({});
  });

  it('flags a bad email', () => {
    expect(validateRegister('Ada', 'not-an-email', 'abcdefg1').email).toBeDefined();
  });
});

describe('format helpers', () => {
  it('cuts excerpts on a word boundary', () => {
    expect(excerpt('the quick brown fox jumps', 12)).toBe('the quick…');
  });

  it('leaves short text alone', () => {
    expect(excerpt('short text')).toBe('short text');
  });

  it('never reports less than one minute of reading', () => {
    expect(readingTime('hi')).toBe('1 min read');
  });
});
