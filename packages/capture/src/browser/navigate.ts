import type { Page, Response } from 'playwright';
import { HTTP_ERROR_STATUS_MIN, NETWORK_IDLE_TIMEOUT_MS } from '../constants/index';
import { HttpStatusError } from './http-status-error';

export const waitForQuiet = async (page: Page, timeoutMs = NETWORK_IDLE_TIMEOUT_MS): Promise<void> => {
  await page.waitForLoadState('networkidle', { timeout: timeoutMs }).catch(() => undefined);
};

export const gotoAndSettle = async (page: Page, url: string, timeoutMs: number): Promise<Response | null> => {
  const response = await page.goto(url, { waitUntil: 'load', timeout: timeoutMs });

  await waitForQuiet(page, Math.min(timeoutMs, NETWORK_IDLE_TIMEOUT_MS));

  return response;
};

export const assertOkResponse = (response: Response | null, allowHttpErrors = false): void => {
  if (!allowHttpErrors && response && response.status() >= HTTP_ERROR_STATUS_MIN) {
    throw new HttpStatusError(response);
  }
};

export const waitForSelectorIfAny = async (
  page: Page,
  selector: string | undefined,
  timeoutMs: number,
): Promise<void> => {
  if (!selector) {
    return;
  }

  await page.waitForSelector(selector, { state: 'visible', timeout: timeoutMs });
};
