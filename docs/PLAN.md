# uiaudit — An Extensible Linter for UI Design and Content (TypeScript Plan)

uiaudit is a linter for rendered interfaces: single-file HTML artifacts and live websites. It works like ESLint does for code, or fallow does for codebase health: point it at something and it returns a list of issues. Each issue has a rule ID, a severity, a location, an explanation and, where possible, a fix. It checks visual consistency, interaction behaviour, accessibility and content quality across whole sites and user flows. Rules can read a shared **audit context**: what the product is, who it's for, and what each page is meant to do.

**Every check is a rule, and every rule lives in a plugin.** The built-in checks use exactly the same public API you'd use to write your own. Adding something later means writing a plugin, not changing the core.

Inspired by:

- Huynh & Pan, _"A Framework for Enhancing UI Consistency Through Artificial Intelligence"_ (JESK 2025, 44(6): 747–759)
- the Helper AI Design Review Figma plugin
- the design of fallow: a deterministic core, one command per analysis, explainable rules, baselines, stale-suppression checks and stable machine-readable output

---

## 1. How it works

```
uiaudit.config.ts  +  uiaudit.context.yaml (optional)
         │
         ▼
Sources     → what to lint: URLs, a crawl, .html files, flows from the context
Capture     → Playwright + core extractors + plugin extractors
Session     → all pages together: UINodes, TextUnits, flow runs, extractor data
Analyzers   → shared facts computed once, on demand: tokens, component clusters, concept clusters, SiteIndex
Rules       → each enabled rule visits the session and reports issues
Filters     → inline suppressions, config ignores, baseline, severity overrides
Formatters  → terminal, JSON, SARIF, Markdown, HTML overlay, CSV, GitHub annotations
Exit code   → 0 = no errors · 1 = errors (or too many warnings) · 2 = config or run failure
```

Key design choices:

1. **It behaves like a linter.** Rules have IDs and severities. There's a config file, presets, inline suppressions, baselines, `explain`, fix suggestions, and exit codes for CI.
2. **Everything is a plugin.** Rules, shared analyses, page extractors, input sources and output formats are all registered through one plugin API. The core ships no checks of its own.
3. **The core is deterministic, and AI is an opt-in plugin.** This follows fallow's "no AI inside the analyzer" principle. The default rules give the same result on every run. AI-assisted rules live in a separate plugin, are off unless you enable them, and are labelled as AI in the output.
4. **Context is an input, not a guess.** It's a reviewable file that any rule can read.
5. **Pages are linted together as one session.** Cross-page and cross-flow checks are ordinary rules.

Built-in categories (plugins can add more). The first three follow the paper's taxonomy (Ozok & Salvendy, 2000):

- **Physical:** how things look (colour, spacing, type, size, alignment).
- **Communicational:** how things behave and respond (hover, focus, navigation, feedback).
- **Conceptual:** whether meaning and icons match what users expect.
- **Content:** what the text says. Is it useful, clear, correctly labelled, concise and consistent?
- **Accessibility.**

---

## 2. Linter architecture and extension points

### 2.1 What you can extend

| You want to add…                               | Extension point         | Example                                                                       |
| ---------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------- |
| a new check                                    | **rule**                | "only one primary button per page"                                            |
| a calculation several rules share              | **analyzer**            | inferred design tokens, concept clusters                                      |
| extra data pulled from the page during capture | **extractor**           | read `data-component` attributes, collect `<meta>` tags, record image sizes   |
| a new kind of input                            | **source**              | sitemap, Storybook stories, a folder of artifacts, later Figma/Penpot exports |
| a new output                                   | **formatter**           | Slack message, Jira tickets, JUnit XML                                        |
| a bundle of the above, with default settings   | **plugin** + **preset** | `@acme/uiaudit-plugin-brand` with a `recommended` preset                      |

All six are plain TypeScript objects created with `define*` helpers from `@uiaudit/core`.

### 2.2 Rules

Rules follow the ESLint pattern. A rule declares metadata and returns **visitors**, and the engine walks the session once, calling each rule's visitors as it goes. Rules that compare across pages do their work in `siteEnd`, after everything has been visited.

```ts
// packages/core/src/rule.ts
export interface RuleMeta<O> {
  id: string; // 'prefix/name', e.g. 'content/term-variants'
  category: Category | string; // plugins may add categories
  description: string;
  defaultSeverity: Severity;
  scope: 'node' | 'text' | 'page' | 'flow' | 'site';
  options?: z.ZodType<O>; // validated rule options, with defaults
  uses?: string[]; // analyzers this rule needs, e.g. ['tokens', 'concepts']
  requires?: ('context' | 'flows' | 'states' | 'llm')[]; // skipped with a one-line notice if missing
  fixable?: 'suggestion' | 'html'; // suggestion only, or a patch the engine can apply to local .html files
  ai?: boolean; // uses an LLM; runs only when the AI plugin is enabled
  docs: { why: string; good?: string; bad?: string; url?: string }; // shown by `uiaudit explain`
}

export interface RuleContext<O> {
  options: O;
  session: AuditSession;
  context: ProductContext | null;
  analysis<T>(id: string): T; // results of the analyzers listed in `uses`
  llm?: LlmService; // only for ai rules
  report(issue: IssueInput): void;
}

export interface Visitors {
  node?(n: UINode): void;
  text?(t: TextUnit): void;
  page?(p: PageSnapshot): void;
  flow?(f: FlowRun): void;
  siteEnd?(): void | Promise<void>; // after everything is visited: cross-page logic
  // Selector keys narrow what's visited, e.g. 'node[role=button]' or 'text[role=error]'.
  [selector: string]: ((x: any) => void | Promise<void>) | undefined;
}

export function defineRule<O = {}>(rule: {
  meta: RuleMeta<O>;
  create(ctx: RuleContext<O>): Visitors;
}) {
  return rule;
}
```

A complete custom rule:

```ts
// @acme/uiaudit-plugin-brand/src/rules/one-primary-button.ts
import { defineRule } from '@uiaudit/core';
import { z } from 'zod';

export default defineRule({
  meta: {
    id: 'acme/one-primary-button',
    category: 'communicational',
    description: 'Each page should have exactly one visually dominant button.',
    defaultSeverity: 'warning',
    scope: 'page',
    options: z.object({ max: z.number().int().default(1) }),
    uses: ['component-clusters'],
    docs: {
      why: 'Several equally prominent buttons make users hesitate about what to do next.',
      bad: '<button class="primary">Save</button> <button class="primary">Publish</button>',
      good: '<button class="primary">Publish</button> <button class="secondary">Save draft</button>',
    },
  },
  create(ctx) {
    const clusters = ctx.analysis<ComponentClusters>('component-clusters');
    return {
      page(p) {
        const primaries = clusters.primaryButtons(p.pageId);
        if (primaries.length > ctx.options.max) {
          ctx.report({
            message: `${primaries.length} primary buttons on this page (max ${ctx.options.max})`,
            nodeIds: primaries.map((n) => n.id),
            fix: {
              kind: 'suggestion',
              text: 'Keep one primary action; make the others secondary.',
            },
          });
        }
      },
    };
  },
});
```

The engine fills in everything the rule doesn't need to know about: rule ID, category, configured severity, page and viewport, selectors and boxes for each node, and a stable **fingerprint** for baselines.

### 2.3 Analyzers: shared facts

Analyzers do expensive work once, so many rules can reuse it.

```ts
export const concepts = defineAnalyzer({
  id: 'concepts',
  dependsOn: ['site-index'],
  run: (session, deps) => buildConceptClusters(session, deps['site-index']), // section 8.3
});
```

- An analyzer runs only if an enabled rule `uses` it. It runs once per session, and its result is cached by session hash.
- Dependencies are resolved in order. A dependency cycle is a config error.
- Built-in analyzers: `site-index`, `tokens`, `component-clusters`, `concepts`, `readability`.

### 2.4 Extractors: extra data from the page

```ts
export const dataComponents = defineExtractor({
  id: 'data-components',
  // Runs inside the browser via page.evaluate, so it must be self-contained.
  inPage: () =>
    Array.from(document.querySelectorAll('[data-component]')).map((el) => ({
      name: el.getAttribute('data-component'),
      id: el.id || null,
    })),
  // Optional: onPage(page) gets the Playwright Page, for network data or interaction.
});

declare module '@uiaudit/core' {
  interface SnapshotExt {
    'data-components': { name: string | null; id: string | null }[];
  }
}
```

The result is stored at `snapshot.ext['data-components']`. It's fully typed for rules, thanks to the module augmentation above.

### 2.5 Sources: what gets linted

```ts
export const sitemap = defineSource({
  id: 'sitemap',
  options: z.object({ url: z.string().url(), limit: z.number().default(50) }),
  async targets(opts) {
    /* read sitemap.xml → [{ id, url }] */
  },
});
```

- **Built-in sources:** `urls`, `files` (glob of `.html` files), `crawl`, and `flows` (from the context file).
- **Later:** a `storybook` source, and `penpot`/`figma` export adapters. Adapters convert design files into the same `UINode`/`TextUnit` model, so most rules work on designs unchanged. Rules that need browser-only data, like hover states, declare `requires: ['states']` and are skipped automatically.

### 2.6 Formatters: where results go

```ts
export const slack = defineFormatter({
  id: 'slack',
  format: (result: LintResult) => toSlackBlocks(result),
});
```

Built-in formatters:

| Formatter  | Output                            |
| ---------- | --------------------------------- |
| `stylish`  | default terminal output           |
| `json`     | the stable output contract (2.13) |
| `sarif`    | GitHub code scanning              |
| `markdown` | PR comments                       |
| `html`     | screenshots with issues boxed     |
| `csv`      | content rewrites for writers      |
| `github`   | inline annotations                |
| `junit`    | test reports                      |

### 2.7 Plugins and presets

```ts
// @acme/uiaudit-plugin-brand/src/index.ts
import { definePlugin } from '@uiaudit/core';

export default definePlugin({
  name: 'brand',
  apiVersion: 1,
  prefixes: ['acme'], // rule-ID prefixes this plugin owns
  rules: [onePrimaryButton, logoLinksHome, approvedFonts],
  analyzers: [],
  extractors: [dataComponents],
  sources: [],
  formatters: [],
  presets: {
    recommended: {
      rules: {
        'acme/one-primary-button': 'error',
        'acme/approved-fonts': 'warn',
      },
    },
  },
});
```

- A rule ID is `prefix/name`. Each plugin declares the prefixes it owns, and two plugins can't own the same one.
- `apiVersion` is checked at load time. A plugin built for a different API version fails with a clear message instead of breaking at runtime.
- The first-party checks ship as plugins built exactly this way:

| Plugin                        | Contains                                                                     | Prefixes                                          |
| ----------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------- |
| `@uiaudit/plugin-visual`      | `tokens` + `component-clusters` analyzers; physical rules (section 7)        | `color`, `spacing`, `type`, `component`, `layout` |
| `@uiaudit/plugin-interaction` | hover, focus, cursor, navigation and flow rules (section 7)                  | `state`, `affordance`, `nav`, `page`, `flow`      |
| `@uiaudit/plugin-a11y`        | axe-core rules                                                               | `a11y`                                            |
| `@uiaudit/plugin-content`     | `site-index`, `concepts`, `readability` analyzers; content rules (section 8) | `content`                                         |
| `@uiaudit/plugin-ai`          | LLM service and AI rules (section 9); **opt-in**                             | `ai`                                              |

### 2.8 Config

A flat, typed config file. JSON is accepted too, for projects that don't use TypeScript.

```ts
// uiaudit.config.ts
import { defineConfig } from '@uiaudit/core';
import visual from '@uiaudit/plugin-visual';
import interaction from '@uiaudit/plugin-interaction';
import a11y from '@uiaudit/plugin-a11y';
import content from '@uiaudit/plugin-content';
import ai from '@uiaudit/plugin-ai';
import brand from '@acme/uiaudit-plugin-brand';

export default defineConfig({
  context: './uiaudit.context.yaml',
  sources: [
    { use: 'files', include: ['artifacts/**/*.html'] },
    { use: 'flows' },
  ],
  viewports: ['mobile', 'desktop'],
  auth: {
    default: 'member',
    profiles: {
      member: {
        /* manual and/or scripted login, see 5.1 */
      },
    },
  },
  plugins: [
    visual,
    interaction,
    a11y,
    content,
    brand,
    ai({ provider: 'anthropic' }),
  ],
  extends: [
    'visual/recommended',
    'interaction/recommended',
    'a11y/recommended',
    'content/recommended',
    'brand/recommended',
  ],
  rules: {
    'spacing/off-scale': ['error', { base: 8 }],
    'content/length': ['warn', { button: 3, heading: 8 }],
    'content/term-variants': ['error', { abbreviationPolicy: 'define-first' }],
    'type/scale-sprawl': 'off',
  },
  overrides: [{ pages: ['legal/*'], rules: { 'content/readability': 'off' } }],
  ignore: [{ selector: '.third-party-widget' }],
});
```

**Zero config:** `uiaudit ./artifact.html` with no config file runs every deterministic `recommended` preset, with inferred tokens and no AI. Rules that need a context file are skipped with a one-line notice. That makes the first run instant, as with fallow.

### 2.9 Suppressions and baselines

**Inline suppressions in the HTML:**

```html
<div data-uiaudit-disable="spacing/off-scale component/drift">…</div>
<!-- whole subtree -->
<!-- uiaudit-disable-next-element content/length -- legal wording, approved by counsel -->
<p>…</p>
```

- **Config:** `ignore` and `overrides` handle anything you can't or don't want to annotate in the HTML.
- **Stale suppressions:** a suppression that no longer matches any issue is itself reported, as `core/unused-suppression`. This is the same idea as fallow's stale-suppression check, and stops suppressions piling up.
- **Baselines:** `uiaudit baseline save` stores the fingerprint of every current issue (rule + page + structural selector path + text hash). After that, runs report only new issues. Fingerprints don't use pixel positions, so they survive small layout shifts.

### 2.10 Explain and documentation

`uiaudit explain content/term-variants` prints:

- what the rule checks and why it matters
- good and bad examples
- its options, with defaults
- which analyzers it uses and what it requires

The docs site is generated from the same `meta`, so every rule, including third-party ones, is documented by construction.

### 2.11 Testing rules

```ts
import { RuleTester } from '@uiaudit/testing';
import rule from './one-primary-button';

new RuleTester({ viewports: ['desktop'], css: BUTTON_CSS }).run(rule, {
  valid: [
    {
      html: '<button class="primary">Publish</button><button class="secondary">Save</button>',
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

- Each fixture is rendered in a real headless browser. One browser is shared across tests, so they stay fast. Only the rule under test and its analyzers run.
- Fixtures can be multi-page (`pages: { home: '…', confirm: '…' }`) and can include a `context` and `flows`, so cross-page rules are testable too.
- AI rules are tested against **recorded** LLM responses, so tests stay offline and deterministic.

### 2.12 Scaffolding

```bash
uiaudit new plugin acme                              # plugin package, preset, test setup
uiaudit new rule acme/one-primary-button --scope page   # rule file, docs stub, test file with valid/invalid cases
```

### 2.13 Stable output contract

- JSON output carries a `schemaVersion` and is published as a JSON Schema, so CI tools and AI agents can rely on it.
- Each issue has:
  - `ruleId`, `category`, `severity`
  - `message`, `why`
  - `location`: `{ pageId, url, viewport, nodeIds, selectors, boxes }`
  - `fix?`
  - `fingerprint`
  - `source` (`rule` or `ai`) and `confidence`
- The plugin API follows semver, and plugins declare the `apiVersion` they were built for.

### 2.14 Engine run order

1. Load and validate the config and context (zod).
2. Resolve plugins, prefixes and presets into the effective rule set for each page.
3. Ask sources for the list of targets. Then resolve and verify a login session for every auth profile those targets use (5.1), and stop early with `core/auth-expired` if one can't be resolved.
4. Capture pages in a worker pool. Snapshots are cached by URL + HTML hash + viewport + extractor versions, so unchanged pages aren't re-rendered.
5. Build the session.
6. Run the analyzers that enabled rules need, in dependency order, with caching.
7. Traverse once, dispatching visitors by scope and selector. Then run `siteEnd` hooks. AI rules run last, with a concurrency limit.
8. Apply suppressions, then the baseline, then severity overrides.
9. Sort issues in a stable order (severity, page, position), format them, and set the exit code.

If one rule crashes, it's reported as `core/rule-error` for that rule and the rest of the run continues.

### 2.15 Repo layout (pnpm workspaces, MIT licence)

```
uiaudit/
  packages/
    core/          engine, define* APIs, config + context loading, session model, suppressions, baseline
    capture/       Playwright capture, core extractors, flow runner, snapshot cache, auth sessions
    testing/       RuleTester, fixture helpers, recorded-LLM mocks
    cli/           commands (section 10)
    mcp/           MCP server: lets AI agents lint the pages and artifacts they generate
    playwright/    expect(page).toBeConsistent()
    action/        GitHub Action
    formatters/    stylish, json, sarif, markdown, html, csv, github, junit
  plugins/
    visual/        tokens + component-clusters analyzers, physical rules
    interaction/   state, cursor, nav, page and flow rules
    a11y/          axe-core rules
    content/       text analysis, site-index + concepts + readability analyzers, content rules
    ai/            LLM service (OpenAI, Anthropic, Ollama), AI rules, prompts, cache
  tools/
    bench/         seeded-defect pages + precision/recall scorer (dev only, not published)
  docs/            rule docs generated from rule metadata
```

**Stack**

| Purpose                           | Library                                                                                                                                                                                                |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Browser capture                   | `playwright`                                                                                                                                                                                           |
| Accessibility                     | `@axe-core/playwright`                                                                                                                                                                                 |
| Colour maths (ΔE colour distance) | `culori`                                                                                                                                                                                               |
| Text analysis                     | `unified` + `retext-english` with `retext-readability`, `retext-passive`, `retext-simplify`, `retext-equality`, `retext-repeated-words`; `write-good`; `compromise` (noun phrases for term extraction) |
| Config, context, schemas          | `jiti` (load `.ts` config), `yaml`, `zod`, `zod-to-json-schema`                                                                                                                                        |
| CLI                               | `commander`                                                                                                                                                                                            |
| MCP server                        | `@modelcontextprotocol/sdk`                                                                                                                                                                            |
| Build / tests                     | `tsup` / `vitest`                                                                                                                                                                                      |

---

## 3. Audit context

Without context, an audit judges each page in isolation. It can't know that "Book" is the house term, that readers are older patients, or that page 3 follows page 2. The context file supplies that, and every check uses it.

### 3.1 The context file

```yaml
# uiaudit.context.yaml
product:
  name: ClinicBook
  purpose: Let patients book and change clinic appointments online.
  domain: healthcare booking

audience:
  who: Adult patients, many 60+, low-to-medium confidence with technology
  readingLevel: 7 # target school grade
  locale: en-GB

voice:
  tone: calm, plain, reassuring
  rules:
    - Sentence case for buttons and headings
    - Address the user as "you"
    - Explain any medical term the first time it appears

glossary: # one concept → one name (see 8.3)
  - term: Book
    avoid: [Reserve, Schedule, Transmit]
  - term: Appointment
    avoid: [Slot, Session, Booking]
  - term: Operation bulletin
    short: Bulletin # allowed short form, only after the full term appears on the page
    abbreviation: OB
    abbreviationPolicy: define-first # never | define-first | allowed
    avoid: [Ops bulletin, Notice]

distinct: # look alike but are NOT the same thing (suppresses false matches)
  - [Bulletin, Safety bulletin]

locked: # text that may be flagged but never rewritten
  - selector: '[data-legal]'
  - pattern: "£\\d+"

references: # extra documents given to the LLM
  - ./docs/content-style-guide.md
  - ./docs/prd-booking.md

pages:
  - id: home
    url: /
    purpose: Explain the service and start a booking
    primaryAction: Book an appointment
  - id: pick-time
    url: /book/time
    purpose: Choose a date and time
    primaryAction: Continue
    arrivesFrom: [home]
  - id: confirm
    url: /book/confirm
    purpose: Review details and confirm
    primaryAction: Confirm booking
    mustShow: [date, time, clinic address, price]

flows:
  - name: Book an appointment
    goal: Book for 1 person on 6 June
    steps:
      - page: home
        do: ["click role=button[name='Book an appointment']"]
      - page: pick-time
        do:
          [
            'click text=6 June',
            'click text=10:00',
            "click role=button[name='Continue']",
          ]
      - page: confirm
  - name: Change an appointment
    goal: Move an existing booking to 8 June
    steps:
      - page: home
        do: ['click text=My appointments']
      - page: my-appointments
        do: ['click text=Change']
      - page: pick-time
```

Notes:

- `steps[].do` lets the flow runner reach states behind interaction: forms, modals, error messages and later steps. For a single-file HTML artifact, "pages" can be **views** of the same URL, reached through actions.
- `mustShow` declares information a page needs. Content checks verify it's actually present.

### 3.2 No context file? Infer it, then let a human confirm it

`uiaudit init <url|file>` crawls the site and asks the LLM to draft the context:

- each page's purpose and primary action
- a guess at the audience and reading level
- a glossary built from the most-used terms and their variants
- candidate flows, built from navigation links

It writes `uiaudit.context.yaml` for you to edit. From then on the context is **human-approved**, not re-guessed on every run, which keeps results stable.

### 3.3 The session: all pages audited together

```ts
interface AuditSession {
  context: ProductContext;
  pages: PageSnapshot[]; // every page/view × viewport
  flows: FlowRun[]; // ordered captures from executing each flow
  tokens: TokenSet; // supplied or inferred across ALL pages
  index: SiteIndex; // cross-page lookups
}

interface SiteIndex {
  components: Map<string, UINode[]>; // role → nodes across all pages
  terms: Map<string, TextUnit[]>; // normalised term → every place it appears
  concepts: ConceptCluster[]; // groups of names that refer to the same thing (see 8.3)
  actions: Map<string, TextUnit[]>; // action intent (e.g. "submit booking") → labels used for it
  nav: Map<string, NavSnapshot>; // pageId → header/nav structure and position
}
```

Every rule receives the whole session, so a rule can compare any page against any other page.

### 3.4 How context reaches the LLM

Every LLM call gets a layered prompt:

1. **Global context:** product, audience, voice, glossary and reference documents. This part is identical for every call, so it's sent as a cached prompt prefix and costs little after the first call.
2. **Page context:** purpose, primary action, `mustShow`, and where the user arrives from.
3. **Cross-page excerpts** from the `SiteIndex`, pulled in only where relevant. Example: "This action is labelled 'Book' on 4 pages and 'Reserve' on 1."
4. **The page itself:** screenshot plus compact nodes and text.

For **flows**, the LLM gets the step screenshots in order and does a cognitive walkthrough at each step:

- Given the goal, would this audience know what to do here?
- Does this page match the button that led here?
- Does the user have the information needed to decide?

### 3.5 Context makes fuzzy checks deterministic

| Context field                                     | Rule it enables                                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `glossary`                                        | `content/glossary`: flags "Reserve" where the house term is "Book"                                           |
| `glossary` (`short`, `abbreviation`) + `distinct` | `content/term-variants`: the same thing called "Operation bulletin", "Bulletin" and "OB" in different places |
| `primaryAction`                                   | `page/primary-action`: exactly one visually dominant button, labelled as expected                            |
| `mustShow`                                        | `content/missing-info`: the required information is present on the page                                      |
| `flows`                                           | `flow/label-continuity`: "Continue to payment" leads to a page titled "Checkout"? Flagged                    |
| `audience.readingLevel`                           | readability thresholds                                                                                       |
| `voice.rules`                                     | casing and person checks                                                                                     |
| `locked`                                          | content rewrites are suppressed for matching text                                                            |

---

## 4. Core types

```ts
// packages/core/src/types.ts
export type Category =
  | 'physical'
  | 'communicational'
  | 'conceptual'
  | 'content'
  | 'accessibility';
export type Severity = 'error' | 'warning' | 'info';

export interface UINode {
  id: string; // stable hash of page + selector + text
  pageId: string;
  parentId: string | null; // keeps the tree, for sibling/containment rules
  selector: string;
  tag: string;
  role: string | null; // ARIA role or inferred ('button', 'link', 'heading', 'input'…)
  text: string;
  box: { x: number; y: number; w: number; h: number };
  styles: {
    color: string;
    background: string;
    borderColor: string;
    borderRadius: string;
    fontFamily: string;
    fontSize: number;
    fontWeight: number;
    lineHeight: number;
    padding: [number, number, number, number];
    gap: number;
    boxShadow: string;
    cursor: string;
  };
  states?: Partial<
    Record<'hover' | 'focus' | 'disabled', Partial<UINode['styles']>>
  >;
}

export type TextRole =
  | 'title'
  | 'heading'
  | 'body'
  | 'button'
  | 'link'
  | 'nav'
  | 'label'
  | 'placeholder'
  | 'helper'
  | 'error'
  | 'empty-state'
  | 'alt'
  | 'tooltip';

export interface TextUnit {
  id: string;
  nodeId: string;
  pageId: string;
  role: TextRole;
  text: string;
  section?: string; // nearest heading
  neighbours?: string[]; // nearby text, for context
  destination?: string; // for links/buttons: the page or view it leads to
  locked: boolean; // legal/safety/price text: flag only, never rewrite
}

export interface PageSnapshot {
  pageId: string;
  url: string;
  viewport: { name: string; width: number; height: number };
  screenshot: string;
  nodes: UINode[];
  text: TextUnit[];
  a11y: unknown; // axe results
}

export interface FlowRun {
  name: string;
  goal: string;
  steps: {
    pageId: string;
    snapshot: PageSnapshot;
    actionTaken?: string;
    error?: string;
  }[];
}

export interface Finding {
  ruleId: string;
  category: Category;
  severity: Severity;
  message: string; // what's wrong
  why: string; // why it matters, ideally tied to the context
  fix?: string; // token or text suggestion
  rewrite?: { before: string; after: string }; // content findings
  nodeIds: string[]; // must refer to real nodes
  pages: string[];
  flow?: string;
  source: 'rule' | 'ai';
  confidence: number; // rules = 1; AI = how often it agreed with itself
  fingerprint: string; // stable ID for baselines and suppressions
}

// Rules, analyzers, extractors, sources, formatters and plugins are defined in section 2.
// Each ctx.report() call becomes a Finding (an "issue" in the output), with a fingerprint added by the engine.
```

---

## 5. Capture

```ts
// packages/capture/src/capture.ts
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

export async function capturePage(
  browser: Browser,
  page: PageDef,
  vp: Viewport,
): Promise<PageSnapshot> {
  const tab = await browser.newPage({ viewport: vp, reducedMotion: 'reduce' });
  await tab.goto(toUrl(page.url), { waitUntil: 'networkidle' });
  await runActions(tab, page.do ?? []); // reach views behind interaction
  await tab.evaluate(() => document.fonts.ready);
  await tab.addStyleTag({
    content: '*{animation:none!important;transition:none!important}',
  });

  const nodes = await tab.evaluate(extractNodes); // visible elements + computed styles
  const text = await tab.evaluate(extractText); // TextUnits with roles and neighbours
  await captureStates(tab, nodes); // hover + focus on interactive nodes
  const a11y = await new AxeBuilder({ page: tab }).analyze();
  const screenshot = await saveShot(tab, page.id, vp);
  await tab.close();
  return {
    pageId: page.id,
    url: page.url,
    viewport: vp,
    screenshot,
    nodes,
    text,
    a11y,
  };
}

export async function runFlow(
  browser: Browser,
  flow: FlowDef,
  vp: Viewport,
): Promise<FlowRun> {
  // One tab for the whole flow, so state (form inputs, cookies) carries over.
  // Capture a snapshot at each step BEFORE its actions run, then perform the actions.
  // A failed action is itself a finding: the flow is broken.
}
```

**Extraction**

- `extractNodes` walks the DOM, skips invisible elements, and reads a whitelist of computed styles. It infers roles (`<button>`, `role="button"`, or a padded `<a>` with a background = button) and records `parentId`.
- `extractText` turns each visible piece of text into a `TextUnit`. It assigns a role (from the tag, ARIA attributes, or placement: a `<label>`, a `placeholder`, an `aria-live` error, `alt` text), plus the nearest heading and neighbouring text. For links and buttons it also records where they lead, by reading the `href` or by clicking in the flow runner.
- `captureStates` hovers over and focuses each interactive element and records the style changes.

**HTML artifact specifics**

- Serve local `.html` files from a small static server, not `file://`.
- Allow network access for CDN scripts.
- Wait for a root selector or network idle before capturing.
- Use `pages[].do` to reach the different views inside a single-file app.
- claude.ai artifact links need your login, so download the HTML and audit the file.

### 5.1 Logged-in pages (auth)

Most real products put their important pages behind a login, so uiaudit supports two ways to authenticate. One profile can use either or both.

| Method                   | How it works                                                                                                                     | Best for                                                                                      |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **Manual login, reused** | `uiaudit auth login <profile>` opens a visible browser. You log in yourself, and uiaudit saves the session. Later runs reuse it. | local use; any login, including SSO, two-factor and CAPTCHAs; uiaudit never sees the password |
| **Scripted login**       | a `setup` function in the config fills in the login form, using credentials from environment variables                           | CI and scheduled runs, where nobody is there to log in                                        |

Both produce the same thing: a saved Playwright session (cookies and local storage) at `.uiaudit/auth/<profile>.json`, loaded into the browser before any page is captured.

**Config**

```ts
// uiaudit.config.ts
auth: {
  default: 'member',
  profiles: {
    member: {
      loginUrl: '/login',
      loggedInCheck: { selector: '[data-testid=user-menu]' },
      maxAge: '12h',                                  // refresh a saved session older than this
      // Scripted login (method 2). Optional: without it, the profile is manual-only.
      setup: async (page, env) => {
        await page.goto('/login');
        await page.getByLabel('Email').fill(env.UIAUDIT_MEMBER_EMAIL!);
        await page.getByLabel('Password').fill(env.UIAUDIT_MEMBER_PASSWORD!);
        await page.getByRole('button', { name: 'Sign in' }).click();
      },
    },
    admin: {                                          // manual only (e.g. the admin login needs two-factor)
      loginUrl: '/login',
      loggedInCheck: { urlExcludes: '/login' },
      storageStateEnv: 'UIAUDIT_AUTH_ADMIN',          // CI: a session saved by hand, stored as a CI secret
    },
  },
},
```

Pages and flows choose a profile. Without one they use `default`, and `profile: null` lints a page logged out:

```yaml
# uiaudit.context.yaml
pages:
  - id: dashboard
    url: /dashboard
    profile: member
  - id: pricing
    url: /pricing
    profile: null
```

**Types**

```ts
// packages/core/src/auth.ts
export interface AuthProfile {
  loginUrl?: string; // where `auth login` starts; also used to detect being logged out
  loggedInCheck:
    | { selector: string } // an element only logged-in users see
    | { urlExcludes: string } // not redirected to e.g. '/login'
    | ((page: Page) => Promise<boolean>);
  setup?: (page: Page, env: NodeJS.ProcessEnv) => Promise<void>; // scripted login
  storageStateEnv?: string; // env var holding a base64 session file (for CI secrets)
  maxAge?: string; // e.g. '12h'
  persistSessionStorage?: boolean; // also save/restore sessionStorage (see note below)
}
```

**How a session is resolved, for each profile used in a run**

1. If `storageStateEnv` is set and that environment variable exists, decode the session from it.
2. Otherwise, if `.uiaudit/auth/<profile>.json` exists and is younger than `maxAge`, use it.
3. Otherwise, if the profile has `setup`, run it in a headless browser and save the result.
4. Otherwise, stop with: _"No session for 'admin'. Run `uiaudit auth login admin`."_

Then **verify** the session: open a page, run `loggedInCheck`, and also check that the page wasn't redirected to `loginUrl`.

- If the check fails and `setup` exists (and hasn't just run), run `setup` once and check again.
- If it still fails, stop with `core/auth-expired` (exit code 2) and the command to fix it.

The same check runs whenever a captured page lands on `loginUrl` mid-run. Without it, an expired session would produce a report full of issues about the login page.

**Combining the two methods in CI.** Some logins can't be scripted, for example because they need two-factor. For those:

1. Log in by hand locally with `uiaudit auth login admin`.
2. Run `uiaudit auth export admin`, which prints the session as base64.
3. Store that as a CI secret.
4. Point `storageStateEnv` at the secret.

Sessions expire, so repeat this when `core/auth-expired` appears. `maxAge` and `auth check` let you see that coming.

**Session storage.** Saved Playwright sessions include cookies and local storage but not session storage. A few apps keep their login there. For those, `persistSessionStorage: true` saves it after login and restores it before each page loads, using an init script.

**Secrets**

- Credentials are read only from environment variables. The config holds variable names, never values.
- `uiaudit init` adds `.uiaudit/auth/` to `.gitignore`. Session files are written so that only your user can read them (mode 600).
- Session data never appears in reports, caches, logs or MCP responses. Through the MCP server, an agent can only choose a profile by name.
- Snapshot caches are kept separately per profile, so logged-in and logged-out captures never mix.
- Use a dedicated test account, not a real person's.

**Later (not in v1)**

- a rule that compares the same page across roles (guest / member / admin)
- a read-only guard that blocks form submissions and destructive clicks during authenticated runs unless a flow step allows them
- redacting personal data in screenshots and text before anything goes to the AI plugin
- header and basic-auth profiles for protected preview and staging deploys
- a `defineAuthProvider` extension point for two-factor codes, magic links and SSO test tenants

claude.ai artifact links still need your Claude login, so for artifacts the advice is unchanged: download the HTML and lint the file.

---

## 6. Tokens

**Supplied:** read W3C design-token (DTCG) JSON, or pull the `--custom-properties` from `:root`.

**Inferred** across **all pages in the session**:

1. Count every colour, font size, spacing value and corner radius used.
2. Group colours within ΔE < 2.5 of each other.
3. Detect the spacing base (4 or 8px) by finding the largest unit most values are multiples of.
4. The common values become the "system". Rare values close to a system value become findings.

Inferring across the whole site matters. A value that looks normal on one page can be the odd one out when compared with the rest.

---

## 7. Built-in rules: visual, interaction and accessibility (v1)

These ship as `@uiaudit/plugin-visual`, `@uiaudit/plugin-interaction` and `@uiaudit/plugin-a11y`. They're built with the same public API as any third-party plugin (section 2).

| Rule                       | Category        | What it catches                                                                              |
| -------------------------- | --------------- | -------------------------------------------------------------------------------------------- |
| `color/near-duplicate`     | physical        | `#3B82F6` and `#3A80F4` both used: same intent, off by a little                              |
| `spacing/off-scale`        | physical        | 13px gap on an 8px grid                                                                      |
| `type/scale-sprawl`        | physical        | too many font sizes or families; sizes that are only 1px apart                               |
| `component/drift`          | physical        | same component type differs in height, radius, padding or weight, **within or across pages** |
| `layout/near-alignment`    | physical        | edges 1–3px apart: almost aligned, which looks like a mistake                                |
| `layout/sibling-spacing`   | physical        | sibling cards/items with uneven gaps (uses `parentId`)                                       |
| `state/missing-focus`      | communicational | interactive element with no visible focus change                                             |
| `state/inconsistent-hover` | communicational | same component type, different hover behaviour                                               |
| `affordance/cursor`        | communicational | clickable element without `cursor:pointer`, or the reverse                                   |
| `nav/position-shift`       | communicational | header or nav moves or changes between pages                                                 |
| `page/primary-action`      | communicational | no clear main action, or several competing ones; checks the label against the context        |
| `flow/broken-step`         | communicational | a flow action fails: element missing, nothing happens                                        |
| `a11y/*`                   | accessibility   | axe-core results: contrast, names, touch-target size                                         |

The most valuable visual rule is `component/drift`, written with the rule API:

```ts
// plugins/visual/src/rules/component-drift.ts
export default defineRule({
  meta: {
    id: 'component/drift',
    category: 'physical',
    description: 'Components of the same type should share one style.',
    defaultSeverity: 'warning',
    scope: 'site',
    options: z.object({ variantShare: z.number().default(0.3) }), // groups bigger than this are real variants
    uses: ['component-clusters'],
    fixable: 'suggestion',
    docs: {
      why: 'Similar-looking controls that differ slightly make the interface feel unpolished and less predictable.',
    },
  },
  create(ctx) {
    return {
      siteEnd() {
        for (const cluster of ctx
          .analysis<ComponentClusters>('component-clusters')
          .all()) {
          for (const group of cluster.outliers(ctx.options.variantShare)) {
            ctx.report({
              message: `${group.nodes.length} ${cluster.role}(s) differ from the dominant ${cluster.role} style`,
              nodeIds: group.nodes.map((n) => n.id),
              fix: { kind: 'suggestion', text: group.diffFromCanonical() }, // "radius 6px → 8px, height 38px → 40px"
            });
          }
        }
      },
    };
  },
});
```

---

## 8. Content (verbiage) checks

These ship as `@uiaudit/plugin-content`. The deterministic rules work without AI. The LLM parts (8.4 and the confirmation step in 8.3) come from `@uiaudit/plugin-ai` when it's enabled.

This checks what the text actually says. Every `TextUnit` is assessed against five questions, using the context: audience, reading level, voice, glossary and page purpose.

### 8.1 The five questions

| Question                          | Deterministic checks                                                                                                                                                                                                                                                                                     | LLM checks                                                                                                                                     |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Is it useful?**                 | duplicate or repeated text; empty or generic headings; filler phrases ("Welcome to our website"); `mustShow` info missing                                                                                                                                                                                | Does this text help the user do this page's purpose? Is key information missing (price, duration, what happens next)? Is anything said twice?  |
| **Is it easy to understand?**     | grade level vs `audience.readingLevel`; long sentences; passive voice; complex words and jargon (`retext-simplify`); acronyms used before they're defined                                                                                                                                                | Would _this_ audience understand it? Are terms explained where needed?                                                                         |
| **Is it labelled properly?**      | missing form labels (axe); placeholder used as the only label; vague links ("click here", "read more"); identical link text going to different places; link or button text that doesn't match the destination's title                                                                                    | Does the label say what actually happens? Does the error message say how to fix the problem?                                                   |
| **Can it be simpler or shorter?** | word limits per role (e.g. button ≤ 4 words, heading ≤ 8, error ≤ 2 sentences); redundant phrases ("in order to", "please note that")                                                                                                                                                                    | A shorter rewrite with the same meaning, with word counts before and after                                                                     |
| **Is it consistent?**             | **one thing, one name:** the same concept called different things across the site, e.g. "Operation bulletin" / "Bulletin" / "OB" (see 8.3); glossary violations; casing per role (from `voice.rules`); one action labelled differently across pages (`SiteIndex.actions`); date, time and number formats | Confirms whether name variants really mean the same thing; finds synonyms that don't share words ("Bulletin" vs "Notice"); tone vs voice guide |

### 8.2 Deterministic content rules

| Rule                             | What it catches                                                                                                  |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `content/term-variants`          | one concept named several ways across the site ("Operation bulletin", "Bulletin", "OB"), even without a glossary |
| `content/glossary`               | an avoided term used ("Reserve" instead of "Book")                                                               |
| `content/undefined-abbreviation` | an abbreviation ("OB") used on a page before, or without, its full form                                          |
| `content/action-label-drift`     | the same action labelled differently across pages                                                                |
| `content/readability`            | text above the audience's target reading level (per unit and per page)                                           |
| `content/length`                 | text over the word limit for its role                                                                            |
| `content/vague-link`             | "click here", "learn more", or the same text going to different destinations                                     |
| `content/label-destination`      | link or button text that doesn't match the destination's title or heading                                        |
| `content/placeholder-label`      | a placeholder used instead of a real label                                                                       |
| `content/casing`                 | casing that breaks the voice rules for its role                                                                  |
| `content/format`                 | inconsistent date, time, price or number formats                                                                 |
| `content/missing-info`           | a `mustShow` item not found on the page                                                                          |
| `content/inclusive`              | non-inclusive language (`retext-equality`)                                                                       |

Readability formulas are tuned for English. For other locales, use the LLM checks only, or plug in a formula built for that language.

### 8.3 Naming consistency: one thing, one name

**The problem:** the same thing gets called different names in different places. The nav says "Bulletins", the page title says "Operation Bulletins", a button says "View OB", and a help paragraph says "ops notice". Each label reads fine on its own, but together they make users wonder whether these are four different things. The glossary only catches names you listed in advance. This check finds the variants by itself, across every page in the session.

**Step 1: collect terms.** Pull noun phrases out of every `TextUnit` using `compromise` for part-of-speech tagging. Also collect abbreviations (2–6 capital letters, like "OB"). Normalise each one: lower-case, singular, consistent hyphens. Record where every occurrence appears: page, role and node.

**Step 2: find candidate variants with exact signals.** No LLM is needed for this step.

| Signal              | Example                                                                                          | Strength                                         |
| ------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| Defined in the text | "Operation Bulletin (OB)"                                                                        | very strong: the page says they're the same      |
| Abbreviation of     | "OB" = initials of "Operation Bulletin"                                                          | strong                                           |
| Same destination    | nav "Bulletins" and button "View OB" both link to `/bulletins`                                   | strong                                           |
| Title vs label      | the page at `/bulletins` has the heading "Operation Bulletins", but the nav calls it "Bulletins" | strong                                           |
| Shortened form      | "Bulletin" is the last word (head noun) of "Operation bulletin"                                  | medium: could be a different, more general thing |
| Spelling/format     | "e-mail" vs "email", "Sign-in" vs "Login"                                                        | medium                                           |
| Similar meaning     | "bulletin" vs "notice" (term embeddings close together, in similar surrounding text)             | weak: always needs LLM confirmation              |

```ts
// packages/content/src/terms.ts
type Evidence =
  | 'defined-inline'
  | 'abbreviation'
  | 'same-destination'
  | 'title-vs-label'
  | 'shortened'
  | 'spelling'
  | 'semantic';

interface TermOccurrence {
  text: string;
  norm: string;
  unitId: string;
  pageId: string;
  role: TextRole;
}

interface ConceptCluster {
  id: string;
  variants: Map<string, TermOccurrence[]>; // "operation bulletin" → 12 occurrences, "ob" → 2 …
  evidence: { a: string; b: string; kind: Evidence }[];
  status: 'candidate' | 'confirmed' | 'distinct';
  canonical?: string; // suggested single name
}

const STOP = new Set(['of', 'the', 'and', 'for', 'to', 'a', 'an']);

export function isAbbreviationOf(abbr: string, phrase: string): boolean {
  const initials = phrase
    .split(/[\s-]+/)
    .filter((w) => w && !STOP.has(w.toLowerCase()))
    .map((w) => w[0])
    .join('');
  return abbr.replace(/s$/, '').toUpperCase() === initials.toUpperCase(); // "OBs" → "OB"
}

export function isShortenedForm(short: string, full: string): boolean {
  const s = short.split(' '),
    f = full.split(' ');
  return s.length < f.length && f.slice(-s.length).join(' ') === s.join(' '); // head noun match
}
```

Candidates that share evidence are merged into one `ConceptCluster`. Example: "Operation bulletin" ↔ "OB" (abbreviation) and "Operation bulletin" ↔ "Bulletin" (shortened form + same destination) become one cluster with three variants.

**Step 3: confirm with the LLM.** Weak signals like "shortened" and "semantic" can be wrong. On a site with a separate "Safety bulletin", the word "Bulletin" alone might mean either one. So each candidate cluster goes to the LLM with every occurrence and its surrounding text (nearest heading, neighbouring text, destination). The model answers: same concept or not? If not, which variants belong together? It suggests a canonical name and gives a reason. The usual 2-of-3 agreement applies. Clusters backed only by strong evidence skip this step.

**Step 4: decide what counts as a problem.** The glossary entry, or a confirmed cluster, sets the policy:

- **Full term:** always allowed.
- **Short form** (`short: Bulletin`): allowed only after the full term has appeared on the same page, and never in navigation or page titles, where users haven't seen the full term yet.
- **Abbreviation** (`abbreviationPolicy`):
  - `never`: always flagged.
  - `define-first`: allowed only after "Operation bulletin (OB)" appears on that page.
  - `allowed`: for abbreviations the audience already knows.
- **Anything else in the cluster:** flagged as a variant.
- **Pairs listed in `distinct`:** never flagged.

Severity goes up when the variants appear in navigation, page titles, or within a single flow, because those are the places users rely on names to find their way.

**Step 5: report one finding per concept,** not one per occurrence:

> **"Operation bulletin" is called 3 different things across 5 pages**
>
> - "Operation bulletin": 12 times, on 4 pages _(suggested name)_
> - "Bulletin": 5 times, on 3 pages: 2 uses are fine (after the full term); **3 are in the nav and a page title**
> - "OB": 2 times, on the Dashboard page: **never defined on that page**
>
> _Why:_ the audience is new staff (from context), who won't know "OB" means the same as "Operation bulletin".
> _Fix:_ use "Operation bulletin" in the nav and titles; write "Operation bulletin (OB)" the first time on Dashboard.

**Step 6: feed it back into the context.** Each confirmed cluster can be saved to the glossary with one command (`uiaudit glossary accept <cluster>`), and "not the same" answers are saved to `distinct`. After that, the check is fully deterministic for those terms and no longer needs the LLM. `uiaudit init` runs this detection on the first crawl, so the draft glossary already lists the variants found.

**How this maps onto the plugin API:** steps 1–3 are the `concepts` analyzer, and steps 4–5 are the `content/term-variants` rule. Because the clusters come from an analyzer, other rules can reuse them. For example, a custom rule could check that each concept uses the same icon everywhere.

### 8.4 LLM content review

Text units are reviewed **page by page**, not one by one, so the model sees each unit in context. Output schema:

```ts
const Criterion = z.enum([
  'useful',
  'clear',
  'labeled',
  'concise',
  'consistent',
]);

const ContentReview = z.object({
  pageId: z.string(),
  units: z.array(
    z.object({
      unitId: z.string(), // must exist in the session
      scores: z.record(Criterion, z.number().int().min(1).max(5)),
      issues: z.array(
        z.object({
          criterion: Criterion,
          problem: z.string(),
          why: z.string(), // tied to the audience/purpose
        }),
      ),
      rewrite: z.string().optional(),
    }),
  ),
  pageIssues: z.array(
    z.object({
      // missing info, duplication, ordering
      problem: z.string(),
      why: z.string(),
      relatedUnitIds: z.array(z.string()),
    }),
  ),
});
```

Flows get a separate walkthrough review (see 3.4). It checks whether the wording carries over from step to step, and whether each step tells the user what they need to know at that point.

### 8.5 Rewrite guardrails

- **Locked text is never rewritten.** Legal, safety, consent and pricing text (from `locked` in the context) can be flagged, but no rewrite is offered.
- **Facts must survive.** Every number, date, price, name and glossary term in the original must appear in the rewrite. They're extracted automatically before and after. A rewrite that drops one is discarded.
- **Rewrites must follow the rules:** use glossary terms, fit the role's word limit, and score at or below the target reading level when re-measured.
- **Rewrites must agree with themselves:** the same 2-of-3 agreement used for other LLM checks applies to the _issue_. The rewrite comes from the highest-scoring run.
- **Suggestions only.** Nothing is applied automatically.

### 8.6 Content output

- Content findings appear in the main report as before → after pairs, with the reason for each.
- `content-review.csv` (page, role, original text, suggested text, criterion, reason) can go straight to writers or translators.
- A per-page summary scores each page on the five questions and shows the reading level against the target.

---

## 9. The AI plugin (`@uiaudit/plugin-ai`, opt-in)

The core and the default presets contain no AI, following fallow's "no AI inside the analyzer" principle.

- **When the AI plugin isn't enabled:** no AI rule runs, and nothing leaves your machine.
- **When it is enabled:**
  - AI issues are marked `source: "ai"`, with a confidence score.
  - They have a severity ceiling (default `warn`), so they don't fail CI unless you choose that.
  - Any rule can use AI. Rules with `ai: true`, including third-party ones, get `ctx.llm`:

```ts
const review = await ctx.llm.structured(ContentReview, {
  prompt: 'Review the text on this page against the audience and voice.',
  pages: [p.pageId], // screenshots + compact nodes/text are attached automatically
});
```

`ctx.llm.structured` applies all the guardrails automatically, so plugin authors can't skip them:

- the layered context prompt (3.4)
- schema validation
- grounding: issues citing a node or text ID that doesn't exist are dropped
- 2-of-3 agreement
- caching

**Built-in AI rules**

| Rule                  | What it does                                                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `ai/concept-review`   | icon meaning and terminology against domain conventions; user stories with acceptance criteria from screenshots (the paper's ChatGPT step) |
| `ai/content-review`   | the LLM content review (8.4)                                                                                                               |
| `ai/flow-walkthrough` | step-by-step cognitive walkthrough of each flow (3.4)                                                                                      |
| `ai/heuristics`       | critique against chosen guidelines, such as Nielsen's or your own (Duan et al., CHI 2024), with UICrit examples in the prompt              |

**AI also strengthens deterministic rules.**

- When the AI plugin is enabled, the `concepts` analyzer confirms weak naming-variant matches with the LLM (8.3, step 3).
- Without the AI plugin, `content/term-variants` reports only clusters backed by strong evidence: defined inline, abbreviation, same destination, or title vs label.
- `--ai-explain` adds a plain-language explanation and an impact ranking to every issue, without adding new issues.

**Guardrails**

- Any finding that cites a node or text ID that doesn't exist is dropped.
- Each job runs 3 times at temperature 0. A finding is kept only if it appears in at least 2 runs, and its `confidence` is set from that. (This is the paper's 2-of-3 rule, but automated.)
- Results are cached by a hash of context + screenshot + prompt + model, so repeat runs are free and identical. Changing the context file reruns only what it affects.
- An Ollama adapter means it can run fully offline for private work.

---

## 10. Commands and integrations

**CLI**

```bash
uiaudit [targets…]                    # lint everything configured, or the given files/URLs
uiaudit visual | interaction | a11y | content | flows   # one analysis at a time
uiaudit --rule content/term-variants ./site.html        # a single rule
uiaudit audit --changed               # only pages whose content changed since the baseline → pass / warn / fail
uiaudit explain <rule>                # what a rule checks, why, examples, options
uiaudit rules                         # every rule from installed plugins, with its status
uiaudit fix --dry-run                 # show fixes; `uiaudit fix` applies html-fixable ones to local .html files
uiaudit watch ./artifact.html         # re-lint on every save
uiaudit init <url|file>               # draft uiaudit.config.ts + uiaudit.context.yaml
uiaudit auth login <profile>          # log in by hand in a visible browser; saves the session
uiaudit auth check [profile]          # verify saved sessions still work (runs setup if needed)
uiaudit auth export <profile>         # print the session as base64, to store as a CI secret
uiaudit auth logout <profile>         # delete the saved session
uiaudit glossary review | accept <cluster>   # naming variants (8.3)
uiaudit baseline save                 # later runs report only NEW issues
uiaudit new plugin <name> | new rule <id>
uiaudit mcp                           # start the MCP server
```

**Common flags**

- `--format stylish|json|sarif|markdown|html|csv|github|junit`
- `--max-warnings 0` and `--quiet` (show errors only)
- `--ai` / `--no-ai` and `--ai-explain`
- `--viewports mobile,desktop`
- `--baseline <file>`
- `--context <file>`

**Terminal output (`stylish`)**

```
artifacts/booking.html (desktop)
  error    3 buttons differ from the dominant button style                component/drift
           radius 6px → 8px, height 38px → 40px · .confirm-btn, .back-btn, #retry
  warning  13px gap is off the 8px spacing scale                          spacing/off-scale
           .card-list > .card:nth-child(2)
  warning  Button text is 6 words (max 3): "Click here to confirm your booking"   content/length
           suggestion: "Confirm booking"

site (5 pages)
  error    "Operation bulletin" is called 3 different things              content/term-variants
           "Bulletin" in nav + 1 title · "OB" on dashboard (never defined)

✖ 4 issues (2 errors, 2 warnings) · 1 suppressed · 0 stale suppressions · 5 pages · 2.4s
```

**Exit codes**

| Code | Meaning                                         |
| ---- | ----------------------------------------------- |
| 0    | no errors, and warnings within `--max-warnings` |
| 1    | errors found, or too many warnings              |
| 2    | config error or run failure                     |

**Integrations**

- **Playwright matcher:**
  ```ts
  await expect(page).toBeConsistent({ rules: { 'component/drift': 'off' } });
  ```
- **GitHub Action:** lints preview deploys, posts a Markdown summary on the PR (including content rewrites), and uploads SARIF so issues appear in code scanning.
- **MCP server:** an AI agent that has just generated an HTML artifact can call `lint` and get the JSON issues back to fix its own output, before a person ever sees it. Tools: `lint`, `explain_rule`, `list_rules`.
- **Editor (later):** a VS Code extension that shows issues on open `.html` files, using watch mode under the hood.

---

## 11. Build phases

| Phase                     | Scope                                                                                                                                                                                                          | "Done" when                                                                                          |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **0. Engine + API**       | `define*` APIs, config loader, plugin resolution, visitor traversal, suppressions, `stylish` + `json` formatters, `RuleTester`, CLI skeleton (`uiaudit`, `rules`, `explain`, `new`)                            | a sample rule in a separate package is enabled via config, runs, and passes `RuleTester`             |
| **1. MVP**                | single-page/file capture, `plugin-visual` (tokens analyzer + first 5 rules), `html` overlay formatter, exit codes                                                                                              | linting an artifact shows boxed issues and fails CI on errors                                        |
| **2. Real pages**         | viewports, hover/focus capture, `plugin-interaction`, `plugin-a11y`, baselines, stale-suppression check, snapshot cache, `watch`, **auth profiles (manual + scripted login, session checks, `auth` commands)** | runs cleanly on 5 real sites with few false alarms, including logged-in pages via both login methods |
| **3. Context + sessions** | context schema, multi-page sessions, `site-index`, flow runner, cross-page rules, `TextUnit` extraction, `plugin-content` deterministic rules, `concepts` analyzer (8.3 steps 1–2, 4–5)                        | one run lints a 3-page flow and reports "Operation bulletin / Bulletin / OB" as one issue            |
| **4. AI plugin**          | `LlmService` + guardrails, AI rules, variant confirmation, `--ai-explain`, recorded-response testing, Ollama, `init`, `glossary`                                                                               | identical output on repeat runs; no made-up IDs; no rewrite drops a fact                             |
| **5. CI + agents**        | more sources (crawl, sitemap), `audit --changed`, `sarif`/`github`/`markdown`/`csv` formatters, GitHub Action, Playwright matcher, MCP server                                                                  | PR comments on a preview deploy; an agent fixes its own artifact via MCP                             |
| **6. Benchmark**          | seeded-defect pages (visual _and_ content faults) + precision/recall scorer, published results                                                                                                                 | numbers in the README                                                                                |

---

## 12. How it improves on Helper and on the paper

1. **It's a linter, built to grow.** It returns a list of issues with rule IDs, severities, locations and fixes, and works in CI, editors and AI agents. Every check, built-in or yours, is a plugin rule written against one documented, tested and versioned API.
2. **It audits what users actually see.** It works on rendered pages, so it catches problems introduced in code, not only in the mockup.
3. **It understands context.** A reviewed context file means every check knows the product, the audience, each page's job and how pages connect. Helper and the paper review screens in isolation.
4. **It works across the whole site and along flows.** It runs real user flows step by step and compares every page with every other. The paper says no tool compares across a whole design file. This does, and it also covers the journey between pages.
5. **It reviews content, not just looks.** Usefulness, clarity, labelling, length and consistency, measured against the actual audience. Rewrites keep the facts and never touch locked text.
6. **One thing, one name.** It finds every name a concept goes by across the site (full name, short form, abbreviation, synonyms) without needing a glossary first. It reports each concept once, with a suggested name, and turns confirmed answers into glossary rules.
7. **It checks interaction states.** Hover, focus and disabled styles are captured, so communicational consistency becomes something you can measure.
8. **Rules come first, so results are repeatable.** Context turns many fuzzy judgements into exact rules (glossary, primary action, required information). The LLM handles what only it can: meaning, tone and explanation.
9. **The LLM is grounded and has to agree with itself.** No invented issues, and a confidence score on every finding.
10. **Fixes are concrete.** Visual fixes point to tokens ("use `--space-4`"). Content fixes are ready-to-paste rewrites, exportable for writers.
11. **It's private and open.** Self-hosted, works with local models, and has no data leaving your machine unless you choose a cloud LLM.
12. **It's actually tested.** The `tools/bench/` folder recreates the paper's experiment the right way: take clean pages, inject known physical, communicational, conceptual and content faults, and measure how many the tool finds (recall) and how many of its reports are real (precision).
13. **Later:** an attention-heatmap model from the open UEyes dataset, a browser extension for one-click audits, and a Penpot plugin that reuses the same rules on design files.

---

## References

- Huynh, C.N. & Pan, Y. (2025). A Framework for Enhancing UI Consistency Through Artificial Intelligence. _Journal of the Ergonomics Society of Korea_, 44(6), 747–759. https://doi.org/10.5143/JESK.2025.44.6.747
- Ozok, A.A. & Salvendy, G. (2000). Measuring consistency of web page design and its effects on performance and satisfaction. _Ergonomics_, 43(4), 443–460.
- Duan, P., Warner, J., Li, Y. & Hartmann, B. (2024). Generating Automatic Feedback on UI Mockups with Large Language Models. _CHI 2024_. https://arxiv.org/abs/2403.13139
- Duan, P. et al. (2024). UICrit: Enhancing Automated Design Evaluation with a UI Critique Dataset. _UIST 2024_. https://arxiv.org/abs/2407.08850
- Yang, B. et al. (2021). Don't Do That! Hunting Down Visual Design Smells in Complex UIs against Design Guidelines. _ICSE 2021_.
- Moran, K. et al. (2018). Automated Reporting of GUI Design Violations for Mobile Apps. _ICSE 2018_. https://arxiv.org/abs/1802.04732
- Jiang, Y. et al. (2023). UEyes: Understanding Visual Saliency across User Interface Types. _CHI 2023_. https://userinterfaces.aalto.fi/ueyeschi23
- Design Lint (MIT-licensed Figma linting plugin): https://github.com/destefanis/design-lint
- retext (natural-language processing plugins for unified): https://github.com/retextjs/retext
- fallow (deterministic codebase analyzer for TypeScript/JavaScript; model for the CLI, explain, baselines and stale-suppression design): https://docs.fallow.tools
- ESLint custom rules (model for the rule/visitor API and RuleTester): https://eslint.org/docs/latest/extend/custom-rules
