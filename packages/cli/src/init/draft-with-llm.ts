import type { ILlmService, IPageSnapshot } from '@uiaudit/core';
import { INIT_PROMPT_TEXT_LIMIT, PROMPT_TEXT_ROLES } from '../constants/index.js';
import type { ILlmContextDraft, IPageDraft } from '../types/index.js';
import { llmContextDraftSchema } from '../validators/index.js';

const pageSummary = (snapshot: IPageSnapshot): string => {
  const texts = snapshot.text
    .filter((unit) => PROMPT_TEXT_ROLES.includes(unit.role))
    .slice(0, INIT_PROMPT_TEXT_LIMIT)
    .map((unit) => `${unit.role}: ${unit.text}`);
  return [`page ${snapshot.pageId} (${snapshot.url}) "${snapshot.title}"`, ...texts.map((text) => `  ${text}`)].join('\n');
};

const draftPrompt = (snapshots: readonly IPageSnapshot[], pages: readonly IPageDraft[]): string =>
  [
    'You are drafting an audit context for a product UI. From the pages below, describe the product',
    '(name, purpose, domain), its likely audience and reading level (US grade), and for each page id',
    'its purpose and primary action. Only use page ids listed. Be brief and concrete.',
    '',
    ...snapshots.map(pageSummary),
    '',
    `Page ids: ${pages.map((page) => page.id).join(', ')}`,
  ].join('\n');

export const draftWithLlm = async (
  llm: ILlmService,
  snapshots: readonly IPageSnapshot[],
  pages: readonly IPageDraft[],
): Promise<ILlmContextDraft> => {
  const result = await llm.structured(llmContextDraftSchema, { prompt: draftPrompt(snapshots, pages), runs: 1 });
  return result.value;
};
