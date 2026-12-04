export const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
export const ANTHROPIC_API_VERSION = '2023-06-01';
export const DEFAULT_ANTHROPIC_MODEL = 'claude-sonnet-5-5';
export const ANTHROPIC_API_KEY_ENV = 'ANTHROPIC_API_KEY';
export const ANTHROPIC_REFUSAL_STOP_REASON = 'refusal';

export const OPENAI_API_URL = 'https://api.openai.com/v1';
export const OPENAI_CHAT_PATH = '/chat/completions';
export const DEFAULT_OPENAI_MODEL = 'gpt-4.1-mini';
export const OPENAI_API_KEY_ENV = 'OPENAI_API_KEY';
export const OPENAI_SCHEMA_NAME = 'uiaudit_output';

export const OLLAMA_API_URL = 'http://localhost:11434';
export const OLLAMA_CHAT_PATH = '/api/chat';
export const DEFAULT_OLLAMA_MODEL = 'llama3.2-vision';

export const RECORD_ENV = 'UIAUDIT_RECORD';
export const RECORD_ENV_ENABLED = '1';
export const DEFAULT_RECORDED_MODEL = 'recorded';
export const DEFAULT_UPSTREAM_PROVIDER = 'anthropic';
export const ERROR_BODY_PREVIEW_LENGTH = 300;
