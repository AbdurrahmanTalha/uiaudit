import type { IAuthConfig, IUiauditConfig } from './config.types.js';
import type { TProductContext } from './context.types.js';
import type { IExtractorDefinition, ILintResult, ITarget } from './plugin.types.js';
import type { IFlowRun, IPageSnapshot, IViewport } from './snapshot.types.js';

export type TExitCode = 0 | 1 | 2;
export type TCaptureErrorCode = 'auth-expired' | 'capture-failed' | 'navigation-failed';

export interface ICaptureOptions {
  cwd: string;
  viewports: IViewport[];
  extractors: IExtractorDefinition<unknown>[];
  context: TProductContext | null;
  auth?: IAuthConfig;
  cacheDir?: string;
  outDir: string;
  concurrency?: number;
  timeoutMs?: number;
  screenshots?: boolean;
  states?: boolean;
  a11y?: boolean;
  baseUrl?: string;
  log?: (msg: string) => void;
}

export interface ICaptureError {
  code: TCaptureErrorCode;
  message: string;
  target?: string;
}

export interface ICaptureResult {
  pages: IPageSnapshot[];
  flows: IFlowRun[];
  errors: ICaptureError[];
}

export interface ICapturer {
  capture(targets: ITarget[], opts: ICaptureOptions): Promise<ICaptureResult>;
  close(): Promise<void>;
}

export interface IPreCapturedSnapshots {
  pages: IPageSnapshot[];
  flows?: IFlowRun[];
}

export interface ILintOptions {
  cwd: string;
  config: IUiauditConfig;
  context?: TProductContext | null;
  capturer?: ICapturer;
  targets?: ITarget[];
  snapshots?: IPreCapturedSnapshots;
  onlyRules?: string[];
  onlyPlugins?: string[];
  ai?: boolean;
  baselinePath?: string | false;
  outDir?: string;
  log?: (msg: string) => void;
  version?: string;
}

export interface IEngineRun {
  result: ILintResult;
  exitCode: TExitCode;
}
