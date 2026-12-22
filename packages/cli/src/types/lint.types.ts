import type { ICapturer, IEngineRun, IPageSnapshot, IPluginDefinition, IUiauditConfig, TLogger } from '@uiaudit/core';
import type { TFormatId } from './format.types';

export interface IRunConfig {
  config: IUiauditConfig;
  path: string | null;
  zeroConfig: boolean;
  plugins: IPluginDefinition[];
}

export interface IRunConfigOverrides {
  viewports?: string[];
  contextPath?: string;
  maxWarnings?: number;
  noCache?: boolean;
}

export interface ILintTargetsOptions extends IRunConfigOverrides {
  cwd: string;
  targets?: string[];
  configPath?: string;
  format?: TFormatId | string;
  rules?: string[];
  onlyPlugins?: string[];
  baselinePath?: string | false;
  html?: string;
  htmlName?: string;
  profile?: string | null;
  quiet?: boolean;
  color?: boolean;
  outDir?: string;
  logger?: TLogger;
  selectPages?: (pages: IPageSnapshot[]) => IPageSnapshot[];
}

export interface ILintTargetsResult extends IEngineRun {
  output: string | null;
  snapshots: IPageSnapshot[];
  runConfig: IRunConfig;
}

export interface ILoggerOptions {
  quiet?: boolean;
  hideNotices?: boolean;
}

export interface ILintFlags {
  rule?: string[];
  format?: string;
  output?: string;
  maxWarnings?: number;
  quiet?: boolean;
  viewports?: string[];
  baseline?: string;
  context?: string;
  config?: string;
  cache?: boolean;
  profile?: string;
}

export interface IRecordingCapturer extends ICapturer {
  snapshots(): IPageSnapshot[];
}

export interface IInlineHtmlFile {
  path: string;
  cleanup(): Promise<void>;
}
