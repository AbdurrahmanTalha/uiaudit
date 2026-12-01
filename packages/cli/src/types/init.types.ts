import type { ILlmService, IPageSnapshot, IPluginDefinition, TGlossaryEntry, TPageDef, TProductContextInput } from '@uiaudit/core';

export interface IInitOptions {
  cwd: string;
  target: string;
  force: boolean;
  ai?: boolean;
  limit?: number;
  depth?: number;
}

export interface IInitInputs {
  snapshots: IPageSnapshot[];
  baseUrl?: string;
  plugins: IPluginDefinition[];
  llm?: ILlmService;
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
  usedLlm: boolean;
}

export interface ILlmContextDraft {
  product: { name: string; purpose: string; domain: string };
  audience: { who: string; readingLevel: number };
  pages: Pick<TPageDef, 'id' | 'purpose' | 'primaryAction'>[];
}

export type TGlossaryDraft = Pick<TGlossaryEntry, 'term' | 'avoid' | 'abbreviation'>;

export interface IPluginImport {
  variable: string;
  module: string;
}
