import type { ISiteIndex, ISiteIndexPage } from '../types/index';
import { isFollowableDestination, urlKey } from './urls';

export const destinationPage = (index: ISiteIndex, destination: string | undefined): ISiteIndexPage | undefined => {
  if (!isFollowableDestination(destination)) {
    return undefined;
  }

  const pageId = index.pageByUrl[urlKey(destination)];

  return pageId === undefined ? undefined : index.pages.find((page) => page.pageId === pageId);
};

export const destinationLabel = (index: ISiteIndex, destination: string): string => {
  const page = destinationPage(index, destination);

  return page ? page.pageId : destination;
};
