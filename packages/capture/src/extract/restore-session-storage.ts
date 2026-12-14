import type { TSessionStorageByOrigin } from '../types/index';

export function restoreSessionStorage(byOrigin: TSessionStorageByOrigin): void {
  const items = byOrigin[location.origin];

  if (!items) {
    return;
  }

  for (const [key, value] of Object.entries(items)) {
    if (sessionStorage.getItem(key) === null) {
      sessionStorage.setItem(key, value);
    }
  }
}
