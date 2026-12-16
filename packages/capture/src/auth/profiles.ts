import type { IAuthConfig, IAuthProfile, IUiauditConfig } from '@uiaudit/core';

export const profileFromConfig = (config: IUiauditConfig, profileName: string): IAuthProfile => {
  const profile = config.auth?.profiles[profileName];

  if (!profile) {
    throw new Error(`Unknown auth profile '${profileName}'. Add it under auth.profiles in your config.`);
  }

  return profile;
};

export const profileNameFor = (requested: string | null | undefined, auth: IAuthConfig | undefined): string | null => {
  if (requested === null) {
    return null;
  }

  return requested ?? auth?.default ?? null;
};
