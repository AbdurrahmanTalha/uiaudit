export type TTokenKind = 'color' | 'spacing' | 'fontSize' | 'radius' | 'fontFamily';
export type TNumericTokenKind = Exclude<TTokenKind, 'color' | 'fontFamily'>;
export type TTokenSource = 'dtcg' | 'root-variables' | 'none';

export interface INamedToken<T = string | number> {
  name: string;
  kind: TTokenKind;
  value: T;
}

export interface ISuppliedTokens {
  source: TTokenSource;
  tokens: INamedToken[];
}

export interface IValueUsage<T> {
  value: T;
  count: number;
  nodeIds: string[];
  pageIds: string[];
}

export interface INearValue {
  value: number;
  nearest: number;
  usage: IValueUsage<number>;
}

export interface INumericScale {
  kind: TNumericTokenKind;
  usages: IValueUsage<number>[];
  system: number[];
  near: INearValue[];
}

export interface ISpacingScale extends INumericScale {
  base: number;
}

export interface IColorGroup {
  canonical: IValueUsage<string>;
  members: IValueUsage<string>[];
}

export interface IColorScale {
  usages: IValueUsage<string>[];
  groups: IColorGroup[];
}

export interface ITokenAnalysis {
  supplied: ISuppliedTokens;
  colors: IColorScale;
  fontSizes: INumericScale;
  spacing: ISpacingScale;
  radii: INumericScale;
  fontFamilies: IValueUsage<string>[];
  colorGroups(threshold: number): IColorGroup[];
  tokenFor(kind: TTokenKind, value: string | number): string | null;
  describe(kind: TTokenKind, value: string | number): string;
}

export interface IValueSample<T> {
  value: T;
  nodeId: string;
  pageId: string;
}

export interface IDtcgGroup {
  [key: string]: unknown;
}

export interface IDtcgDimensionObject {
  value: number;
  unit: string;
}

export interface IFlatDtcgToken {
  path: string[];
  type: string | undefined;
  value: unknown;
}
