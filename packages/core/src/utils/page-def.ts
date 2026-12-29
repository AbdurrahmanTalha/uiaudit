import type { IPageSnapshot, TPageDef } from '../types/index';

const comparableUrl = (url: URL): string => `${url.origin}${url.pathname.replace(/\/+$/, '')}${url.search}`;

const hasSameAddress = (definition: TPageDef, page: IPageSnapshot): boolean => {
  if (page.file) {
    return definition.url.replace(/^\.\//, '') === page.file;
  }

  return (
    URL.canParse(definition.url, page.url) &&
    comparableUrl(new URL(definition.url, page.url)) === comparableUrl(new URL(page.url))
  );
};

export const pageDefFor = (pageDefs: readonly TPageDef[], page: IPageSnapshot): TPageDef | undefined =>
  pageDefs.find((definition) => definition.id === page.pageId) ??
  pageDefs.find((definition) => hasSameAddress(definition, page));
