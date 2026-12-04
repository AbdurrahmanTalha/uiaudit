export interface ISyntaxNode {
  type: string;
  value?: string;
  children?: ISyntaxNode[];
}

export interface IEqualityFinding {
  actual: string;
  expected: string[];
  reason: string;
  offset: number;
}

export interface IVFileMessageLike {
  actual?: string | null;
  expected?: string[] | null;
  reason: string;
  place?: { start?: { offset?: number }; offset?: number } | null;
}
