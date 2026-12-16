import { copyFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FIXTURE_PAGE, FIXTURES_DIR, TEMP_DIR_PREFIX, TEST_PLUGIN_PATH } from './constants/index';
import type { ICreateProjectOptions, IMemoryIo, ITestProject } from './types/index';

export const configSource = (extra = ''): string =>
  `import plugin from ${JSON.stringify(TEST_PLUGIN_PATH)};\nexport default { plugins: [plugin], extends: ['test/recommended'], viewports: ['desktop'], capture: { states: false }${extra} };\n`;

export const createProject = async (options: ICreateProjectOptions = {}): Promise<ITestProject> => {
  const dir = await mkdtemp(join(tmpdir(), TEMP_DIR_PREFIX));

  await copyFile(join(FIXTURES_DIR, FIXTURE_PAGE), join(dir, FIXTURE_PAGE));

  if (options.config !== false) {
    await writeFile(join(dir, 'uiaudit.config.js'), configSource());
  }

  return { dir, cleanup: () => rm(dir, { recursive: true, force: true }) };
};

export const memoryIo = (cwd: string): IMemoryIo => {
  let out = '';
  let err = '';

  return {
    io: {
      cwd,
      color: false,
      stdout: (text) => {
        out += text;
      },
      stderr: (text) => {
        err += text;
      },
    },
    out: () => out,
    err: () => err,
  };
};
