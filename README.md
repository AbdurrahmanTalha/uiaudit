# uiaudit

A linter for rendered web pages. It opens your pages in Chromium, compares them as one site, and reports inconsistencies that code linters can't see.

[![npm](https://img.shields.io/npm/v/@uiaudit/cli.svg)](https://www.npmjs.com/package/@uiaudit/cli)
[![node](https://img.shields.io/node/v/@uiaudit/cli.svg)](https://nodejs.org)
[![license](https://img.shields.io/npm/l/@uiaudit/cli.svg)](./LICENSE)

It finds problems like these:

- The nav shifts position between pages.
- A button is 44px tall everywhere except checkout.
- One feature is "Bulletins" in the menu, "Operation bulletin" in a heading and "OB" on the dashboard.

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
```

## Quick start

You need Node 20 or later.

```bash
npm install --save-dev @uiaudit/cli
npx uiaudit https://example.com
```

It also takes files, folders and globs. You don't need a config file: uiaudit works out your colours, spacing scale and type sizes from the pages themselves.

If the install didn't download Chromium, run `npx playwright install chromium`.

## What it checks

| Area          | Examples                                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------- |
| Visual        | Near-duplicate colours, spacing off the scale, components that drift from their usual style          |
| Interaction   | Missing focus styles, inconsistent hover states, navigation that shifts, broken steps in a user flow |
| Accessibility | The axe-core checks (contrast, accessible names, alt text, labels), plus a 24px minimum target size  |
| Content       | One concept with several names, undefined abbreviations, vague link text, mixed date formats         |

See [all 36 rules](apps/docs/content/docs/rules/index.md).

## Limitations

- **Automatic fixes only apply to local `.html` files.** If a framework or build step generates your HTML, make the change in your source instead.
- **Passing the accessibility rules doesn't prove your site is accessible.** Test with a keyboard and a screen reader too.
- **Five rules need a context file.** They check against things uiaudit can't guess, such as your glossary, casing rules and user flows. Without the file, uiaudit skips them and tells you so.

## Configuration

When you want more control, add a config file. Install the plugins it imports, then generate one from your site:

```bash
npm install --save-dev @uiaudit/core @uiaudit/plugin-visual @uiaudit/plugin-interaction @uiaudit/plugin-a11y @uiaudit/plugin-content
npx uiaudit init https://example.com
```

Then edit `uiaudit.config.ts` to choose your pages, viewports and rules:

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
  extends: [
    'visual/recommended',
    'interaction/recommended',
    'a11y/recommended',
    'content/recommended',
  ],
  rules: {
    'spacing/off-scale': ['warn', { base: 8 }],
    'content/length': ['warn', { button: 3, heading: 8 }],
  },
});
```

`init` also writes `uiaudit.context.yaml`, which holds your glossary, voice and tone rules, and user flows. See the [configuration guide](apps/docs/content/docs/configuration.mdx).

## Documentation

- [Getting started](apps/docs/content/docs/index.mdx)
- [All commands](apps/docs/content/docs/commands.mdx)
- [Adding it to an existing site](apps/docs/content/docs/existing-sites.mdx)
- [Running in CI](apps/docs/content/docs/ci.mdx)
- [Writing your own rules](apps/docs/content/docs/writing-rules.mdx)
- [Contributing](apps/docs/content/docs/contributing.mdx)

## License

[MIT](./LICENSE)
