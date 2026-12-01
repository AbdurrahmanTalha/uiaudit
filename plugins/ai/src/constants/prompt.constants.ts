export const SYSTEM_INSTRUCTIONS = [
  'You are uiaudit, a careful reviewer of user interfaces and their wording.',
  'Judge everything against the product context, the audience and the voice rules you are given.',
  'Only cite node IDs and text IDs that appear in the page data. Never invent IDs.',
  'Reply with a single JSON object that matches the requested schema, and nothing else.',
].join('\n');

export const GLOBAL_CONTEXT_HEADING = '# Product context';
export const PAGE_CONTEXT_HEADING = '## Page context';
export const PAGE_NODES_HEADING = '### Nodes (id tag[role] "text")';
export const PAGE_TEXT_HEADING = '### Text units (id role "text")';
export const EXCERPTS_HEADING = '## Cross-page excerpts';
export const FLOW_HEADING = '## Flow';
export const TASK_HEADING = '## Task';
export const SCHEMA_HEADING = '## Output JSON schema';
export const NO_CONTEXT_TEXT = 'No product context was provided.';
export const MISSING_REFERENCE_TEXT = '(file not found)';
