import type { IAuditSession, IPageSnapshot, ITextUnit } from '@uiaudit/core';

export const primaryViewport = (session: IAuditSession): string | null => session.viewports()[0] ?? null;

export const isPrimaryPage = (session: IAuditSession, page: IPageSnapshot): boolean => {
  const viewport = primaryViewport(session);

  return viewport === null || page.viewport.name === viewport;
};

export const primaryPages = (session: IAuditSession): IPageSnapshot[] => {
  const seen = new Set<string>();

  return session.pages.filter((page) => {
    if (!isPrimaryPage(session, page) || seen.has(page.pageId)) {
      return false;
    }

    seen.add(page.pageId);

    return true;
  });
};

export const primaryTextUnits = (session: IAuditSession): ITextUnit[] =>
  primaryPages(session).flatMap((page) => page.text);

export const pageTextOf = (page: IPageSnapshot): string => page.text.map((unit) => unit.text).join('\n');
