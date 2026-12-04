import type { z } from 'zod';
import type { IAuditSession, ILlmService, IPageSnapshot, IFlowRun, TProductContext } from '@uiaudit/core';
import type { IImagePart, ILlmProvider, ITextPart, TPromptPart } from './provider.types.js';

export type TSessionGetter = () => IAuditSession | null;
export type TAgreementKeysFn = (value: unknown) => string[];

export interface ILlmServiceOptions {
  context?: TProductContext | null;
  session?: TSessionGetter;
  cacheDir?: string | null;
  cwd?: string;
  runs?: number;
  maxTokens?: number;
}

export interface IAiLlmService extends ILlmService {
  readonly agreementThreshold: number;
  forSession(session: IAuditSession): IAiLlmService;
}

export interface IServiceState {
  provider: ILlmProvider;
  options: ILlmServiceOptions;
  session: TSessionGetter;
}

export interface IScreenshot {
  image: IImagePart;
  hash: string;
}

export interface IPagePromptInput {
  snapshot: IPageSnapshot;
  context: TProductContext | null;
}

export interface IPromptInput {
  prompt: string;
  session: IAuditSession | null;
  context: TProductContext | null;
  cwd: string;
  pages: IPageSnapshot[];
  flow: IFlowRun | null;
  excerpts: string[];
  jsonSchema?: Record<string, unknown>;
}

export interface IPromptPlan {
  system: ITextPart[];
  user: TPromptPart[];
  fingerprint: string;
}

export interface IGrounded<T> {
  value: T;
  dropped: number;
}

export interface IIdLookup {
  has(id: string): boolean;
}

export interface IRunOutcome {
  value: unknown;
  dropped: number;
  keys: string[];
}

export interface IAgreementSummary {
  agreement: Record<string, number>;
  agreed: Set<string>;
  best: IRunOutcome;
}

export interface ICachedStructured {
  value: unknown;
  agreement: Record<string, number>;
  droppedUngrounded: number;
}

export interface IResponseCache {
  read(key: string): Promise<ICachedStructured | null>;
  write(key: string, entry: ICachedStructured): Promise<void>;
}

export type TJsonRecord = Record<string, unknown>;

export interface IGroundCounter {
  dropped: number;
}

export interface IPruneScope {
  root: unknown;
  keysOf: TAgreementKeysFn;
  agreed: Set<string>;
}

export interface IRenderedPage {
  parts: TPromptPart[];
  screenshotHash: string | null;
}

export interface IRunJob {
  schema: z.ZodTypeAny;
  plan: IPromptPlan;
  jsonSchema: Record<string, unknown>;
  keysOf: TAgreementKeysFn;
  session: IAuditSession | null;
}
