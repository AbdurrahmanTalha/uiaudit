import picomatch from 'picomatch';

const urlPath = (url: string): string => {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
};

const withoutLeadingSlash = (path: string): string => path.replace(/^\/+/, '');

export const matchesPagePatterns = (patterns: readonly string[], pageId: string, url: string): boolean => {
  const isMatch = picomatch(patterns as string[], { dot: true });
  const path = urlPath(url);
  return [pageId, path, withoutLeadingSlash(path)].some((candidate) => isMatch(candidate));
};
