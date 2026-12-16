import type { IAuditSession, TProductContext } from '@uiaudit/core';
import { ESCALATING_PROBLEMS, PROBLEM_LABELS } from '../../constants/index';
import type {
  IConceptCluster,
  IConceptJudgement,
  IOccurrenceVerdict,
  IVariantBreakdown,
  TOccurrenceProblem,
} from '../../types/index';
import { mostCommon, plural, quoted, unique } from '../../utils/index';

const problemCounts = (verdicts: IOccurrenceVerdict[]): Partial<Record<TOccurrenceProblem, number>> => {
  const counts: Partial<Record<TOccurrenceProblem, number>> = {};

  for (const verdict of verdicts) {
    if (verdict.problem) {
      counts[verdict.problem] = (counts[verdict.problem] ?? 0) + 1;
    }
  }

  return counts;
};

const canonicalFirst = (a: IVariantBreakdown, b: IVariantBreakdown): number =>
  Number(b.status === 'canonical') - Number(a.status === 'canonical') ||
  b.count - a.count ||
  a.norm.localeCompare(b.norm);

export const variantBreakdown = (cluster: IConceptCluster, judgement: IConceptJudgement): IVariantBreakdown[] =>
  Object.entries(cluster.variants)
    .map(([norm, occurrences]): IVariantBreakdown => {
      const verdicts = judgement.verdicts.filter((verdict) => verdict.occurrence.norm === norm);
      const flagged = verdicts.filter((verdict) => verdict.problem !== null).length;

      return {
        text: mostCommon(occurrences.map((occurrence) => occurrence.text)) ?? norm,
        norm,
        status: judgement.policies.get(norm)?.status ?? 'variant',
        count: occurrences.length,
        pages: unique(occurrences.map((occurrence) => occurrence.pageId)),
        allowed: verdicts.length - flagged,
        flagged,
        problems: problemCounts(verdicts),
      };
    })
    .sort(canonicalFirst);

const conceptPages = (cluster: IConceptCluster): string[] =>
  unique(
    Object.values(cluster.variants)
      .flat()
      .map((occurrence) => occurrence.pageId),
  );

export const conceptMessage = (cluster: IConceptCluster): string =>
  `${quoted(cluster.label)} is called ${Object.keys(cluster.variants).length} different things across ${plural(conceptPages(cluster).length, 'page')}`;

const problemSummary = (problems: Partial<Record<TOccurrenceProblem, number>>): string =>
  (Object.entries(problems) as [TOccurrenceProblem, number][])
    .map(([problem, count]) => `${count} ${PROBLEM_LABELS[problem]}`)
    .join(', ');

export const breakdownLines = (breakdown: IVariantBreakdown[]): string[] =>
  breakdown.map((variant) => {
    const base = `${quoted(variant.text)}: ${plural(variant.count, 'time')} on ${plural(variant.pages.length, 'page')}`;

    if (variant.status === 'canonical') {
      return `${base} (suggested name)`;
    }

    return variant.flagged === 0 ? `${base}: all uses are fine` : `${base}: ${problemSummary(variant.problems)}`;
  });

const pagesWith = (verdicts: IOccurrenceVerdict[], problems: TOccurrenceProblem[]): string[] =>
  unique(
    verdicts
      .filter((verdict) => verdict.problem !== null && problems.includes(verdict.problem))
      .map((verdict) => verdict.occurrence.pageId),
  );

const textsWith = (verdicts: IOccurrenceVerdict[], problems: TOccurrenceProblem[]): string[] =>
  unique(
    verdicts
      .filter((verdict) => verdict.problem !== null && problems.includes(verdict.problem))
      .map((verdict) => verdict.occurrence.text),
  );

const abbreviationOf = (breakdown: IVariantBreakdown[]): string | undefined =>
  breakdown.find((variant) => variant.status === 'abbreviation')?.text;

export const conceptFix = (
  cluster: IConceptCluster,
  judgement: IConceptJudgement,
  breakdown: IVariantBreakdown[],
): string => {
  const name = quoted(cluster.label);
  const { verdicts } = judgement;
  const steps: string[] = [];

  if (pagesWith(verdicts, ['in-navigation', 'in-title']).length > 0) {
    steps.push(`use ${name} in the navigation and page titles`);
  }

  const undefinedPages = pagesWith(verdicts, ['undefined-abbreviation']);
  const abbreviation = abbreviationOf(breakdown);

  if (undefinedPages.length > 0 && abbreviation) {
    steps.push(`write "${cluster.label} (${abbreviation})" the first time on ${undefinedPages.join(', ')}`);
  }

  const earlyPages = pagesWith(verdicts, ['before-full-term']);

  if (earlyPages.length > 0) {
    steps.push(`introduce ${name} before its short form on ${earlyPages.join(', ')}`);
  }

  const replaced = textsWith(verdicts, ['variant', 'abbreviation-never']);

  if (replaced.length > 0) {
    steps.push(`replace ${replaced.map(quoted).join(', ')} with ${name}`);
  }

  const sentence = steps.join('; ');

  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + '.';
};

export const conceptWhy = (baseWhy: string, context: TProductContext | null): string => {
  const audience = context?.audience.who;

  return audience ? `${baseWhy} The audience (${audience}) may not know these names mean the same thing.` : baseWhy;
};

const flowPageSets = (session: IAuditSession): Set<string>[] =>
  session.flows.map((flow) => new Set(flow.steps.map((step) => step.pageId)));

const mixesVariantsInFlow = (session: IAuditSession, judgement: IConceptJudgement): boolean => {
  const flagged = judgement.verdicts.filter((verdict) => verdict.problem !== null);

  return flowPageSets(session).some((pages) =>
    flagged.some(
      (verdict) =>
        pages.has(verdict.occurrence.pageId) &&
        judgement.verdicts.some(
          (other) => other.occurrence.norm !== verdict.occurrence.norm && pages.has(other.occurrence.pageId),
        ),
    ),
  );
};

export const shouldEscalate = (session: IAuditSession, judgement: IConceptJudgement): boolean =>
  judgement.verdicts.some((verdict) => verdict.problem !== null && ESCALATING_PROBLEMS.has(verdict.problem)) ||
  mixesVariantsInFlow(session, judgement);
