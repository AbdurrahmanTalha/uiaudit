import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import type { TGlossaryEntry, TLockedRule, TProductContext } from '@uiaudit/core';
import { GLOBAL_CONTEXT_HEADING, MISSING_REFERENCE_TEXT, NO_CONTEXT_TEXT } from '../constants/index.js';

const referenceCache = new Map<string, string>();

const readReference = (path: string, cwd: string): string => {
  const absolute = isAbsolute(path) ? path : resolve(cwd, path);
  const cached = referenceCache.get(absolute);
  if (cached !== undefined) return cached;
  const content = existsSync(absolute) ? readFileSync(absolute, 'utf8') : MISSING_REFERENCE_TEXT;
  referenceCache.set(absolute, content);
  return content;
};

const glossaryLine = (entry: TGlossaryEntry): string => {
  const parts = [`- ${entry.term}`];
  if (entry.avoid.length > 0) parts.push(`avoid: ${entry.avoid.join(', ')}`);
  if (entry.short) parts.push(`short form: ${entry.short}`);
  if (entry.abbreviation) parts.push(`abbreviation: ${entry.abbreviation} (${entry.abbreviationPolicy})`);
  return parts.join('; ');
};

const lockedLine = (rule: TLockedRule): string => ('selector' in rule ? `- selector ${rule.selector}` : `- pattern ${rule.pattern}`);

const section = (title: string, lines: string[]): string[] => (lines.length > 0 ? [`## ${title}`, ...lines, ''] : []);

const referenceSections = (context: TProductContext, cwd: string): string[] =>
  context.references.flatMap((path) => [`## Reference: ${path}`, readReference(path, cwd), '']);

export const renderGlobalContext = (context: TProductContext | null, cwd: string): string => {
  if (!context) return `${GLOBAL_CONTEXT_HEADING}\n${NO_CONTEXT_TEXT}`;
  const { product, audience, voice } = context;
  return [
    GLOBAL_CONTEXT_HEADING,
    `Product: ${product.name} - ${product.purpose} (domain: ${product.domain})`,
    `Audience: ${audience.who}; target reading grade ${audience.readingLevel}; locale ${audience.locale}`,
    `Voice: ${voice.tone}`,
    '',
    ...section('Voice rules', voice.rules.map((rule) => `- ${rule}`)),
    ...section('Glossary', context.glossary.map(glossaryLine)),
    ...section('Distinct (not the same thing)', context.distinct.map((pair) => `- ${pair.join(' / ')}`)),
    ...section('Locked text (never rewrite)', context.locked.map(lockedLine)),
    ...referenceSections(context, cwd),
  ].join('\n');
};
