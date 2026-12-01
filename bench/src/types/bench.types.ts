export type TFaultCategory = 'physical' | 'communicational' | 'content' | 'accessibility';

export type TPageId = 'home' | 'services' | 'contact';

export type TSiteScope = 'site';

export interface IBrandTheme {
  name: string;
  brand: string;
  brandHover: string;
  font: string;
}

export interface IPageDraft {
  id: TPageId;
  css: string[];
  copy: Record<string, string>;
  navOrder: TPageId[];
  extras: string[];
  imageAlt: string | null;
  nameFieldLabelled: boolean;
}

export interface ISiteDraft {
  theme: IBrandTheme;
  services: string[];
  pages: Record<TPageId, IPageDraft>;
}

export interface IGroundTruthLabel {
  faultId: string;
  ruleIds: string[];
  category: TFaultCategory;
  pageId: TPageId | TSiteScope;
}

export interface IFaultDefinition {
  id: string;
  category: TFaultCategory;
  ruleIds: string[];
  pages: TPageId[];
  slot: string;
  siteWide?: boolean;
  apply(site: ISiteDraft, pageId: TPageId): void;
}

export interface IInjectedFault {
  faultId: string;
  pageId: TPageId;
}

export interface IBenchCase {
  id: string;
  site: ISiteDraft;
  faults: IInjectedFault[];
  labels: IGroundTruthLabel[];
}

export interface IObservedIssue {
  ruleId: string;
  category: string;
  pages: string[];
  message: string;
}

export interface ICaseOutcome {
  caseId: string;
  labels: IGroundTruthLabel[];
  issues: IObservedIssue[];
  matchedLabels: IGroundTruthLabel[];
  missedLabels: IGroundTruthLabel[];
  matchedIssues: IObservedIssue[];
  falsePositives: IObservedIssue[];
  durationMs: number;
}

export interface IRecallRow {
  key: string;
  detected: number;
  total: number;
  recall: number | null;
}

export interface IPrecisionRow {
  key: string;
  matched: number;
  falsePositives: number;
  precision: number | null;
}

export interface IOverallScore {
  labels: number;
  detectedLabels: number;
  issues: number;
  matchedIssues: number;
  falsePositives: number;
  precision: number | null;
  recall: number | null;
  f1: number | null;
}

export interface IBenchReport {
  generatedAt: string;
  seed: number;
  cases: number;
  cleanCases: number;
  pagesPerCase: number;
  durationMs: number;
  overall: IOverallScore;
  recallByCategory: IRecallRow[];
  recallByFault: IRecallRow[];
  precisionByRule: IPrecisionRow[];
  cleanCaseFalsePositives: number;
  falsePositiveSamples: IObservedIssue[];
  missedSamples: IGroundTruthLabel[];
}

export interface IScoreInput {
  seed: number;
  pagesPerCase: number;
  durationMs: number;
}

export interface IBenchOptions {
  seed: number;
  cases: number;
  faultsPerCase: number;
  cleanEvery: number;
  outDir: string;
}

export type TRandom = () => number;
