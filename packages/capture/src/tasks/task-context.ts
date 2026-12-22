import type { ICaptureOptions, IViewport } from '@uiaudit/core';
import type { BrowserContext, Page } from 'playwright';
import { expiredSessionMessage, isOnLoginUrl, openSessionContext } from '../auth/index';
import { contextOptionsFor } from '../browser/index';
import { DEFAULT_TIMEOUT_MS } from '../constants/index';
import type { ICaptureRun } from '../types/index';

export const openTaskPage = async (
  run: ICaptureRun,
  viewport: IViewport,
  profile: string | null,
): Promise<{ context: BrowserContext; page: Page }> => {
  const session = profile ? (run.sessions.get(profile)?.data ?? null) : null;
  const context = await openSessionContext(run.browser, contextOptionsFor(viewport, baseUrlOf(run.options)), session);

  return { context, page: await context.newPage() };
};

export const landedOnLoginPage = (run: ICaptureRun, page: Page, profile: string | null): boolean => {
  const authProfile = profile ? run.options.auth?.profiles[profile] : undefined;

  return authProfile ? isOnLoginUrl(page.url(), authProfile, baseUrlOf(run.options)) : false;
};

export const reportLoginRedirect = (run: ICaptureRun, profile: string, targetId: string): void => {
  const message = expiredSessionMessage(profile);

  run.errors.push({ code: 'auth-expired', message, target: targetId });
  run.options.logger?.error(`${targetId}: ${message}`);
};

export const timeoutOf = (options: ICaptureOptions): number => options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

export const baseUrlOf = (options: ICaptureOptions): string | undefined =>
  options.baseUrl ?? options.context?.baseUrl ?? undefined;
