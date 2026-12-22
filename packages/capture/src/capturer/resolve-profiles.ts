import type { ICaptureError, ICaptureOptions } from '@uiaudit/core';
import type { Browser } from 'playwright';
import { AuthExpiredError, resolveSession } from '../auth/index';
import { baseUrlOf } from '../tasks/index';
import type { IResolvedSession, IResolvedTarget } from '../types/index';
import { errorMessage, logFailure } from '../utils/index';

const profilesInUse = (targets: IResolvedTarget[]): string[] => [
  ...new Set(targets.map((resolved) => resolved.profile).filter((profile): profile is string => profile !== null)),
];

const resolveOneProfile = async (
  browser: Browser,
  profileName: string,
  targets: IResolvedTarget[],
  options: ICaptureOptions,
): Promise<IResolvedSession> => {
  const profile = options.auth?.profiles[profileName];

  if (!profile) {
    throw new AuthExpiredError(profileName, `Unknown auth profile '${profileName}'.`);
  }

  const verifyUrl = targets.find((resolved) => resolved.profile === profileName)?.url;

  return resolveSession(browser, profileName, profile, {
    cwd: options.cwd,
    baseUrl: baseUrlOf(options),
    verifyUrl,
    timeoutMs: options.timeoutMs,
  });
};

export const resolveProfiles = async (
  browser: Browser,
  targets: IResolvedTarget[],
  options: ICaptureOptions,
): Promise<{ sessions: Map<string, IResolvedSession>; failures: Map<string, ICaptureError> }> => {
  const sessions = new Map<string, IResolvedSession>();
  const failures = new Map<string, ICaptureError>();

  for (const profileName of profilesInUse(targets)) {
    try {
      sessions.set(profileName, await resolveOneProfile(browser, profileName, targets, options));
      options.log?.(`Auth profile '${profileName}' ready.`);
    } catch (error) {
      const message = errorMessage(error);

      failures.set(profileName, { code: 'auth-expired', message });
      logFailure(options.log, `login '${profileName}'`, message);
    }
  }

  return { sessions, failures };
};
