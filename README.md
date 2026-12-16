# uiaudit

A linter for rendered web pages. It checks the parts of a UI that code linters can't see, such as spacing, colours, focus states, accessibility and wording.

[![npm](https://img.shields.io/npm/v/@uiaudit/cli.svg)](https://www.npmjs.com/package/@uiaudit/cli)
[![node](https://img.shields.io/node/v/@uiaudit/cli.svg)](https://nodejs.org)
[![license](https://img.shields.io/npm/l/@uiaudit/cli.svg)](./LICENSE)

uiaudit opens each page in Chromium and audits all of them together as one site. That lets it find problems that only show up across pages. One example is a nav that moves between pages. Another is a button that is 44px tall everywhere except checkout. A third is a feature called "Bulletins" in the menu, "Operation bulletin" in a heading and "OB" on the dashboard.

It works like ESLint. Every issue comes with a rule ID, a severity and the element it applies to, and most come with a fix.

```
examples/booking/home.html (desktop)

  1  warning  #2463ea is nearly identical to #2563eb (ΔE 0.2)
     element  <p.notice> "Operation bulletin: the Leeds clinic is closed on 12 June."
     fix      Use #2563eb instead of #2463ea.
     where    #bulletins > div > div:nth-of-type(1) > p
     rule     color/near-duplicate

  2  warning  margin-top 13px off the 8px spacing scale
     element  <div.card> "Flu vaccines are available from September."
     fix      margin-top: use 16px
     where    #bulletins > div > div:nth-of-type(2)
     rule     spacing/off-scale

✖ 12 issues (1 error, 11 warnings) · 3 pages · 2.8s
```

## Install

You need Node 20 or later.

```bash
npm install --save-dev @uiaudit/cli
```

This also downloads Chromium, the browser uiaudit renders pages in. The download is shared between projects, so it normally happens once per machine. Set `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` to skip it.

Some setups don't run install scripts, including pnpm 10 and `npm install --ignore-scripts`. In that case, download Chromium yourself:

```bash
npx playwright install chromium
```

## Usage

Point it at files, folders, globs or URLs:

```bash
npx uiaudit index.html
npx uiaudit ./dist
npx uiaudit "pages/**/*.html"
npx uiaudit https://example.com
```

You don't need a config file to start. Without one, uiaudit turns on every recommended rule and works out your design tokens (colours, spacing scale, type sizes) from the pages themselves. A few rules depend on information it can't guess, such as your glossary or user flows. Those rules are skipped, and the output says which ones were skipped and why.

To generate a starting config from an existing page or site:

```bash
npx uiaudit init https://example.com
```

This writes `uiaudit.config.ts` and `uiaudit.context.yaml`, which you can then edit.

### Commands

| Command                                                     | What it does                                                                         |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `uiaudit [targets…]`                                        | Lint the given targets, or whatever the config lists                                 |
| `uiaudit visual`, `interaction`, `a11y`, `content`, `flows` | Run one area only                                                                    |
| `uiaudit --rule <id> <target>`                              | Run a single rule                                                                    |
| `uiaudit watch <file>`                                      | Lint again on every save                                                             |
| `uiaudit fix --dry-run`                                     | Show the fixes. Drop `--dry-run` to apply them to local `.html` files                |
| `uiaudit explain <rule>`                                    | Show what a rule checks, why it matters, and examples                                |
| `uiaudit rules`                                             | List every installed rule and whether it is on                                       |
| `uiaudit baseline save`                                     | Record current issues so later runs only report new ones                             |
| `uiaudit audit --changed`                                   | Lint only pages that changed since the baseline                                      |
| `uiaudit auth login <profile>`                              | Save a login so uiaudit can reach signed-in pages (also `check`, `export`, `logout`) |
| `uiaudit glossary review`                                   | Review groups of terms that look like names for the same thing                       |
| `uiaudit init <url\|file>`                                  | Write a starter config and context file                                              |

Useful flags: `--format stylish|compact|json|markdown|html|github`, `--max-warnings <n>`, `--quiet`, `--viewports mobile,desktop`, `--baseline <file>`, `--context <file>`, `--profile <name>`.

The default `stylish` format shows each issue with the element it applies to. `compact` prints two lines per issue, which suits long reports. `-f html -o report.html` marks every issue on a screenshot, using the same numbers as the terminal.

uiaudit exits with `0` when there are no errors and the warning count is within `--max-warnings`. It exits with `1` when there are errors or too many warnings, and with `2` when the config is invalid or the run fails.

### In CI

```bash
npx uiaudit --format github --max-warnings 0
```

The `github` format writes annotations onto the pull request diff. If you'd rather use an Action, `@uiaudit/action` does the same and adds a step summary.

## What it checks

36 rules in four built-in plugins:

- **Visual.** Near-duplicate colours, spacing off the scale, too many type sizes, components that drift from their usual style, edges that are almost aligned, uneven gaps between siblings.
- **Interaction.** Missing focus styles, inconsistent hover states, wrong cursors, navigation that shifts between pages, competing primary buttons, broken steps in a user flow.
- **Accessibility.** The axe-core checks (contrast, accessible names, alt text, labels), plus a 24px minimum target size.
- **Content.** One concept with several names, undefined abbreviations, vague link text, labels that don't match their destination, overlong text, readability, casing, mixed date and number formats, non-inclusive wording, and missing information.

The full list is in [Rules](#rules) below. Run `npx uiaudit explain <rule>` for details on any of them.

## Configuration

uiaudit looks for `uiaudit.config.ts` in the current folder. `.mts`, `.js` and `.json` also work. The config imports the plugins it uses, so install them alongside the CLI:

```bash
npm install --save-dev @uiaudit/core @uiaudit/plugin-visual @uiaudit/plugin-interaction @uiaudit/plugin-a11y @uiaudit/plugin-content
```

```ts
// uiaudit.config.ts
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
  extends: [
    'visual/recommended',
    'interaction/recommended',
    'a11y/recommended',
    'content/recommended',
  ],
  rules: {
    'spacing/off-scale': ['warn', { base: 8 }],
    'content/length': ['warn', { button: 3, heading: 8 }],
    'content/term-variants': ['error', { abbreviationPolicy: 'define-first' }],
  },
});
```

### Context file

`uiaudit.context.yaml` is optional. It describes the product in terms the rules can check against: who it's for, what each page has to show, your glossary, your voice and tone rules, and the user flows to step through. `content/glossary`, `content/casing`, `content/missing-info` and the `flow/*` rules all need it.

`uiaudit init` writes a first draft for you. The [booking example](examples/booking/uiaudit.context.yaml) shows a complete one.

### Ignoring issues

To silence a rule for one element and everything inside it, add an attribute:

```html
<section data-uiaudit-disable="color/near-duplicate">…</section>
```

To silence the next element only, add a comment with a reason:

```html
<!-- uiaudit-disable-next-element content/length -- legal wording, can't shorten -->
<button>…</button>
```

If a suppression stops matching anything, uiaudit reports it as `core/unused-suppression`, so stale ones don't pile up.

## Integrations

- **Playwright.** `@uiaudit/playwright` adds a matcher you can use in existing tests: `await expect(page).toBeConsistent()`.
- **GitHub Actions.** `@uiaudit/action` posts annotations and a step summary.
- **AI agents.** `@uiaudit/mcp` is an MCP server (run `uiaudit-mcp`). It gives an agent `lint`, `explain_rule` and `list_rules` tools, so it can check HTML it has just generated.

## Writing your own rules

The built-in rules use the same public API as your own rules, so a custom rule can do anything a built-in one does. Generate a plugin with a sample rule, a test and a docs page:

```bash
npx uiaudit new plugin acme
```

A rule declares its metadata and returns visitors. The engine walks every page once. Rules that compare pages do that work in `siteEnd`.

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
        const primaries = page.nodes.filter(
          (node) =>
            node.role === 'button' && node.attrs.class?.includes('primary'),
        );
        if (primaries.length <= ctx.options.max) return;
        ctx.report({
          message: `${primaries.length} primary buttons on this page (max ${ctx.options.max})`,
          nodeIds: primaries.map((node) => node.id),
          fix: {
            kind: 'suggestion',
            text: 'Keep one primary action; make the others secondary.',
          },
        });
      },
    };
  },
});
```

Group rules into a plugin and give it a preset:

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

Test rules in a real browser with `RuleTester` from `@uiaudit/testing`:

```ts
import { RuleTester } from '@uiaudit/testing';

new RuleTester({ viewports: ['desktop'] }).run(onePrimaryButton, {
  valid: [
    {
      html: '<button class="primary">Publish</button><button>Save draft</button>',
    },
  ],
  invalid: [
    {
      html: '<button class="primary">Save</button><button class="primary">Publish</button>',
      issues: [{ messageIncludes: '2 primary buttons', nodeCount: 2 }],
    },
  ],
});
```

Rules can also reuse shared analyzers (`tokens`, `component-clusters`, `site-index`, `concepts`, `readability`) by listing them in `uses` and reading them with `ctx.analysis(id)`. Besides rules, plugins can add extractors (extra data captured from each page), sources (new kinds of target) and output formatters.

## Rules

Each rule has a docs page in [`docs/rules`](docs/rules), generated from its metadata. `npx uiaudit explain <rule>` prints the same page in your terminal.

### Accessibility

| Rule                  | Default | Checks that                                                        |
| --------------------- | ------- | ------------------------------------------------------------------ |
| `a11y/axe`            | error   | no other axe-core violations are present                           |
| `a11y/button-name`    | error   | buttons have an accessible name                                    |
| `a11y/color-contrast` | error   | text has enough contrast with its background                       |
| `a11y/image-alt`      | error   | images have alt text                                               |
| `a11y/label`          | error   | form fields have labels                                            |
| `a11y/link-name`      | error   | links have readable text                                           |
| `a11y/target-size`    | warning | click and touch targets are at least 24×24px, or spaced well apart |

### Interaction

| Rule                       | Default | Checks that                                                                   |
| -------------------------- | ------- | ----------------------------------------------------------------------------- |
| `affordance/cursor`        | warning | clickable things show a pointer cursor, and nothing else does                 |
| `flow/broken-step`         | error   | every action in a flow works and moves the user on                            |
| `flow/label-continuity`    | warning | the control that moves a flow forward names the page it leads to              |
| `nav/position-shift`       | warning | the header and nav stay in the same place, with the same links, on every page |
| `page/primary-action`      | warning | each page has one dominant main action with the label you'd expect            |
| `state/inconsistent-hover` | warning | elements that look the same react to hover the same way                       |
| `state/missing-focus`      | error   | interactive elements change visibly on keyboard focus                         |

### Visual

| Rule                     | Default | Checks that                                                  |
| ------------------------ | ------- | ------------------------------------------------------------ |
| `color/near-duplicate`   | warning | colours that are almost the same are made the same           |
| `component/drift`        | warning | components of one type share one style                       |
| `layout/near-alignment`  | warning | edges that are almost aligned are exactly aligned            |
| `layout/sibling-spacing` | warning | repeated items such as cards or list items are evenly spaced |
| `spacing/off-scale`      | warning | padding, margins and gaps sit on the spacing scale           |
| `type/scale-sprawl`      | warning | the site uses a small set of font sizes and families         |

### Content

| Rule                             | Default | Checks that                                                                   |
| -------------------------------- | ------- | ----------------------------------------------------------------------------- |
| `content/action-label-drift`     | warning | the same action has the same label on every page                              |
| `content/casing`                 | warning | buttons and headings follow your casing rules                                 |
| `content/format`                 | warning | dates, times, prices and numbers use one format across the site               |
| `content/glossary`               | warning | the glossary's preferred term is used instead of the ones it lists to avoid   |
| `content/inclusive`              | warning | wording avoids gendered, ableist and other non-inclusive terms                |
| `content/label-destination`      | warning | link and button text matches the title of the page it opens                   |
| `content/length`                 | warning | text stays within the word or sentence limit for its role                     |
| `content/missing-info`           | error   | each page shows what the context file says it must                            |
| `content/placeholder-label`      | warning | form fields have a real label, not only a placeholder                         |
| `content/readability`            | warning | text is no harder to read than your audience's reading level                  |
| `content/term-variants`          | error   | each concept has one name across the site                                     |
| `content/undefined-abbreviation` | warning | abbreviations are spelled out on the page before they're used alone           |
| `content/vague-link`             | warning | link text says where it goes, and the same text always goes to the same place |

### Core

| Rule                      | Default | Reports when                                                        |
| ------------------------- | ------- | ------------------------------------------------------------------- |
| `core/auth-expired`       | error   | a saved login couldn't be verified, so signed-in pages were skipped |
| `core/rule-error`         | error   | a rule crashed (the rest of the run still finishes)                 |
| `core/unused-suppression` | warning | an inline suppression no longer matches any issue                   |

## How accurate is it?

The repo includes a benchmark that generates small three-page sites, plants known defects in them and checks what uiaudit finds with its default settings. One site in five is left clean to catch false alarms. On the latest run (60 sites, 180 pages, 144 planted defects):

| Precision      | Recall          | False positives on clean sites |
| -------------- | --------------- | ------------------------------ |
| 100% (198/198) | 98.6% (142/144) | 0                              |

Both misses were hover defects on buttons whose style had also been changed. Once a button no longer matches the others, there's nothing to compare its hover state against.

Keep in mind that these sites are synthetic and tidy. The benchmark shows the rules find what they were built to find without false alarms. It doesn't tell you how precise uiaudit will be on a messy production site. Full results are in [`tools/bench/results/latest.md`](tools/bench/results/latest.md).

## Contributing

uiaudit is a pnpm monorepo. To work on it from source:

```bash
git clone <repo-url>
cd uiaudit
pnpm install
pnpm build
pnpm uiaudit examples/booking/*.html
```

| Script           | What it does                               |
| ---------------- | ------------------------------------------ |
| `pnpm typecheck` | Strict TypeScript across the repo          |
| `pnpm test`      | Vitest, with real Chromium                 |
| `pnpm build`     | Build every package with tsup              |
| `pnpm docs`      | Regenerate `docs/rules` from rule metadata |
| `pnpm bench`     | Run the seeded-defect benchmark            |

| Path                                                     | Contents                                                     |
| -------------------------------------------------------- | ------------------------------------------------------------ |
| `packages/core`                                          | Engine, config, suppressions, baselines, fixes, public types |
| `packages/capture`                                       | Playwright capture, static server, crawling, sitemaps, auth  |
| `packages/cli`                                           | The `uiaudit` command                                        |
| `packages/testing`                                       | `RuleTester`                                                 |
| `packages/formatters`                                    | stylish, compact, json, markdown, html, github               |
| `packages/mcp`, `packages/playwright`, `packages/action` | Integrations                                                 |
| `plugins/*`                                              | The visual, interaction, a11y and content plugins            |
| `tools/bench`                                            | The benchmark                                                |
| `examples/booking`                                       | Three-page example site with planted defects                 |

## License

[MIT](./LICENSE)
