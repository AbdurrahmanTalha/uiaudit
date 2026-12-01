import type { BrowserContext } from 'playwright';

export type TStorageState = Awaited<ReturnType<BrowserContext['storageState']>>;
export type TSessionStorageByOrigin = Record<string, Record<string, string>>;
export type TSessionSource = 'env' | 'file' | 'setup' | 'login';

export interface ISessionData {
  storageState: TStorageState;
  sessionStorage?: TSessionStorageByOrigin;
}

export interface ISessionFile extends TStorageState {
  sessionStorage?: TSessionStorageByOrigin;
}

export interface IResolvedSession {
  profile: string;
  source: TSessionSource;
  data: ISessionData;
}

export interface IAuthCheckResult {
  profile: string;
  ok: boolean;
  source: TSessionSource | null;
  ageMs: number | null;
  expiresInMs: number | null;
  message: string;
}

export interface IAuthLoginResult {
  profile: string;
  path: string;
}

export interface IAuthRuntimeOptions {
  cwd: string;
  baseUrl?: string;
  verifyUrl?: string;
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
  headless?: boolean;
}
