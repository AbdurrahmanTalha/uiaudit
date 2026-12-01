import { stableHash } from '@uiaudit/core';
import type { IAuditSession, ILlmService } from '@uiaudit/core';
import { CONFIRMATION_AGREEMENT, CONFIRMATION_RUNS, DIFFERENT_CONCEPT_KEY, SAME_CONCEPT_KEY } from '../../constants/index.js';
import type {
  IClusterDraft,
  IConfirmationResult,
  ISiteIndex,
  IUnconfirmedCluster,
  TConceptConfirmation,
} from '../../types/index.js';
import { conceptConfirmationSchema } from '../../validators/index.js';
import { normalizeLooseTerm } from '../../utils/index.js';
import { confirmationExcerpts, confirmationPages, confirmationPrompt } from './confirmation-prompt.js';

const verdictKey = (value: TConceptConfirmation): string => (value.sameConcept ? SAME_CONCEPT_KEY : DIFFERENT_CONCEPT_KEY);

const agreementShare = (agreement: Record<string, number>, key: string): number => {
  const share = agreement[key];
  if (share === undefined) return 1;
  return share > 1 ? share / CONFIRMATION_RUNS : share;
};

const resolveNorm = (draft: IClusterDraft, index: ISiteIndex, name: string): string | undefined => {
  const members = new Set(draft.norms);
  if (members.has(name)) return name;
  const normalized = normalizeLooseTerm(name);
  if (members.has(normalized)) return normalized;
  return draft.norms.find((norm) => (index.terms[norm] ?? []).some((occurrence) => occurrence.text.toLowerCase() === name.toLowerCase()));
};

const groupDraft = (draft: IClusterDraft, index: ISiteIndex, names: string[], value: TConceptConfirmation): IClusterDraft | null => {
  const norms = [...new Set(names.map((name) => resolveNorm(draft, index, name)).filter((norm): norm is string => norm !== undefined))];
  if (norms.length < 2) return null;
  const members = new Set(norms);
  const canonical = value.canonical === undefined ? undefined : resolveNorm(draft, index, value.canonical);
  return {
    norms: norms.sort(),
    evidence: draft.evidence.filter((item) => members.has(item.a) && members.has(item.b)),
    ...(canonical !== undefined && members.has(canonical) ? { canonical } : {}),
    ...(value.reason ? { reason: value.reason } : {}),
  };
};

const confirmedGroups = (draft: IClusterDraft, index: ISiteIndex, value: TConceptConfirmation): IClusterDraft[] => {
  const groups = value.groups.length > 0 ? value.groups : value.sameConcept ? [draft.norms] : [];
  return groups.map((names) => groupDraft(draft, index, names, value)).filter((group): group is IClusterDraft => group !== null);
};

const askModel = async (llm: ILlmService, session: IAuditSession, index: ISiteIndex, draft: IClusterDraft) =>
  llm.structured(conceptConfirmationSchema, {
    prompt: confirmationPrompt(index, draft),
    pages: confirmationPages(index, draft),
    excerpts: confirmationExcerpts(session, index, draft),
    runs: CONFIRMATION_RUNS,
    agreementKeys: (value: TConceptConfirmation) => [verdictKey(value)],
    cacheKey: `concepts:${stableHash(draft.norms.join('|'))}`,
  });

const confirmOne = async (
  llm: ILlmService,
  session: IAuditSession,
  index: ISiteIndex,
  cluster: IUnconfirmedCluster,
  result: IConfirmationResult,
): Promise<void> => {
  const response = await askModel(llm, session, index, cluster.draft);
  const value = response.value;
  if (agreementShare(response.agreement, verdictKey(value)) < CONFIRMATION_AGREEMENT) {
    result.confirmed.push(...cluster.strongParts);
    result.candidates.push(cluster.draft);
    return;
  }
  const groups = confirmedGroups(cluster.draft, index, value);
  result.confirmed.push(...groups);
  if (groups.length === 0) result.distinct.push({ ...cluster.draft, ...(value.reason ? { reason: value.reason } : {}) });
};

export const confirmClusters = async (
  unconfirmed: readonly IUnconfirmedCluster[],
  session: IAuditSession,
  index: ISiteIndex,
  llm: ILlmService | undefined,
): Promise<IConfirmationResult> => {
  const result: IConfirmationResult = { confirmed: [], candidates: [], distinct: [] };
  for (const cluster of unconfirmed) {
    if (llm) {
      await confirmOne(llm, session, index, cluster, result);
      continue;
    }
    result.confirmed.push(...cluster.strongParts);
    result.candidates.push(cluster.draft);
  }
  return result;
};
