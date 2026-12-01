# uiaudit

uiaudit is a linter for rendered interfaces: single-file HTML artifacts, folders of pages and live websites. It works the way ESLint does for code. Point it at pages and it returns issues, each with a rule ID, a severity, a location, an explanation and, where possible, a fix.

It renders every page in a real Chromium browser and audits the pages **together**, as one site. That lets it catch what a single-page check can't: a button styled differently on one page, a nav that moves, a feature called "Bulletins" in the menu, "Operation Bulletins" in the title and "OB" on the dashboard.

Every check is a rule, and every rule lives in a plugin. The built-in checks use the same public API you would use to write your own.

| Area | What it checks |
| --- | --- |
| Visual (`@uiaudit/plugin-visual`) | near-duplicate colours, off-scale spacing, type-scale sprawl, component drift, near-alignment, uneven sibling spacing |
| Interaction (`@uiaudit/plugin-interaction`) | missing focus styles, inconsistent hover, cursor affordance, nav position shifts, competing primary actions, broken flow steps, flow label continuity |
| Accessibility (`@uiaudit/plugin-a11y`) | axe-core rules (contrast, names, alt text, labels) plus a 24px target-size check |
| Content (`@uiaudit/plugin-content`) | one concept with several names, glossary terms, undefined abbreviations, vague links, label drift, length, readability, casing, formats, inclusive language, missing information |
| AI (`@uiaudit/plugin-ai`, opt-in) | LLM content review, flow walkthrough, concept review and Nielsen heuristics, grounded in the page and checked by 2-of-3 agreement |

## Quick start

Requirements: Node 20+, pnpm, and Playwright's Chromium (`npx playwright install chromium`).

```bash
pnpm install
pnpm build
pnpm uiaudit examples/booking/*.html
```

With no config file, uiaudit runs every deterministic `recommended` preset, infers design tokens from the pages and leaves AI off. Rules that need a context file or flows are skipped, with a one-line notice.

Output from the bundled example (`examples/booking`: three ClinicBook booking pages with seeded defects):

```
notice: No config file found: running recommended presets with inferred tokens, no AI.
examples/booking/confirm.html (desktop)
  error    button "Click here to confirm your booking now" shows no visible change when focused  state/missing-focus
           Add a :focus-visible style, for example outline: 2px solid currentColor; outline-offset: 2px. · body > main > p:nth-of-type(2) > button
  warning  "Operation bulletin" is called 2 different things across 2 pages  content/term-variants
           Write "Operation bulletin (OB)" the first time on examples/booking/confirm. · body > main > p:nth-of-type(1)
  warning  "OB" is used on examples/booking/confirm before it is defined     content/undefined-abbreviation
           Write the full term followed by "(OB)" the first time it appears on this page. · body > main > p:nth-of-type(1)
  warning  This button has 7 words (limit 4)                                 content/length
           Shorten this button to fit the limit. · body > main > p:nth-of-type(2) > button

examples/booking/home.html (desktop)
  warning  #2463ea is nearly identical to #2563eb (ΔE 0.2)                   color/near-duplicate
           Use #2563eb instead of #2463ea. · #bulletins > div > div:nth-of-type(1) > p
  warning  margin-top 13px off the 8px spacing scale                         spacing/off-scale
           margin-top: use 16px · #bulletins > div > div:nth-of-type(2)
  warning  Times use 2 formats: "10:00" (24h, 4 uses), "5pm" (12h-lower, 1 use)  content/format
           Use the 24h format for every time. · #bulletins > div > div:nth-of-type(3) > p
  warning  "click here" does not say where the link goes                     content/vague-link
           Describe the destination, for example "See clinic opening hours". · #bulletins > p > a

examples/booking/pick-time.html (desktop)
  warning  Placeholder "Your full name" is the only label for this field     content/placeholder-label
           Add a visible label, such as <label for="…">Your full name</label>. · body > main > div:nth-of-type(2) > input
  warning  1 button(s) on examples/booking/pick-time differ from the dominant button style (height 44px → 40px, radius 4px → 8px, padding 10px 24px → 8px 24px)  component/drift
           Match the dominant button style: height 44px → 40px, radius 4px → 8px, padding 10px 24px → 8px 24px. · body > main > p:nth-of-type(2) > a:nth-of-type(1)
  warning  padding-top 10px, padding-bottom 10px off the 8px spacing scale   spacing/off-scale
           padding-top: use 8px; padding-bottom: use 8px · body > main > p:nth-of-type(2) > a:nth-of-type(1)
  warning  a "Back": top edge is 2px off a "Continue"                        layout/near-alignment
           Move the top edge 2px up so it lines up with its siblings; check for a stray margin, border or padding. · body > main > p:nth-of-type(2) > a:nth-of-type(2), body > main > p:nth-of-type(2) > a:nth-of-type(1)

ℹ Skipped 2 rule(s) that need flows (define them in the context file): flow/broken-step, flow/label-continuity.
ℹ Skipped 3 rule(s) that need a context file (uiaudit.context.yaml): content/glossary, content/casing, content/missing-info.

✖ 12 issues (1 error, 11 warnings) · 0 suppressed · 0 stale suppressions · 3 pages · 2.8s
```

Run `cd examples/booking && pnpm uiaudit` to use that folder's config and context file. With the glossary in the context file, "Bulletins" in the nav joins the naming cluster, so the site-level issue becomes the error `"Operation bulletin" is called 3 different things across 3 pages`. The booking flow also runs, through home, pick-time and confirm.

## CLI

```bash
uiaudit [targets…]                    # lint everything configured, or the given files, folders, globs or URLs
uiaudit visual | interaction | a11y | content | flows   # one analysis at a time
uiaudit --rule content/term-variants ./site.html        # a single rule
uiaudit audit --changed               # only pages whose content changed since the baseline
uiaudit explain <rule>                # what a rule checks, why, examples and options
uiaudit rules                         # every rule from installed plugins, with its status
uiaudit fix --dry-run                 # show fixes; `uiaudit fix` applies html fixes to local .html files
uiaudit watch ./artifact.html         # re-lint on every save
uiaudit init <url|file>               # draft uiaudit.config.ts and uiaudit.context.yaml
uiaudit auth login|check|export|logout <profile>        # logged-in pages
uiaudit glossary review | accept <cluster>               # naming variants
uiaudit baseline save                 # later runs report only new issues
uiaudit new plugin <name> | new rule <id>                # scaffolding
uiaudit mcp                           # start the MCP server
```

Common flags: `--format stylish|json|sarif|markdown|html|csv|github|junit`, `--max-warnings <n>`, `--quiet`, `--ai` / `--no-ai`, `--ai-explain`, `--viewports mobile,desktop`, `--baseline <file>`, `--context <file>`, `--profile <name>`.

Exit codes: `0` no errors and warnings within `--max-warnings`; `1` errors found, or too many warnings; `2` config error or run failure.

## Config

`uiaudit.config.ts` (`.mts`, `.js` and `.json` work too):

```ts
import { defineConfig } from '@uiaudit/core';
import a11y from '@uiaudit/plugin-a11y';
import content from '@uiaudit/plugin-content';
import interaction from '@uiaudit/plugin-interaction';
import visual from '@uiaudit/plugin-visual';

export default defineConfig({
  context: './uiaudit.context.yaml',
  sources: [{ use: 'files', include: ['*.html'] }, { use: 'flows' }],
  viewports: ['desktop'],
  plugins: [visual, interaction, a11y, content],
  extends: ['visual/recommended', 'interaction/recommended', 'a11y/recommended', 'content/recommended'],
  rules: {
    'spacing/off-scale': ['warn', { base: 8 }],
    'content/length': ['warn', { button: 3, heading: 8 }],
    'content/term-variants': ['error', { abbreviationPolicy: 'define-first' }],
  },
});
```

The optional **context file** (`uiaudit.context.yaml`) says what the product is, who it is for, what each page must show, the glossary, the voice and the user flows. Rules such as `content/glossary`, `content/missing-info` and the `flow/*` rules read it. See `examples/booking/uiaudit.context.yaml` for a full example and `docs/PLAN.md` section 3 for the schema.

Suppress a single element with `data-uiaudit-disable="rule-id"` (covers its subtree) or `<!-- uiaudit-disable-next-element rule-id -- reason -->`. Suppressions that stop matching are reported as `core/unused-suppression`.

**Integrations:** `@uiaudit/playwright` adds `await expect(page).toBeConsistent()`. `@uiaudit/action` is a GitHub Action that writes a step summary, SARIF and annotations. `@uiaudit/mcp` lets an agent call `lint`, `explain_rule` and `list_rules` on the HTML it just generated.

## Writing a rule or plugin

`uiaudit new plugin acme` scaffolds a plugin with a rule, its RuleTester test and its docs page. A rule declares metadata and returns visitors. The engine walks all pages once, and cross-page rules do their work in `siteEnd`.

```ts
import { defineRule } from '@uiaudit/core';
import { z } from 'zod';

export const onePrimaryButton = defineRule({
  meta: {
    id: 'acme/one-primary-button',
    category: 'communicational',
    description: 'Each page should have exactly one visually dominant button.',
    defaultSeverity: 'warning',
    scope: 'page',
    options: z.object({ max: z.number().int().default(1) }),
    docs: {
      why: 'Several equally prominent buttons make users hesitate about what to do next.',
      bad: '<button class="primary">Save</button> <button class="primary">Publish</button>',
      good: '<button class="primary">Publish</button> <button class="secondary">Save draft</button>',
    },
  },
  create(ctx) {
    return {
      page(page) {
        const primaries = page.nodes.filter((node) => node.role === 'button' && node.attrs.class?.includes('primary'));
        if (primaries.length <= ctx.options.max) return;
        ctx.report({
          message: `${primaries.length} primary buttons on this page (max ${ctx.options.max})`,
          nodeIds: primaries.map((node) => node.id),
          fix: { kind: 'suggestion', text: 'Keep one primary action; make the others secondary.' },
        });
      },
    };
  },
});
```

Bundle rules into a plugin and add a preset:

```ts
import { API_VERSION, definePlugin } from '@uiaudit/core';

export default definePlugin({
  name: 'acme',
  apiVersion: API_VERSION,
  prefixes: ['acme'],
  rules: [onePrimaryButton],
  presets: { recommended: { rules: { 'acme/one-primary-button': 'error' } } },
});
```

Test it in a real browser with `RuleTester`:

```ts
import { RuleTester } from '@uiaudit/testing';

new RuleTester({ viewports: ['desktop'] }).run(onePrimaryButton, {
  valid: [{ html: '<button class="primary">Publish</button><button>Save draft</button>' }],
  invalid: [{ html: '<button class="primary">Save</button><button class="primary">Publish</button>', issues: [{ messageIncludes: '2 primary buttons', nodeCount: 2 }] }],
});
```

Rules can also use shared **analyzers** (`tokens`, `component-clusters`, `site-index`, `concepts`, `readability`) through `uses` and `ctx.analysis(id)`. Plugins can add extractors (extra data captured from the page), sources (what to lint) and formatters.

## Repository layout

| Path | Package |
| --- | --- |
| `packages/core` | engine, config, session, suppressions, baselines, fixes, contract types |
| `packages/capture` | Playwright capture, static server, crawl and sitemap sources, auth |
| `packages/cli` | the `uiaudit` command and `lintTargets` API |
| `packages/testing` | `RuleTester` and `mockLlm` |
| `packages/mcp`, `packages/playwright`, `packages/action` | integrations |
| `packages/formatters` | stylish, json, sarif, markdown, html, csv, github, junit |
| `plugins/*` | visual, interaction, a11y, content, ai |
| `tools/bench` | seeded-defect benchmark |
| `docs` | product plan, build conventions, generated rule docs |
| `examples/booking` | three-page example with seeded defects |

```bash
pnpm typecheck     # strict TypeScript across the repo
pnpm test          # vitest, with real Chromium
pnpm build         # tsup for every package
pnpm docs          # regenerate docs/rules from rule metadata
pnpm bench         # run the seeded-defect benchmark
```

## Rules

40 rules across 6 plugins. Each links to a page generated from the rule's metadata (`pnpm docs`); `uiaudit explain <rule>` prints the same in the terminal. The `ai/*` rules run only when the AI plugin is configured.

### a11y

| rule | scope | default | description |
| --- | --- | --- | --- |
| [`a11y/axe`](docs/rules/a11y/axe.md) | page | error | Other axe-core accessibility violations. |
| [`a11y/button-name`](docs/rules/a11y/button-name.md) | page | error | Buttons should have an accessible name. |
| [`a11y/color-contrast`](docs/rules/a11y/color-contrast.md) | page | error | Text should have enough contrast against its background. |
| [`a11y/image-alt`](docs/rules/a11y/image-alt.md) | page | error | Images should have alternative text. |
| [`a11y/label`](docs/rules/a11y/label.md) | page | error | Form fields should have labels. |
| [`a11y/link-name`](docs/rules/a11y/link-name.md) | page | error | Links should have discernible text. |
| [`a11y/target-size`](docs/rules/a11y/target-size.md) | page | warning | Touch and click targets should be at least 24×24px or spaced well apart. |

### interaction

| rule | scope | default | description |
| --- | --- | --- | --- |
| [`affordance/cursor`](docs/rules/affordance/cursor.md) | page | warning | Clickable elements should show a pointer cursor, and nothing else should. |
| [`flow/broken-step`](docs/rules/flow/broken-step.md) | flow | error | Every action in a flow should work and move the user forward. |
| [`flow/label-continuity`](docs/rules/flow/label-continuity.md) | flow | warning | The control that moves a flow forward should name the page it leads to. |
| [`nav/position-shift`](docs/rules/nav/position-shift.md) | site | warning | The header and navigation should stay in the same place with the same links on every page. |
| [`page/primary-action`](docs/rules/page/primary-action.md) | page | warning | Each page should have one visually dominant main action, labelled as the context expects. |
| [`state/inconsistent-hover`](docs/rules/state/inconsistent-hover.md) | site | warning | Elements that look the same should react to hover the same way. |
| [`state/missing-focus`](docs/rules/state/missing-focus.md) | node | error | Interactive elements should change visibly when they receive keyboard focus. |

### ai

| rule | scope | default | description |
| --- | --- | --- | --- |
| [`ai/concept-review`](docs/rules/ai/concept-review.md) | page | warning | Icon meaning and terminology checked against domain conventions, with user stories inferred from the page. |
| [`ai/content-review`](docs/rules/ai/content-review.md) | page | warning | LLM review of every text unit for usefulness, clarity, labelling, concision and consistency, with guarded rewrites. |
| [`ai/flow-walkthrough`](docs/rules/ai/flow-walkthrough.md) | flow | warning | Step-by-step cognitive walkthrough of each flow against its goal and audience. |
| [`ai/heuristics`](docs/rules/ai/heuristics.md) | page | warning | Critique of each page against chosen usability heuristics, Nielsen's ten by default. |

### visual

| rule | scope | default | description |
| --- | --- | --- | --- |
| [`color/near-duplicate`](docs/rules/color/near-duplicate.md) | site | warning | Colours that are almost, but not exactly, the same should be one colour. |
| [`component/drift`](docs/rules/component/drift.md) | site | warning | Components of the same type should share one style. |
| [`layout/near-alignment`](docs/rules/layout/near-alignment.md) | page | warning | Edges that are almost aligned should be exactly aligned. |
| [`layout/sibling-spacing`](docs/rules/layout/sibling-spacing.md) | page | warning | Repeated sibling items (cards, list items, buttons) should be evenly spaced. |
| [`spacing/off-scale`](docs/rules/spacing/off-scale.md) | node | warning | Padding, margins and gaps should sit on the spacing scale. |
| [`type/scale-sprawl`](docs/rules/type/scale-sprawl.md) | site | warning | Typography should use a small, deliberate set of sizes and families. |

### content

| rule | scope | default | description |
| --- | --- | --- | --- |
| [`content/action-label-drift`](docs/rules/content/action-label-drift.md) | site | warning | The same action should have the same label on every page. |
| [`content/casing`](docs/rules/content/casing.md) | text | warning | Buttons and headings should follow the casing set by the voice rules. |
| [`content/format`](docs/rules/content/format.md) | site | warning | Dates, times, prices and numbers should use one format across the site. |
| [`content/glossary`](docs/rules/content/glossary.md) | text | warning | Use the house term from the glossary instead of the terms it says to avoid. |
| [`content/inclusive`](docs/rules/content/inclusive.md) | text | warning | Avoid gendered, ableist and other non-inclusive language. |
| [`content/label-destination`](docs/rules/content/label-destination.md) | site | warning | Link and button text should match the title of the page it leads to. |
| [`content/length`](docs/rules/content/length.md) | text | warning | Text should stay within the word or sentence limit for its role. |
| [`content/missing-info`](docs/rules/content/missing-info.md) | page | error | Each page shows the information the context says it must show. |
| [`content/placeholder-label`](docs/rules/content/placeholder-label.md) | node | warning | Form fields need a real label, not just placeholder text. |
| [`content/readability`](docs/rules/content/readability.md) | page | warning | Text should not be harder to read than the audience's reading level. |
| [`content/term-variants`](docs/rules/content/term-variants.md) | site | error | One concept should have one name across the whole site. |
| [`content/undefined-abbreviation`](docs/rules/content/undefined-abbreviation.md) | page | warning | Define an abbreviation on the page before using it on its own. |
| [`content/vague-link`](docs/rules/content/vague-link.md) | site | warning | Link text should say where it goes, and the same text should not go to different places. |

### core

| rule | scope | default | description |
| --- | --- | --- | --- |
| [`core/auth-expired`](docs/rules/core/auth-expired.md) | site | error | A login session could not be resolved or verified, so logged-in pages were not audited. |
| [`core/rule-error`](docs/rules/core/rule-error.md) | site | error | A rule crashed while running; the rest of the run continued. |
| [`core/unused-suppression`](docs/rules/core/unused-suppression.md) | site | warning | An inline suppression no longer matches any issue. |

## Benchmark

`tools/bench/` generates small three-page clinic websites (home, services, contact) from a seed, with four brand themes. It then injects known faults: physical (button drift, a 13px gap, uneven sibling gaps, near-duplicate colours, near-alignment), communicational (no focus style, reordered nav, no pointer cursor, dead hover, competing primary buttons), content (one concept with three names, vague links, long button text, placeholder-only labels, undefined abbreviations, non-inclusive wording) and accessibility (missing alt, low contrast, empty buttons). Every fault carries a ground-truth label: the page and the rule IDs that count as finding it. Every fifth site is left clean.

Each site is linted with the zero-config defaults (AI off). An issue that matches no label counts as a false positive. A label counts as found when at least one matching issue is reported.

Latest run (`pnpm bench`, seed 20261201, 60 sites, 12 of them clean, 180 pages, 140s):

| metric | value |
| --- | --- |
| precision | 100.0% (198/198 issues) |
| recall | 98.6% (142/144 faults) |
| F1 | 99.3% |
| false positives on clean sites | 0 |

| category | detected | recall |
| --- | --- | --- |
| accessibility | 23/23 | 100.0% |
| communicational | 35/37 | 94.6% |
| content | 38/38 | 100.0% |
| physical | 46/46 | 100.0% |

The two misses are `dead-hover` faults that landed on a page whose only primary button was also restyled by `button-drift`. The button no longer matches the other primary buttons, so drift is reported and the hover comparison has nothing to compare it with. Full per-fault and per-rule tables are in `tools/bench/results/latest.md`.

These numbers measure seeded, synthetic defects on clean, simple pages. They show the rules find what they are designed to find without false alarms on a tidy base. They do not predict precision on messy real-world sites. AI rules are not part of the benchmark.

## Licence

MIT
