import { writeFileSync } from 'node:fs';
import type { IPageSnapshot } from '@uiaudit/core';
import { CONCEPT_PROMPT_MARK, CONTENT_PROMPT_MARK, FLOW_PROMPT_MARK, HEURISTICS_PROMPT_MARK } from './rule-pages.fixtures.js';

const textId = (snapshot: IPageSnapshot, text: string): string => {
  const unit = snapshot.text.find((candidate) => candidate.text === text);
  if (!unit) throw new Error(`No text unit '${text}' in fixture snapshot`);
  return unit.id;
};

const nodeId = (snapshot: IPageSnapshot, tag: string): string => {
  const node = snapshot.nodes.find((candidate) => candidate.tag === tag);
  if (!node) throw new Error(`No <${tag}> in fixture snapshot`);
  return node.id;
};

const entry = (match: string[], response: unknown) => ({ match, response: JSON.stringify(response) });

const bookingReview = (booking: IPageSnapshot) => ({
  pageId: 'index',
  units: [
    {
      unitId: textId(booking, 'Your appointment costs £45 on 6 June.'),
      scores: { concise: 3 },
      issues: [{ criterion: 'concise', problem: 'The price is buried in the sentence', why: 'Patients look for the cost first' }],
      rewrite: 'Your appointment is on 6 June.',
    },
    {
      unitId: textId(booking, 'Submit'),
      scores: { clear: 2 },
      issues: [{ criterion: 'clear', problem: '"Submit" does not say what happens', why: 'Older patients need to know it books' }],
      rewrite: 'Book now',
    },
    {
      unitId: 'invented-unit',
      scores: { clear: 1 },
      issues: [{ criterion: 'clear', problem: 'Hallucinated unit', why: 'Not on the page' }],
    },
  ],
  pageIssues: [],
});

const bookingHeuristics = (booking: IPageSnapshot) => ({
  pageId: 'index',
  findings: [
    {
      heuristic: 'Match between system and the real world',
      problem: 'The generic "Submit" label does not match how patients talk about booking',
      why: 'Patients say "book", not "submit"',
      severity: 'major',
      nodeIds: [nodeId(booking, 'button')],
      textIds: [],
    },
    { heuristic: 'Error prevention', problem: 'Cites a node that is not there', why: 'Fake', severity: 'critical', nodeIds: ['ghost-node'], textIds: [] },
  ],
});

const bookingConcepts = (booking: IPageSnapshot) => ({
  pageId: 'index',
  concepts: [
    {
      nodeId: nodeId(booking, 'button'),
      kind: 'term',
      observed: 'Submit',
      expectedMeaning: 'Book the appointment',
      problem: 'Form jargon instead of the booking term',
      why: 'The domain term is "Book"',
    },
  ],
  userStories: [{ story: 'As a patient I want to book an appointment', acceptanceCriteria: ['I can see the price before I book'] }],
});

const flowReview = {
  flow: 'Pay for a booking',
  steps: [
    {
      stepIndex: 1,
      pageId: 'details',
      issues: [
        {
          question: 'matches-trigger',
          problem: '"Continue to payment" leads to a page titled "Your details"',
          why: 'Users expect a payment page',
          nodeIds: [],
          textIds: [],
        },
      ],
    },
  ],
};

export const writeRuleRecordings = (path: string, booking: IPageSnapshot): void => {
  const empty = { pageId: 'index', units: [], pageIssues: [], findings: [], concepts: [], userStories: [] };
  const entries = [
    entry([CONTENT_PROMPT_MARK, 'Submit'], bookingReview(booking)),
    entry([CONTENT_PROMPT_MARK, 'Pay invoice'], empty),
    entry([HEURISTICS_PROMPT_MARK, 'Submit'], bookingHeuristics(booking)),
    entry([HEURISTICS_PROMPT_MARK, 'Pay invoice'], empty),
    entry([CONCEPT_PROMPT_MARK, 'Submit'], bookingConcepts(booking)),
    entry([CONCEPT_PROMPT_MARK, 'Pay invoice'], empty),
    entry([FLOW_PROMPT_MARK, 'Your details'], flowReview),
    entry([FLOW_PROMPT_MARK, 'Payment details'], { flow: 'Pay for a booking', steps: [] }),
  ];
  writeFileSync(path, JSON.stringify({ version: 1, model: 'fixture-model', entries }));
};
