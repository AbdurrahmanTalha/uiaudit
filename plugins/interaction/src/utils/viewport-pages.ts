import type { IAuditSession, IPageSnapshot } from '@uiaudit/core';

export const pagesByViewport = (session: IAuditSession): IPageSnapshot[][] =>
  session.viewports().map((viewport) => session.pages.filter((page) => page.viewport.name === viewport));
