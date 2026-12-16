import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Document } from 'yaml';
import { parseDocument } from 'yaml';
import { ABBREVIATION_PATTERN } from '../constants/index';
import type { IAcceptOptions, IAcceptOutcome, TGlossaryCluster, TGlossaryDraft } from '../types/index';
import { writeTextFile } from '../utils/index';
import { findCluster, loadReview } from './review-file';

const readContextDocument = async (path: string): Promise<Document> =>
  parseDocument(existsSync(path) ? await readFile(path, 'utf8') : '');

const listAt = (doc: Document, key: string): unknown[] => {
  const value = (doc.toJS() as Record<string, unknown> | null)?.[key];

  return Array.isArray(value) ? value : [];
};

export const glossaryEntryFor = (cluster: TGlossaryCluster): TGlossaryDraft => {
  const others = cluster.variants.filter((variant) => variant !== cluster.canonical);
  const abbreviation = others.find((variant) => ABBREVIATION_PATTERN.test(variant));
  const avoid = others.filter((variant) => variant !== abbreviation);

  return abbreviation ? { term: cluster.canonical, avoid, abbreviation } : { term: cluster.canonical, avoid };
};

const termOf = (entry: unknown): string =>
  entry && typeof entry === 'object' && 'term' in entry && typeof entry.term === 'string'
    ? entry.term.toLowerCase()
    : '';

const acceptIntoGlossary = (doc: Document, cluster: TGlossaryCluster): void => {
  const entry = glossaryEntryFor(cluster);
  const kept = listAt(doc, 'glossary').filter((existing) => termOf(existing) !== entry.term.toLowerCase());

  doc.setIn(['glossary'], doc.createNode([...kept, entry]));
};

const sameSet = (a: unknown, b: string[]): boolean =>
  Array.isArray(a) && a.length === b.length && b.every((item) => a.includes(item));

const acceptAsDistinct = (doc: Document, cluster: TGlossaryCluster): void => {
  const existing = listAt(doc, 'distinct');

  if (existing.some((group) => sameSet(group, cluster.variants))) {
    return;
  }

  doc.setIn(['distinct'], doc.createNode([...existing, cluster.variants]));
};

export const acceptCluster = async (options: IAcceptOptions): Promise<IAcceptOutcome> => {
  const review = await loadReview(options.cwd);
  const found = findCluster(review, options.clusterId);

  const cluster = options.canonical
    ? { ...found, canonical: options.canonical, variants: [...new Set([options.canonical, ...found.variants])] }
    : found;

  const contextPath = resolve(options.cwd, options.contextPath);
  const doc = await readContextDocument(contextPath);

  if (options.distinct) {
    acceptAsDistinct(doc, cluster);
  } else {
    acceptIntoGlossary(doc, cluster);
  }

  await writeTextFile(contextPath, doc.toString());

  return { cluster, contextPath, mode: options.distinct ? 'distinct' : 'glossary' };
};
