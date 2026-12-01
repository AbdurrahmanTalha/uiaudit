import { stableHash } from '@uiaudit/core';
import type { IPageSnapshot, TProductContext } from '@uiaudit/core';
import { EXCERPTS_HEADING, SCHEMA_HEADING, SYSTEM_INSTRUCTIONS, TASK_HEADING } from '../constants/index.js';
import type { IPromptInput, IPromptPlan, IScreenshot, ITextPart, TPromptPart } from '../types/index.js';
import { renderGlobalContext } from './global-context.js';
import { crossPageExcerpts, renderFlowHeader, renderPageSection } from './page-content.js';
import { loadScreenshot } from './screenshot.js';

const text = (value: string, cache = false): ITextPart => (cache ? { kind: 'text', text: value, cache } : { kind: 'text', text: value });

interface IRenderedPage {
  parts: TPromptPart[];
  screenshotHash: string | null;
}

const renderPage = (snapshot: IPageSnapshot, context: TProductContext | null, cwd: string, label: string): IRenderedPage => {
  const screenshot: IScreenshot | null = loadScreenshot(snapshot, cwd);
  const body = `${label}${renderPageSection(snapshot, context)}`;
  return { parts: screenshot ? [text(body), screenshot.image] : [text(body)], screenshotHash: screenshot?.hash ?? null };
};

const renderedPages = (input: IPromptInput): IRenderedPage[] => {
  const pages = input.pages.map((snapshot) => renderPage(snapshot, input.context, input.cwd, ''));
  const steps = (input.flow?.steps ?? []).map((step, index) => renderPage(step.snapshot, input.context, input.cwd, `Step ${index}\n`));
  return [...pages, ...steps];
};

const excerptPart = (excerpts: string[]): TPromptPart[] =>
  excerpts.length > 0 ? [text([EXCERPTS_HEADING, ...excerpts.map((line) => `- ${line}`)].join('\n'))] : [];

const taskPart = (input: IPromptInput): ITextPart => {
  const schema = input.jsonSchema ? `\n\n${SCHEMA_HEADING}\n${JSON.stringify(input.jsonSchema)}` : '';
  return text(`${TASK_HEADING}\n${input.prompt}${schema}`);
};

export const buildSystemParts = (context: TProductContext | null, cwd: string): ITextPart[] => [
  text(SYSTEM_INSTRUCTIONS),
  text(renderGlobalContext(context, cwd), true),
];

const partFingerprint = (part: TPromptPart): string => (part.kind === 'text' ? part.text : '');

export const buildPrompt = (input: IPromptInput): IPromptPlan => {
  const pages = renderedPages(input);
  const excerpts = [...input.excerpts, ...crossPageExcerpts(input.session, input.pages)];
  const flowHeader = input.flow ? [text(renderFlowHeader(input.flow))] : [];
  const system = buildSystemParts(input.context, input.cwd);
  const user: TPromptPart[] = [...flowHeader, ...pages.flatMap((page) => page.parts), ...excerptPart(excerpts), taskPart(input)];
  const screenshotHashes = pages.map((page) => page.screenshotHash);
  const fingerprint = stableHash(JSON.stringify([system.map(partFingerprint), user.map(partFingerprint), screenshotHashes]));
  return { system, user, fingerprint };
};
