import type { Browser, BrowserContext, BrowserContextOptions, Page } from 'playwright';
import { readSessionStorage, restoreSessionStorage } from '../extract/index';
import type { ISessionData, TSessionStorageByOrigin } from '../types/index';

export const openSessionContext = async (
  browser: Browser,
  options: BrowserContextOptions,
  session: ISessionData | null,
): Promise<BrowserContext> => {
  const context = await browser.newContext(session ? { ...options, storageState: session.storageState } : options);

  if (session?.sessionStorage) {
    await context.addInitScript(restoreSessionStorage, session.sessionStorage);
  }

  return context;
};

const collectSessionStorage = async (context: BrowserContext): Promise<TSessionStorageByOrigin> => {
  const byOrigin: TSessionStorageByOrigin = {};

  for (const page of context.pages()) {
    const snapshot = await page.evaluate(readSessionStorage).catch(() => null);

    if (snapshot && Object.keys(snapshot.items).length > 0) {
      byOrigin[snapshot.origin] = { ...byOrigin[snapshot.origin], ...snapshot.items };
    }
  }

  return byOrigin;
};

export const captureSessionData = async (
  context: BrowserContext,
  persistSessionStorage?: boolean,
): Promise<ISessionData> => {
  const storageState = await context.storageState();

  if (!persistSessionStorage) {
    return { storageState };
  }

  return { storageState, sessionStorage: await collectSessionStorage(context) };
};

export const pageOf = async (context: BrowserContext): Promise<Page> => context.pages()[0] ?? context.newPage();
