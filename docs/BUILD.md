# Build spec for contributors

`docs/PLAN.md` is the product spec. This file covers the code rules and how the packages connect. Where they disagree, this file wins.

## Code conventions (mandatory)

1. **Each kind of declaration has its own file**, in a folder with an `index.ts` barrel:
   - `types/<area>.types.ts`: interfaces and type aliases only.
   - `constants/<area>.constants.ts`: constants only, in `UPPER_SNAKE_CASE`.
   - `validators/<area>.validators.ts`: zod schemas only, named `camelCaseSchema`. Types inferred from a schema go in `types/` as `T…` (`type TFoo = z.infer<typeof fooSchema>`).
   - Logic goes in descriptively named files (`rules/component-drift.ts`, `utils/color.ts`). Every folder gets an `index.ts` that re-exports it.
2. **Naming:** every `interface` starts with `I` (`IUINode`, `IRuleContext`), and every `type` alias starts with `T` (`TSeverity`). No exceptions, including module augmentation targets (`ISnapshotExt`).
3. **No comments.** Use clear names and small functions instead. A short JSDoc is allowed only on a public `define*` API when a parameter's meaning truly can't be named. Don't use it otherwise.
4. Use ESM. Write imports with a `.js` suffix for relative paths (`./foo.js`). Import other packages as `@uiaudit/<name>`, and only through their `index.ts`.
5. Type-check with strict TS (`pnpm typecheck` from the root, using `tsconfig.json` and its path aliases). Don't use `any` where a real type is easy to write.
6. Tests go in `<package>/test/**/*.test.ts` and use vitest. Run them with `pnpm vitest run <path>` from the root. Aliases resolve `@uiaudit/*` to `src`, so you don't need to build first.
7. **Commit as you go**, in small commits with clear messages. Other agents work in the same tree at the same time, so commit **only your own paths**: `git add <your dirs> && git commit -m "..."`. Never run `git add -A`, `git stash`, `git reset` or `git checkout --` on files you don't own. If `.git/index.lock` exists, wait a few seconds and retry.
8. Don't edit `packages/core/src/types|constants|validators|define` unless you own core. If you need a contract change, make the smallest additive change, and say so in your final report.
9. Dependencies are already in each `package.json`. If you need a new one, run `pnpm add <dep> --filter <pkg>` from the root.

## Ownership

| Area | Path |
|---|---|
| core engine | `packages/core` |
| capture + auth + crawl/sitemap sources | `packages/capture` |
| formatters | `packages/formatters` |
| RuleTester | `packages/testing` |
| visual plugin | `plugins/visual` |
| interaction + a11y plugins | `plugins/interaction`, `plugins/a11y` |
| content plugin | `plugins/content` |
| AI plugin | `plugins/ai` |
| CLI + MCP + Playwright matcher + Action | `packages/cli`, `packages/mcp`, `packages/playwright`, `packages/action` |
| bench, docs generator, examples | `tools/bench`, `docs`, `examples` |

## Cross-package exports (the contract)

Contract types are already in `@uiaudit/core` (`packages/core/src/types`). Function names:

### `@uiaudit/core`
- `defineRule`, `defineAnalyzer`, `defineExtractor`, `defineSource`, `defineFormatter`, `definePlugin` and `defineConfig` already exist.
- `lint(opts: ILintOptions): Promise<IEngineRun>`: the whole run order from plan 2.14.
- `loadConfig(cwd: string, explicitPath?: string): Promise<{ config: IUiauditConfig; path: string | null }>`: `.ts`, `.mts`, `.js` or `.json` through jiti. With no config file it returns `{}`, and the CLI then applies the zero-config defaults.
- `loadContext(path: string, cwd: string): Promise<TProductContext>`: YAML, parsed with `productContextSchema`.
- `createSession(pages, flows, context): IAuditSession`
- `resolveRules(config, plugins, { ai, onlyRules, onlyPlugins })`: the effective rules and their severities.
- `stableHash(input: string): string`: short sha1 hex.
- `normalizeSeverity(level: TSeverityLevel): TSeverity | 'off'`
- `fingerprintIssue(...)`, `loadBaseline(path)`, `saveBaseline(path, issues)`
- `applyHtmlFixes(issues, cwd): Promise<{ file: string; applied: number }[]>`
- `coreSourcesPlugin`: the built-in sources `urls`, `files` (glob, using fast-glob) and `flows` (from context). Its prefix is `core`, and it owns the core issue IDs `core/unused-suppression`, `core/rule-error` and `core/auth-expired`.
- `lintResultJsonSchema`: generated with zod-to-json-schema.
- `parseRuleSetting`, `presetKey`
- The engine walks the session once. Visitor selector keys look like `node[role=button]`, `node[tag=a]`, `node[interactive]` and `text[role=error|button]`.
- Suppressions use `IUINode.suppressed` and `IPageSnapshot.suppressions`, which capture fills in from `data-uiaudit-disable="ids"` (whole subtree) and `<!-- uiaudit-disable-next-element ids -- reason -->` comments.

### `@uiaudit/capture`
- `createCapturer(): ICapturer`: Playwright chromium, a static server for local files, a worker pool, a snapshot cache, flows, auth and extractors.
- `snapshotPage(page, { pageId, viewport, extractors, context, outDir, states, a11y, screenshots }): Promise<IPageSnapshot>`: works on any live Playwright `Page`. The capturer, the Playwright matcher and RuleTester all use it.
- `startStaticServer(root: string): Promise<{ url: string; close(): Promise<void> }>`
- `authLogin`, `authCheck`, `authExport`, `authLogout(profileName, config, cwd)`
- `capturePlugin`: a plugin with sources `crawl` and `sitemap`, prefix `capture`.

### `@uiaudit/testing`
- `RuleTester`, as in plan 2.11: `new RuleTester({ viewports, css, plugins? }).run(rule, { valid, invalid })`. It registers vitest `describe`/`it`. It renders every fixture in a real browser through `snapshotPage`, then calls `lint({ snapshots })` with only that rule plus the analyzers it `uses`. The analyzers come from the `plugins` passed in.
- `mockLlm(responses): ILlmService`

### `@uiaudit/formatters`
- Exports `stylish`, `json`, `sarif`, `markdown`, `html`, `csv`, `github` and `junit` (each an `IFormatterDefinition`), plus `formattersPlugin` (prefix `fmt`).

### Plugins
- `@uiaudit/plugin-visual`, `-interaction`, `-a11y` and `-content`: the default export is the `IPluginDefinition`, and each has a `recommended` preset.
- `@uiaudit/plugin-ai`: the default export is a factory, `ai({ provider: 'anthropic'|'openai'|'ollama'|'recorded', model?, recordings? }) => IPluginDefinition`. It sets `plugin.llm`.
- The analyzer IDs are `tokens` and `component-clusters` (visual), and `site-index`, `concepts` and `readability` (content).

### `@uiaudit/cli`
- `runCli(argv: string[]): Promise<number>`
- `lintTargets({ cwd, targets?, configPath?, format?, rules?, ai? }): Promise<IEngineRun>`: the programmatic API used by mcp, playwright and action.
- `defaultPlugins(): IPluginDefinition[]`: visual, interaction, a11y, content, formatters, core sources and capture sources.
