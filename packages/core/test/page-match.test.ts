import { describe, expect, it } from 'vitest';
import { matchesPagePatterns } from '../src/utils/index';

describe('page patterns', () => {
  it.each(['a.html', 'a*', '*.html', '__root__/sub/*'])('matches a nested local page with %s', (pattern) => {
    expect(matchesPagePatterns([pattern], 'page', 'http://127.0.0.1:1/__root__/sub/a.html')).toBe(true);
  });

  it('does not match other urls by file name alone', () => {
    expect(matchesPagePatterns(['a.html'], 'page', 'https://example.com/sub/a.html')).toBe(false);
  });
});
