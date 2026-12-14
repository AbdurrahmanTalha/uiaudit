import { ALL_RULES_MARKER, UNUSED_SUPPRESSION_RULE_ID } from '../constants/index';
import type {
  IDirectiveRecord,
  IInlineSuppressionMatch,
  IIssue,
  IPageSnapshot,
  ISuppressionInput,
  ISuppressionMark,
  ISuppressionOutcome,
} from '../types/index';
import { ruleMatchesAny } from '../utils/index';
import { isIgnoredByConfig } from './config-ignore';
import { suppressionMarksFor } from './inline-marks';
import { issueAnchorNodes, issueSnapshot } from './issue-anchors';

const directiveKey = (pageId: string, directiveId: string): string => `${pageId}::${directiveId}`;

const collectDirectives = (pages: IPageSnapshot[]): Map<string, IDirectiveRecord> => {
  const records = new Map<string, IDirectiveRecord>();

  for (const page of pages) {
    for (const directive of page.suppressions) {
      const key = directiveKey(page.pageId, directive.id);

      if (!records.has(key)) {
        records.set(key, { page, directive, matchedRules: new Set() });
      }
    }
  }

  return records;
};

const matchingMarks = (input: ISuppressionInput, issue: IIssue): IInlineSuppressionMatch | null => {
  const page = issueSnapshot(input.session, issue);

  if (!page) {
    return null;
  }

  const marks = issueAnchorNodes(input.session, issue, page)
    .flatMap((node) => suppressionMarksFor(page, node.id))
    .filter((mark) => ruleMatchesAny(mark.rules, issue.ruleId));

  return marks.length > 0 ? { page, marks } : null;
};

const recordMatches = (
  records: Map<string, IDirectiveRecord>,
  page: IPageSnapshot,
  marks: ISuppressionMark[],
  ruleId: string,
): void => {
  for (const mark of marks) {
    records.get(directiveKey(page.pageId, mark.directiveId))?.matchedRules.add(ruleId);
  }
};

const unusedRulesOf = (record: IDirectiveRecord, input: ISuppressionInput): string[] => {
  const { directive, matchedRules, page } = record;

  if (directive.rules.length === 0) {
    return matchedRules.size === 0 ? [ALL_RULES_MARKER] : [];
  }

  return directive.rules.filter(
    (rule) => ![...matchedRules].some((matched) => ruleMatchesAny([rule], matched)) && input.isRuleActiveOn(rule, page),
  );
};

const unusedIssue = (record: IDirectiveRecord, rules: string[], input: ISuppressionInput): IIssue | null => {
  const { directive, page } = record;
  const label = rules.includes(ALL_RULES_MARKER) ? 'all rules' : rules.map((rule) => `'${rule}'`).join(', ');

  return input.coreRules.issue(
    UNUSED_SUPPRESSION_RULE_ID,
    {
      message: `Suppression for ${label} no longer matches any issue; remove it.`,
      pageIds: [page.pageId],
      ...(directive.nodeId ? { nodeIds: [directive.nodeId] } : {}),
      key: `${directive.id}:${rules.join(',')}`,
      data: {
        directiveId: directive.id,
        rules,
        kind: directive.kind,
        selector: directive.selector,
        ...(directive.reason ? { reason: directive.reason } : {}),
      },
    },
    { session: input.session, page, flow: null },
  );
};

const unusedSuppressionIssues = (records: Map<string, IDirectiveRecord>, input: ISuppressionInput): IIssue[] =>
  [...records.values()].flatMap((record) => {
    const rules = unusedRulesOf(record, input);

    if (rules.length === 0) {
      return [];
    }

    const issue = unusedIssue(record, rules, input);

    return issue ? [issue] : [];
  });

export const applySuppressions = (input: ISuppressionInput): ISuppressionOutcome => {
  const records = collectDirectives(input.pages);
  const kept: IIssue[] = [];
  let suppressed = 0;

  for (const issue of input.issues) {
    const inline = matchingMarks(input, issue);

    if (inline) {
      recordMatches(records, inline.page, inline.marks, issue.ruleId);
    }

    if (inline || isIgnoredByConfig(input.session, input.ignore, issue)) {
      suppressed++;
    } else {
      kept.push(issue);
    }
  }

  const unused = unusedSuppressionIssues(records, input).filter(
    (issue) => !isIgnoredByConfig(input.session, input.ignore, issue),
  );

  return { kept, suppressed, unused };
};
