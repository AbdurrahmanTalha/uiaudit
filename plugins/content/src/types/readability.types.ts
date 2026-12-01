export interface ITextStats {
  words: number;
  sentences: number;
  syllables: number;
  grade: number;
}

export interface IUnitReadability extends ITextStats {
  unitId: string;
  pageId: string;
}

export interface IPageReadability extends ITextStats {
  pageId: string;
}

export interface IReadabilityAnalysis {
  units: Record<string, IUnitReadability>;
  pages: Record<string, IPageReadability>;
}

export interface IRawTextStats {
  words: number;
  sentences: number;
  syllables: number;
}
