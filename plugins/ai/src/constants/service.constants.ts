export const DEFAULT_RUNS = 3;
export const AGREEMENT_VOTES = 2;
export const RUN_TEMPERATURE = 0;
export const DEFAULT_MAX_TOKENS = 8000;
export const RESPONSE_CACHE_FOLDER = 'ai-llm';
export const RESPONSE_CACHE_VERSION = 1;
export const WHOLE_VALUE_AGREEMENT_PREFIX = 'value:';
export const GROUNDED_ID_FIELDS = ['unitId', 'nodeId', 'textId'] as const;
export const GROUNDED_ID_LIST_FIELDS = ['relatedUnitIds', 'unitIds', 'nodeIds', 'textIds'] as const;
export const MAX_PROMPT_NODES = 250;
export const MAX_NODE_TEXT_LENGTH = 80;
export const MAX_CROSS_PAGE_LABELS = 15;
export const CROSS_PAGE_LABEL_ROLES = ['button', 'link', 'nav'] as const;
export const SCREENSHOT_MEDIA_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};
export const DATA_URI_PATTERN = /^data:([^;]+);base64,(.+)$/;
export const JSON_FENCE_PATTERN = /```(?:json)?\s*([\s\S]*?)```/;
