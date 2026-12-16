export const fetchHtml = async (url: string): Promise<string | null> => {
  const response = await fetch(url, { redirect: 'follow' }).catch(() => null);

  if (!response?.ok) {
    return null;
  }

  const contentType = response.headers.get('content-type') ?? '';

  return contentType.includes('html') ? response.text() : null;
};

export const fetchText = async (url: string): Promise<string> => {
  const response = await fetch(url, { redirect: 'follow' });

  if (!response.ok) {
    throw new Error(`Fetching ${url} failed with HTTP ${response.status}`);
  }

  return response.text();
};
