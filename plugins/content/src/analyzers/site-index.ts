import type { IAuditSession, IPageSnapshot, ITextUnit } from '@uiaudit/core';
import { defineAnalyzer } from '@uiaudit/core';
import { ACTION_ROLES, ANALYZER_VERSION, SITE_INDEX_ANALYZER_ID } from '../constants/index';
import type {
  IAbbreviationDefinition,
  IActionLabel,
  INavSnapshot,
  ISiteIndex,
  ISiteIndexPage,
  ITermOccurrence,
} from '../types/index';
import {
  appendTo,
  comparableText,
  destinationKey,
  extractTerms,
  findDefinitions,
  isFollowableDestination,
  normalizeAbbreviation,
  normalizePhrase,
  normalizeTerm,
  primaryPages,
  primaryViewport,
  urlKey,
} from '../utils/index';

const nodeTag = (page: IPageSnapshot, nodeId: string): string | undefined =>
  page.nodes.find((node) => node.id === nodeId)?.tag;

const mainHeadingOf = (page: IPageSnapshot): ITextUnit | undefined => {
  const headings = page.text.filter((unit) => unit.role === 'heading');

  return headings.find((unit) => nodeTag(page, unit.nodeId) === 'h1') ?? headings[0];
};

const indexPage = (page: IPageSnapshot): ISiteIndexPage => {
  const heading = mainHeadingOf(page);
  const titleUnit = page.text.find((unit) => unit.role === 'title');

  return {
    pageId: page.pageId,
    url: page.url,
    urlKey: urlKey(page.url),
    title: page.title,
    heading: heading?.text ?? null,
    headingUnitId: heading?.id ?? null,
    titleUnitId: titleUnit?.id ?? null,
    unitIds: page.text.map((unit) => unit.id),
  };
};

const termOccurrencesOf = (unit: ITextUnit, order: number): ITermOccurrence[] =>
  extractTerms(unit.text, unit.role).map((term) => ({
    text: term.text,
    norm: normalizeTerm(term.text, term.kind),
    kind: term.kind,
    unitId: unit.id,
    nodeId: unit.nodeId,
    pageId: unit.pageId,
    role: unit.role,
    order,
    offset: term.offset,
    locked: unit.locked,
  }));

const groupTerms = (occurrences: ITermOccurrence[]): Record<string, ITermOccurrence[]> => {
  const terms: Record<string, ITermOccurrence[]> = {};

  for (const occurrence of occurrences) {
    appendTo(terms, occurrence.norm, occurrence);
  }

  return terms;
};

const definitionsOf = (unit: ITextUnit, order: number): IAbbreviationDefinition[] =>
  findDefinitions(unit.text).map((found) => ({
    abbreviation: found.abbreviation,
    abbreviationNorm: normalizeAbbreviation(found.abbreviation),
    phrase: found.phrase,
    phraseNorm: normalizePhrase(found.phrase),
    pageId: unit.pageId,
    unitId: unit.id,
    order,
    offset: found.offset,
  }));

const componentsOf = (pages: IPageSnapshot[]): Record<string, string[]> => {
  const components: Record<string, string[]> = {};

  for (const node of pages.flatMap((page) => page.nodes)) {
    if (node.role) {
      appendTo(components, node.role, node.id);
    }
  }

  return components;
};

const actionKeyOf = (unit: ITextUnit, page: IPageSnapshot): string | null => {
  if (!ACTION_ROLES.has(unit.role) || !isFollowableDestination(unit.destination)) {
    return null;
  }

  if (urlKey(unit.destination) === urlKey(page.url)) {
    return null;
  }

  return destinationKey(unit.destination);
};

const actionsOf = (pages: IPageSnapshot[]): Record<string, IActionLabel[]> => {
  const actions: Record<string, IActionLabel[]> = {};

  for (const page of pages) {
    for (const unit of page.text) {
      const key = actionKeyOf(unit, page);

      if (key === null) {
        continue;
      }

      const label = {
        text: unit.text,
        norm: comparableText(unit.text),
        unitId: unit.id,
        nodeId: unit.nodeId,
        pageId: page.pageId,
        role: unit.role,
      };

      appendTo(actions, key, label);
    }
  }

  return actions;
};

const navOf = (page: IPageSnapshot): INavSnapshot => {
  const units = page.text.filter((unit) => unit.role === 'nav');

  const tops = units
    .map((unit) => page.nodes.find((node) => node.id === unit.nodeId)?.box.y)
    .filter((top): top is number => top !== undefined);

  return {
    pageId: page.pageId,
    top: tops.length > 0 ? Math.min(...tops) : null,
    items: units.map((unit) => ({
      text: unit.text,
      destination: unit.destination ?? null,
      unitId: unit.id,
      nodeId: unit.nodeId,
    })),
  };
};

export const buildSiteIndex = (session: IAuditSession): ISiteIndex => {
  const pages = primaryPages(session);
  const ordered = pages.flatMap((page) => page.text.map((unit, order) => ({ unit, order })));

  return {
    viewport: primaryViewport(session),
    pages: pages.map(indexPage),
    pageByUrl: Object.fromEntries(pages.map((page) => [urlKey(page.url), page.pageId])),
    components: componentsOf(pages),
    terms: groupTerms(ordered.flatMap(({ unit, order }) => termOccurrencesOf(unit, order))),
    definitions: ordered.flatMap(({ unit, order }) => definitionsOf(unit, order)),
    actions: actionsOf(pages),
    nav: Object.fromEntries(pages.map((page) => [page.pageId, navOf(page)])),
  };
};

export const siteIndexAnalyzer = defineAnalyzer<ISiteIndex>({
  id: SITE_INDEX_ANALYZER_ID,
  version: ANALYZER_VERSION,
  cache: false,
  run: (session) => buildSiteIndex(session),
});
