import type { Page } from 'playwright';
import { assertOkResponse } from '../browser/index';
import { ACTION_TIMEOUT_MS, DESCRIBE_ELEMENT_OPTIONS } from '../constants/index';
import { describeElement } from '../extract/index';
import type { IActionOptions, IActionResult, IParsedAction } from '../types/index';
import { locatorFor } from './locate';
import { parseAction } from './parse-action';

const requireTarget = (action: IParsedAction): string => {
  if (!action.target) {
    throw new Error(`Action "${action.raw}" needs a target`);
  }

  return action.target;
};

const clickAndDescribe = async (page: Page, action: IParsedAction, timeout: number): Promise<IActionResult> => {
  const locator = locatorFor(page, requireTarget(action));

  await locator.waitFor({ state: 'visible', timeout });

  const triggerLabel = await locator.evaluate(describeElement, DESCRIBE_ELEMENT_OPTIONS).catch(() => undefined);

  await locator.click({ timeout });

  return { action: action.raw, triggerLabel: triggerLabel || undefined };
};

const performAction = async (
  page: Page,
  action: IParsedAction,
  timeout: number,
  allowHttpErrors: boolean,
): Promise<void> => {
  const value = action.value ?? '';

  switch (action.verb) {
    case 'fill':
      return locatorFor(page, requireTarget(action)).fill(value, { timeout });
    case 'select':
      await locatorFor(page, requireTarget(action)).selectOption(value, { timeout });
      return;
    case 'press':
      return page.keyboard.press(value);
    case 'wait':
      return page.waitForTimeout(Number(value) || 0);
    case 'hover':
      return locatorFor(page, requireTarget(action)).hover({ timeout });
    case 'check':
      return locatorFor(page, requireTarget(action)).check({ timeout });
    case 'uncheck':
      return locatorFor(page, requireTarget(action)).uncheck({ timeout });
    case 'goto':
      assertOkResponse(await page.goto(value, { timeout }), allowHttpErrors);
      return;
    case 'waitfor':
      return locatorFor(page, requireTarget(action)).waitFor({ state: 'visible', timeout });
    default:
      throw new Error(`Unsupported action "${action.raw}"`);
  }
};

export const runAction = async (page: Page, raw: string, options: IActionOptions = {}): Promise<IActionResult> => {
  const { timeout = ACTION_TIMEOUT_MS, allowHttpErrors = false } = options;
  const action = parseAction(raw);

  if (action.verb === 'click') {
    return clickAndDescribe(page, action, timeout);
  }

  await performAction(page, action, timeout, allowHttpErrors);

  return { action: action.raw };
};
