export const resolveUrl = (url: string, baseUrl?: string): string => {
  if (!baseUrl) {
    return url;
  }

  try {
    return new URL(url, baseUrl).href;
  } catch {
    return url;
  }
};

export const idFromUrl = (url: string): string => {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/^\/+|\/+$/g, '');

    return path.length > 0 ? path : 'index';
  } catch {
    return url.replace(/^\/+|\/+$/g, '') || 'index';
  }
};
