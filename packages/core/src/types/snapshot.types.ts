import type { IUINode, TSuppressionKind } from './node.types.js';

export type TTextRole =
  | 'title'
  | 'heading'
  | 'body'
  | 'button'
  | 'link'
  | 'nav'
  | 'label'
  | 'placeholder'
  | 'helper'
  | 'error'
  | 'empty-state'
  | 'alt'
  | 'tooltip';

export type TAxeImpact = 'minor' | 'moderate' | 'serious' | 'critical' | null;

export interface ITextUnit {
  id: string;
  nodeId: string;
  pageId: string;
  role: TTextRole;
  text: string;
  section?: string;
  neighbours?: string[];
  destination?: string;
  locked: boolean;
}

export interface IViewport {
  name: string;
  width: number;
  height: number;
}

export interface ISnapshotExt {}

export interface ISuppressionDirective {
  id: string;
  rules: string[];
  kind: TSuppressionKind;
  reason?: string;
  nodeId: string | null;
  selector: string;
}

export interface IAxeViolationNode {
  target: string[];
  html: string;
  failureSummary?: string;
}

export interface IAxeViolation {
  id: string;
  impact: TAxeImpact;
  description: string;
  help: string;
  helpUrl: string;
  tags: string[];
  nodes: IAxeViolationNode[];
}

export interface IAxeResults {
  violations: IAxeViolation[];
  incomplete: IAxeViolation[];
}

export interface IPageSnapshot {
  pageId: string;
  url: string;
  title: string;
  viewport: IViewport;
  screenshot: string;
  html: string;
  htmlHash: string;
  nodes: IUINode[];
  text: ITextUnit[];
  a11y: IAxeResults | null;
  ext: Partial<ISnapshotExt> & Record<string, unknown>;
  suppressions: ISuppressionDirective[];
  file?: string;
  profile?: string | null;
}

export interface IFlowStep {
  pageId: string;
  snapshot: IPageSnapshot;
  actionTaken?: string;
  triggerLabel?: string;
  error?: string;
}

export interface IFlowRun {
  name: string;
  goal: string;
  viewport: IViewport;
  steps: IFlowStep[];
}
