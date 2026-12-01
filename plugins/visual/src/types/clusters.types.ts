import type { IUINode } from '@uiaudit/core';

export type TStyleProperty = 'height' | 'radius' | 'padding' | 'fontSize' | 'fontWeight' | 'borderWidth';
export type TStyleSignature = Record<TStyleProperty, string>;

export interface IStyleGroup {
  signature: TStyleSignature;
  nodes: IUINode[];
  share: number;
  diffFromCanonical(): string;
}

export interface IComponentCluster {
  key: string;
  role: string;
  viewport: string;
  nodes: IUINode[];
  canonical: TStyleSignature;
  groups: IStyleGroup[];
  outliers(variantShare: number): IStyleGroup[];
}

export interface IComponentClusters {
  all(): IComponentCluster[];
  byKey(key: string, viewport?: string): IComponentCluster | undefined;
  primaryButtons(pageId: string, viewport?: string): IUINode[];
}

export interface IStyledNode {
  node: IUINode;
  signature: TStyleSignature;
  signatureKey: string;
}
