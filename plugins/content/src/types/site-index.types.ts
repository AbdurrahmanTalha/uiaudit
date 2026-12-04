import type { TTextRole } from '@uiaudit/core';
import type { IAbbreviationDefinition, ITermOccurrence } from './terms.types.js';

export interface ISiteIndexPage {
  pageId: string;
  url: string;
  urlKey: string;
  title: string;
  heading: string | null;
  headingUnitId: string | null;
  titleUnitId: string | null;
  unitIds: string[];
}

export interface IActionLabel {
  text: string;
  norm: string;
  unitId: string;
  nodeId: string;
  pageId: string;
  role: TTextRole;
}

export interface INavItem {
  text: string;
  destination: string | null;
  unitId: string;
  nodeId: string;
}

export interface INavSnapshot {
  pageId: string;
  top: number | null;
  items: INavItem[];
}

export interface ISiteIndex {
  viewport: string | null;
  pages: ISiteIndexPage[];
  pageByUrl: Record<string, string>;
  components: Record<string, string[]>;
  terms: Record<string, ITermOccurrence[]>;
  definitions: IAbbreviationDefinition[];
  actions: Record<string, IActionLabel[]>;
  nav: Record<string, INavSnapshot>;
}

export interface IDestinationLink {
  key: string;
  unitId: string;
  pageId: string;
}
