import type { IVoicePolicy, TProductContext, TTextCase } from '../types/index.js';

const CASE_PATTERNS: [TTextCase, RegExp][] = [
  ['sentence', /sentence[\s-]case/i],
  ['title', /title[\s-]case/i],
  ['upper', /(upper[\s-]?case|all[\s-]caps)/i],
];

const detectCase = (rule: string): TTextCase | undefined =>
  CASE_PATTERNS.find(([, pattern]) => pattern.test(rule))?.[0];

const mentionsButtons = (rule: string): boolean => /\bbuttons?\b|\bcta/i.test(rule);
const mentionsHeadings = (rule: string): boolean => /\bheadings?\b|\btitles?\b(?![\s-]case)/i.test(rule);

const detectPerson = (rule: string): IVoicePolicy['person'] => {
  if (/(address|refer to|speak to|talk to)[^.]*["'“]?\byou\b/i.test(rule) || /\buse ["'“]you["'”]/i.test(rule)) return 'you';
  if (/(first[\s-]person plural|["'“]we["'”])/i.test(rule)) return 'we';
  return undefined;
};

const applyCaseRule = (policy: IVoicePolicy, rule: string): void => {
  const textCase = detectCase(rule);
  if (!textCase) return;
  const buttons = mentionsButtons(rule);
  const headings = mentionsHeadings(rule);
  const appliesToAll = !buttons && !headings;
  if (buttons || appliesToAll) policy.buttonCase = textCase;
  if (headings || appliesToAll) policy.headingCase = textCase;
};

export const parseVoiceRules = (rules: readonly string[]): IVoicePolicy => {
  const policy: IVoicePolicy = {};
  for (const rule of rules) {
    applyCaseRule(policy, rule);
    const person = detectPerson(rule);
    if (person) policy.person = person;
  }
  return policy;
};

export const voicePolicyFromContext = (context: TProductContext | null): IVoicePolicy =>
  parseVoiceRules(context?.voice.rules ?? []);
