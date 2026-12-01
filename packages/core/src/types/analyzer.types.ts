export interface IAnalyzerRunOptions {
  cacheDir?: string;
  settings?: Record<string, Record<string, unknown>>;
}

export interface IAnalyzerOutcome {
  results: Record<string, unknown>;
  failures: Record<string, Error>;
}
