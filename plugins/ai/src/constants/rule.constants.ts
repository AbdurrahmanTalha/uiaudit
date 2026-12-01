export const AI_PLUGIN_NAME = 'ai';
export const AI_RULE_PREFIX = 'ai';
export const AI_CATEGORY_CONTENT = 'content';
export const AI_CATEGORY_CONCEPTUAL = 'conceptual';
export const AI_CATEGORY_COMMUNICATIONAL = 'communicational';

export const CONTENT_REVIEW_RULE_ID = 'ai/content-review';
export const FLOW_WALKTHROUGH_RULE_ID = 'ai/flow-walkthrough';
export const CONCEPT_REVIEW_RULE_ID = 'ai/concept-review';
export const HEURISTICS_RULE_ID = 'ai/heuristics';

export const CONTENT_REVIEW_PROMPT = [
  'Review every text unit on this page against the audience, purpose and voice.',
  'Score each unit 1-5 on useful, clear, labeled, concise and consistent.',
  'List concrete issues per unit, tied to the audience or the page purpose in "why".',
  'Offer a rewrite only when it keeps every number, date, price, name and glossary term.',
  'Use pageIssues for missing information, duplication and ordering problems.',
].join('\n');

export const FLOW_WALKTHROUGH_PROMPT = [
  'Do a cognitive walkthrough of this flow, one step at a time, given its goal.',
  'At each step ask: would this audience know what to do here? Does this page match the control that led here?',
  'Does the user have the information needed to decide? Does the wording carry over from the previous step?',
  'Report only real problems, citing the nodes and text units involved.',
].join('\n');

export const CONCEPT_REVIEW_PROMPT = [
  'Check icons and terminology on this page against the conventions of the product domain.',
  'Report icons whose meaning differs from what this audience expects, and terms that clash with the domain.',
  'Also write short user stories with acceptance criteria that this page appears to support.',
].join('\n');

export const HEURISTICS_PROMPT_INTRO = 'Critique this page against the following usability heuristics:';
export const HEURISTICS_EXAMPLES_INTRO = 'Examples of good critiques:';
export const USER_STORIES_MESSAGE = 'User stories inferred from this page';
export const FLOW_REVIEW_FALLBACK_PAGE = 'flow';
