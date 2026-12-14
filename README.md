# uiaudit

A linter for rendered interfaces (HTML files and live sites). It checks visual consistency, interaction behaviour, accessibility and content, and reports issues with rule IDs, severities and fixes, like ESLint does for code. See [docs/PLAN.md](docs/PLAN.md) for the full design.

## Packages

| Package               | What it's for                                                                                                                       |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `packages/core`       | The engine and plugin API: config loading, rule running, suppressions, baselines and the shared types.                              |
| `packages/capture`    | Opens pages in Playwright and records elements, styles, text, hover/focus states, screenshots and flows, including logged-in pages. |
| `packages/testing`    | `RuleTester`, for testing rules against real HTML in a headless browser.                                                            |
| `packages/cli`        | The `uiaudit` command.                                                                                                              |
| `packages/formatters` | Output formats: terminal, JSON, SARIF, Markdown, HTML report, CSV, GitHub annotations and JUnit.                                    |
| `packages/mcp`        | An MCP server, so AI agents can lint the pages they generate.                                                                       |
| `packages/playwright` | A Playwright matcher, `expect(page).toBeConsistent()`.                                                                              |
| `packages/action`     | A GitHub Action that lints preview deploys and comments on PRs.                                                                     |
| `plugins/visual`      | Physical consistency: colours, spacing, type scale, component drift and alignment.                                                  |
| `plugins/interaction` | Behaviour: focus and hover states, cursors, navigation, primary actions and user flows.                                             |
| `plugins/a11y`        | Accessibility checks from axe-core (contrast, labels, alt text, target size).                                                       |
| `plugins/content`     | What the text says: naming consistency, glossary, readability, length, link labels and formats.                                     |
| `plugins/ai`          | Optional LLM-based reviews of content, flows and heuristics. Off unless you enable it.                                              |
| `tools/bench`         | Dev only: generates pages with known defects and measures the linter's precision and recall.                                        |

## Development

```bash
pnpm install
pnpm check   # typecheck, Biome and fallow
pnpm test
```
