import { IGNORED_DESTINATION_PREFIXES, INDEX_FILE_PATTERN } from '../constants/index.js';

export const isFollowableDestination = (destination: string | undefined | null): destination is string =>
  typeof destination === 'string' &&
  destination.length > 0 &&
  !IGNORED_DESTINATION_PREFIXES.some((prefix) => destination.toLowerCase().startsWith(prefix));

export const urlKey = (url: string): string => {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(INDEX_FILE_PATTERN, '/').replace(/\/+$/, '');
    return `${parsed.protocol}//${parsed.host.toLowerCase()}${path || ''}`;
  } catch {
    return url.replace(/[#?].*$/, '').replace(/\/+$/, '');
  }
};

export const displayPath = (url: string): string => {
  try {
    const parsed = new URL(url);
    return parsed.pathname || '/';
  } catch {
    return url;
  }
};
