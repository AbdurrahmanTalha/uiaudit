import type { IPluginImport } from '../types/index.js';

export const INIT_DEFAULT_LIMIT = 20;
export const INIT_DEFAULT_DEPTH = 2;
export const INIT_MAX_GLOSSARY_ENTRIES = 30;
export const INIT_PROMPT_TEXT_LIMIT = 40;
export const PRIMARY_ACTION_ROLES: readonly string[] = ['button', 'link'];
export const PROMPT_TEXT_ROLES: readonly string[] = ['title', 'heading', 'button', 'nav', 'link'];
export const TRANSPARENT_BACKGROUND_PATTERN = /transparent|rgba\(0, 0, 0, 0\)/;
export const INIT_PLUGIN_IMPORTS: Record<string, IPluginImport> = {
  visual: { variable: 'visual', module: '@uiaudit/plugin-visual' },
  interaction: { variable: 'interaction', module: '@uiaudit/plugin-interaction' },
  a11y: { variable: 'a11y', module: '@uiaudit/plugin-a11y' },
  content: { variable: 'content', module: '@uiaudit/plugin-content' },
};
export const TITLE_SEPARATOR_PATTERN = /[|\-–—]/;
