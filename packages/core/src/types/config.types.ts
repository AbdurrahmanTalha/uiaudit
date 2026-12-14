import type { IPageLike, IPluginDefinition, TRuleSetting } from './plugin.types.js';
import type { IViewport } from './snapshot.types.js';

export type TViewportPreset = 'mobile' | 'tablet' | 'desktop';
export type TViewportSpec = TViewportPreset | IViewport;
export type TLoggedInCheck = { selector: string } | { urlExcludes: string } | ((page: IPageLike) => Promise<boolean>);

export interface IAuthProfile {
  loginUrl?: string;
  loggedInCheck: TLoggedInCheck;
  setup?: (page: IPageLike, env: NodeJS.ProcessEnv) => Promise<void>;
  storageStateEnv?: string;
  maxAge?: string;
  persistSessionStorage?: boolean;
}

export interface IAuthConfig {
  default?: string;
  profiles: Record<string, IAuthProfile>;
}

export interface ISourceConfig {
  use: string;
  [opt: string]: unknown;
}

export interface IOverrideConfig {
  pages: string[];
  rules: Record<string, TRuleSetting>;
}

export interface IIgnoreConfig {
  selector?: string;
  pages?: string[];
  rules?: string[];
}

export interface ICaptureConfig {
  concurrency?: number;
  timeoutMs?: number;
  screenshots?: boolean;
  states?: boolean;
}

export interface IAiConfig {
  severityCeiling?: 'error' | 'warning' | 'info';
}

export interface IUiauditConfig {
  context?: string;
  baseUrl?: string;
  sources?: ISourceConfig[];
  viewports?: TViewportSpec[];
  auth?: IAuthConfig;
  plugins?: IPluginDefinition[];
  extends?: string[];
  rules?: Record<string, TRuleSetting>;
  overrides?: IOverrideConfig[];
  ignore?: IIgnoreConfig[];
  settings?: Record<string, Record<string, unknown>>;
  baseline?: string;
  cacheDir?: string;
  maxWarnings?: number;
  ai?: IAiConfig;
  capture?: ICaptureConfig;
}
