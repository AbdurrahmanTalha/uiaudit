import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const FIXTURES_DIR = fileURLToPath(new URL('../../fixtures/', import.meta.url));
export const TEST_PLUGIN_PATH = join(FIXTURES_DIR, 'test-plugin.ts');
export const FIXTURE_PAGE = 'page.html';
export const TEMP_DIR_PREFIX = 'uiaudit-cli-test-';
