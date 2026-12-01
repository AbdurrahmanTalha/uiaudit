import type { z } from 'zod';
import type { conceptConfirmationSchema } from '../validators/concept-confirmation.validators.js';
import type { ITermOccurrence } from './terms.types.js';

export type TEvidenceKind =
  | 'defined-inline'
  | 'abbreviation'
  | 'same-destination'
  | 'title-vs-label'
  | 'glossary'
  | 'shortened'
  | 'spelling'
  | 'semantic';

export type TClusterStatus = 'candidate' | 'confirmed' | 'distinct';

export type TConceptConfirmation = z.infer<typeof conceptConfirmationSchema>;

export type TVariantMap = Record<string, ITermOccurrence[]>;

export interface IConceptEvidence {
  a: string;
  b: string;
  kind: TEvidenceKind;
}

export interface IConceptCluster {
  id: string;
  variants: TVariantMap;
  evidence: IConceptEvidence[];
  status: TClusterStatus;
  canonical?: string;
  label: string;
  reason?: string;
  glossaryTerm?: string;
}

export interface IConceptsAnalysis {
  clusters: IConceptCluster[];
}

export interface IClusterDraft {
  norms: string[];
  evidence: IConceptEvidence[];
  canonical?: string;
  reason?: string;
}

export interface IDistinctGuard {
  conflicts(left: readonly string[], right: readonly string[]): boolean;
}

export interface IUnconfirmedCluster {
  draft: IClusterDraft;
  strongParts: IClusterDraft[];
}

export interface IClusteringResult {
  confirmed: IClusterDraft[];
  unconfirmed: IUnconfirmedCluster[];
}

export interface IConfirmationResult {
  confirmed: IClusterDraft[];
  candidates: IClusterDraft[];
  distinct: IClusterDraft[];
}
