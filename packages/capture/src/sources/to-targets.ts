import type { ITarget } from '@uiaudit/core';
import { pageIdFromUrl, uniqueIds } from '../utils/index';

export const urlsToTargets = (urls: string[], profile: string | null | undefined): ITarget[] => {
  const ids = uniqueIds(urls.map(pageIdFromUrl));

  return urls.map((url, index) => {
    const target: ITarget = { id: ids[index], url };

    if (profile !== undefined) {
      target.profile = profile;
    }

    return target;
  });
};
