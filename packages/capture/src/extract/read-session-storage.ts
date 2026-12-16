export function readSessionStorage(): { origin: string; items: Record<string, string> } {
  const items: Record<string, string> = {};

  for (let index = 0; index < sessionStorage.length; index++) {
    const key = sessionStorage.key(index);

    if (key !== null) {
      items[key] = sessionStorage.getItem(key) ?? '';
    }
  }

  return { origin: location.origin, items };
}
