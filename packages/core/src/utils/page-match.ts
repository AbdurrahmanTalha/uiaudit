import picomatch from 'picomatch';
import { ALL_RULES_MARKERS, LOCAL_ROOT_SEGMENT } from '../constants/index';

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

  const fileName = path.startsWith(`/${LOCAL_ROOT_SEGMENT}/`) ? [path.slice(path.lastIndexOf('/') + 1)] : [];

  return [pageId, path, withoutLeadingSlash(path), ...fileName].some((candidate) => isMatch(candidate));
};

export const ruleMatchesPattern = (pattern: string, ruleId: string): boolean => {
  if (ALL_RULES_MARKERS.includes(pattern) || pattern === ruleId) {
    return true;
  }

  return pattern.includes('*') && picomatch.isMatch(ruleId, pattern);
};

export const ruleMatchesAny = (patterns: readonly string[], ruleId: string): boolean =>
  patterns.length === 0 || patterns.some((pattern) => ruleMatchesPattern(pattern, ruleId));
