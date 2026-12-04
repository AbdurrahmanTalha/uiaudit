import { INLINE_HTML_DEFAULT_NAME, lintTargets } from '@uiaudit/cli';
import type { ILintTargetsOptions } from '@uiaudit/cli';
import type { IMcpServerOptions, IToolResult, TLintToolInput } from '../types/index.js';
import { lintToolInputSchema } from '../validators/index.js';
import { guarded, jsonResult, toMcpLintOutput } from '../utils/index.js';

const lintOptionsFor = (input: TLintToolInput, options: IMcpServerOptions): ILintTargetsOptions => ({
  cwd: options.cwd,
  ...(options.configPath ? { configPath: options.configPath } : {}),
  ...(input.html !== undefined ? { html: input.html, htmlName: input.name ?? INLINE_HTML_DEFAULT_NAME } : { targets: input.targets ?? [] }),
  ...(input.rules?.length ? { rules: input.rules } : {}),
  ...(input.viewports?.length ? { viewports: input.viewports } : {}),
  ...(input.profile ? { profile: input.profile } : {}),
  ...(input.ai !== undefined ? { ai: input.ai } : {}),
});

export const handleLint = (rawInput: unknown, options: IMcpServerOptions): Promise<IToolResult> =>
  guarded(async () => {
    const input = lintToolInputSchema.parse(rawInput);
    const run = options.runLint ?? lintTargets;
    const result = await run(lintOptionsFor(input, options));
    return jsonResult(toMcpLintOutput(result.result, result.exitCode));
  });
