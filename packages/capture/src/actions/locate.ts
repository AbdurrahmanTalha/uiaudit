import type { Locator, Page } from 'playwright';
import { LOCATOR_FACTORIES } from '../constants/index.js';
import { unquote } from '../utils/index.js';

export const locatorFor = (page: Page, target: string): Locator => {
  const match = /^([a-z]+)=([\s\S]+)$/i.exec(target.trim());
  const factory = match ? LOCATOR_FACTORIES[match[1].toLowerCase()] : undefined;
  const locator = factory && match ? factory(page, unquote(match[2])) : page.locator(target.trim());
  return locator.first();
};
