export type TFormatKind = 'date' | 'time' | 'price' | 'number';

export interface IFormatPattern {
  name: string;
  pattern: RegExp;
}

export interface IFormatMatch {
  kind: TFormatKind;
  format: string;
  text: string;
  unitId: string;
  pageId: string;
}

export interface IFormatSpan {
  start: number;
  end: number;
  format: string;
  text: string;
}
