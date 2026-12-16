import type { Locator, Page } from 'playwright';
import { unquote } from '../utils/index';

const locatorByKind = (page: Page, kind: string, value: string): Locator | undefined => {
  switch (kind) {
    case 'label':
      return page.getByLabel(value);
    case 'placeholder':
      return page.getByPlaceholder(value);
    case 'testid':
      return page.getByTestId(value);
    case 'alt':
      return page.getByAltText(value);
    case 'title':
      return page.getByTitle(value);
    default:
      return undefined;
  }
};

export const locatorFor = (page: Page, target: string): Locator => {
  const match = /^([a-z]+)=([\s\S]+)$/i.exec(target.trim());
  const locator = match ? locatorByKind(page, match[1].toLowerCase(), unquote(match[2])) : undefined;

  return (locator ?? page.locator(target.trim())).first();
};
