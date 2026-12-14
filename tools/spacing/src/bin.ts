import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { SOURCE_FILE_PATTERNS, WRITE_FLAG } from './constants/index';
import { findMissingGaps, insertGaps } from './find-missing-gaps';

const trackedFiles = (): string[] =>
  execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', ...SOURCE_FILE_PATTERNS], {
    encoding: 'utf8',
  })
    .split('\n')
    .filter(Boolean);

const reportGaps = (file: string, text: string, offsets: number[]): void => {
  for (const offset of offsets) {
    const line = text.slice(0, offset).split('\n').length;

    console.error(`${file}:${line} needs a blank line before this statement`);
  }
};

const processFile = (file: string, write: boolean): number => {
  const text = readFileSync(file, 'utf8');
  const offsets = findMissingGaps(file, text);

  if (offsets.length === 0) {
    return 0;
  }

  if (write) {
    writeFileSync(file, insertGaps(text, offsets));
    console.log(`${file}: added ${offsets.length} blank line(s)`);

    return 0;
  }

  reportGaps(file, text, offsets);

  return offsets.length;
};

const run = (args: string[]): number => {
  const write = args.includes(WRITE_FLAG);
  const requested = args.filter((arg) => arg !== WRITE_FLAG);
  const files = requested.length > 0 ? requested : trackedFiles();
  const failures = files.reduce((total, file) => total + processFile(file, write), 0);

  if (failures > 0) {
    console.error(`\n${failures} missing blank line(s). Run pnpm lint:fix to add them.`);

    return 1;
  }

  return 0;
};

process.exitCode = run(process.argv.slice(2));
