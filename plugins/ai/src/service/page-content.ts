import type { IAuditSession, IFlowRun, IPageSnapshot, ITextUnit, IUINode, TPageDef, TProductContext } from '@uiaudit/core';
import {
  CROSS_PAGE_LABEL_ROLES,
  FLOW_HEADING,
  MAX_CROSS_PAGE_LABELS,
  MAX_NODE_TEXT_LENGTH,
  MAX_PROMPT_NODES,
  PAGE_CONTEXT_HEADING,
  PAGE_NODES_HEADING,
  PAGE_TEXT_HEADING,
} from '../constants/index.js';

const quote = (text: string): string => JSON.stringify(text.replace(/\s+/g, ' ').trim().slice(0, MAX_NODE_TEXT_LENGTH));

const isWorthListing = (node: IUINode): boolean => node.interactive || node.text.trim().length > 0 || node.tag === 'img' || node.tag === 'svg';

const nodeLine = (node: IUINode): string => `${node.id} ${node.tag}${node.role ? `[${node.role}]` : ''} ${quote(node.text)}`;

const textLine = (unit: ITextUnit): string => `${unit.id} ${unit.role}${unit.locked ? ' locked' : ''} ${JSON.stringify(unit.text)}`;

const pageDefFor = (context: TProductContext | null, pageId: string): TPageDef | undefined =>
  context?.pages.find((page) => page.id === pageId);

const pageDefLines = (page: TPageDef | undefined): string[] => {
  if (!page) return [];
  return [
    page.purpose ? `Purpose: ${page.purpose}` : '',
    page.primaryAction ? `Primary action: ${page.primaryAction}` : '',
    page.mustShow.length > 0 ? `Must show: ${page.mustShow.join(', ')}` : '',
    page.arrivesFrom.length > 0 ? `Arrives from: ${page.arrivesFrom.join(', ')}` : '',
  ].filter((line) => line.length > 0);
};

export const renderPageSection = (snapshot: IPageSnapshot, context: TProductContext | null): string =>
  [
    `${PAGE_CONTEXT_HEADING}: ${snapshot.pageId} (${snapshot.viewport.name})`,
    `Title: ${snapshot.title}`,
    `URL: ${snapshot.url}`,
    ...pageDefLines(pageDefFor(context, snapshot.pageId)),
    PAGE_NODES_HEADING,
    ...snapshot.nodes.filter(isWorthListing).slice(0, MAX_PROMPT_NODES).map(nodeLine),
    PAGE_TEXT_HEADING,
    ...snapshot.text.map(textLine),
  ].join('\n');

const labelCounts = (session: IAuditSession): Map<string, Set<string>> => {
  const counts = new Map<string, Set<string>>();
  const roles: readonly string[] = CROSS_PAGE_LABEL_ROLES;
  for (const page of session.pages) {
    for (const unit of page.text.filter((candidate) => roles.includes(candidate.role))) {
      const pages = counts.get(unit.text) ?? new Set<string>();
      pages.add(page.pageId);
      counts.set(unit.text, pages);
    }
  }
  return counts;
};

export const crossPageExcerpts = (session: IAuditSession | null, pages: IPageSnapshot[]): string[] => {
  if (!session || session.pageIds().length < 2 || pages.length === 0) return [];
  const counts = labelCounts(session);
  const labels = new Set(pages.flatMap((page) => page.text.map((unit) => unit.text)).filter((text) => counts.has(text)));
  return [...labels]
    .slice(0, MAX_CROSS_PAGE_LABELS)
    .map((label) => `The label ${JSON.stringify(label)} is used on ${counts.get(label)?.size ?? 0} of ${session.pageIds().length} pages.`);
};

const stepLine = (flow: IFlowRun, index: number): string => {
  const step = flow.steps[index];
  if (!step) return '';
  const trigger = step.triggerLabel ? `, reached by ${JSON.stringify(step.triggerLabel)}` : '';
  const action = step.actionTaken ? `, then: ${step.actionTaken}` : '';
  const error = step.error ? `, error: ${step.error}` : '';
  return `Step ${index}: page ${step.pageId}${trigger}${action}${error}`;
};

export const renderFlowHeader = (flow: IFlowRun): string =>
  [`${FLOW_HEADING}: ${flow.name}`, `Goal: ${flow.goal}`, ...flow.steps.map((_, index) => stepLine(flow, index))].join('\n');
