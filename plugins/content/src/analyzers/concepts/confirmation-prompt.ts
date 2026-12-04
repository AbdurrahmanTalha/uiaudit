import type { IAuditSession } from '@uiaudit/core';
import { CONFIRMATION_EXCERPT_LIMIT } from '../../constants/index.js';
import type { IClusterDraft, ISiteIndex, ITermOccurrence } from '../../types/index.js';
import { plural, quoted, unique } from '../../utils/index.js';

const occurrencesOf = (index: ISiteIndex, norm: string): ITermOccurrence[] => index.terms[norm] ?? [];

const describeVariant = (index: ISiteIndex, norm: string): string => {
  const occurrences = occurrencesOf(index, norm);
  const pages = unique(occurrences.map((occurrence) => occurrence.pageId));
  const roles = unique(occurrences.map((occurrence) => occurrence.role));
  return `- ${quoted(occurrences[0]?.text ?? norm)} (id ${quoted(norm)}): ${plural(occurrences.length, 'use')} on ${pages.join(', ')}; roles ${roles.join(', ')}`;
};

const excerptOf = (session: IAuditSession, occurrence: ITermOccurrence): string => {
  const unit = session.text(occurrence.unitId);
  const section = unit?.section ? ` [section: ${unit.section}]` : '';
  const destination = unit?.destination ? ` [links to: ${unit.destination}]` : '';
  const neighbours = unit?.neighbours?.length ? ` [nearby: ${unit.neighbours.join(' | ')}]` : '';
  return `${occurrence.pageId} (${occurrence.role}): ${unit?.text ?? occurrence.text}${section}${destination}${neighbours}`;
};

export const confirmationExcerpts = (session: IAuditSession, index: ISiteIndex, draft: IClusterDraft): string[] =>
  draft.norms.flatMap((norm) => occurrencesOf(index, norm).slice(0, CONFIRMATION_EXCERPT_LIMIT).map((occurrence) => excerptOf(session, occurrence)));

export const confirmationPages = (index: ISiteIndex, draft: IClusterDraft): string[] =>
  unique(draft.norms.flatMap((norm) => occurrencesOf(index, norm).map((occurrence) => occurrence.pageId)));

export const confirmationPrompt = (index: ISiteIndex, draft: IClusterDraft): string =>
  [
    'These names appear on one site and might refer to the same concept.',
    'Decide whether they name the same thing. If only some do, list the groups that do, using the ids given.',
    'Suggest one canonical name for each concept and give a short reason.',
    'Variants:',
    ...draft.norms.map((norm) => describeVariant(index, norm)),
    `Evidence: ${draft.evidence.map((item) => `${item.a} ~ ${item.b} (${item.kind})`).join('; ')}`,
  ].join('\n');
