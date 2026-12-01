import type { Browser } from 'playwright';
import type { IAuthProfile } from '@uiaudit/core';
import { waitForQuiet } from '../browser/index.js';
import type { IAuthRuntimeOptions, ISessionData } from '../types/index.js';
import { captureSessionData, openSessionContext } from './session-context.js';
import { sessionFilePath, writeSessionFile } from './session-file.js';

export const runSetup = async (
  browser: Browser,
  profileName: string,
  profile: IAuthProfile,
  options: IAuthRuntimeOptions,
): Promise<ISessionData> => {
  if (!profile.setup) throw new Error(`Auth profile '${profileName}' has no setup function`);
  const context = await openSessionContext(browser, { baseURL: options.baseUrl, ignoreHTTPSErrors: true }, null);
  try {
    const page = await context.newPage();
    await profile.setup(page, options.env ?? process.env);
    await waitForQuiet(page);
    const data = await captureSessionData(context, profile.persistSessionStorage);
    await writeSessionFile(sessionFilePath(options.cwd, profileName), data);
    return data;
  } finally {
    await context.close().catch(() => undefined);
  }
};
