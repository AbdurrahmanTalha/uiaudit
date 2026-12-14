import type { IPageSnapshot, IPluginDefinition, TGlossaryEntry, TProductContextInput } from '@uiaudit/core';

export interface IInitOptions {
  cwd: string;
  target: string;
  force: boolean;
  limit?: number;
  depth?: number;
}

export interface IInitInputs {
  snapshots: IPageSnapshot[];
  baseUrl?: string;
  plugins: IPluginDefinition[];
}

export interface IPageDraft {
  id: string;
  url: string;
  title: string;
  primaryAction?: string;
}

export interface IInitDraft {
  context: TProductContextInput;
  sourceTargets: string[];
  baseUrl?: string;
}

export interface IInitOutcome {
  configPath: string;
  contextPath: string;
  wroteConfig: boolean;
  wroteContext: boolean;
  pages: number;
  glossary: number;
  gitignoreUpdated: boolean;
}

export type TGlossaryDraft = Pick<TGlossaryEntry, 'term' | 'avoid' | 'abbreviation'>;

export interface IPluginImport {
  variable: string;
  module: string;
}
