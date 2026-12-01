import type { Locator, Page } from 'playwright';

export const ACTION_VALUE_KEYWORD = ' with ';

export const LOCATOR_FACTORIES: Record<string, (page: Page, value: string) => Locator> = {
  label: (page, value) => page.getByLabel(value),
  placeholder: (page, value) => page.getByPlaceholder(value),
  testid: (page, value) => page.getByTestId(value),
  alt: (page, value) => page.getByAltText(value),
  title: (page, value) => page.getByTitle(value),
};
