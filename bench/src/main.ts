import { fileURLToPath } from 'node:url';
import { runBench, writeReport } from './bench.js';
import { parseBenchArgs } from './cli-options.js';

const benchDirectory = fileURLToPath(new URL('..', import.meta.url));

const main = async (): Promise<void> => {
  const options = parseBenchArgs(process.argv.slice(2));
  const report = await runBench(options, benchDirectory, (line) => console.log(line));
  console.log(`\n${await writeReport(report, benchDirectory)}`);
};

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
