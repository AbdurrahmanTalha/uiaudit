# ClinicBook booking example

Three static pages (`home.html`, `pick-time.html`, `confirm.html`) with one booking flow, a config and a context file. The pages have these defects on purpose:

| Defect | Where | Rule |
|---|---|---|
| Continue button is 44px tall with a 4px radius; the others are 40px with 8px | pick-time | `component/drift` |
| 13px gap between cards on an 8px grid | home | `spacing/off-scale` |
| `#2463ea` next to the brand blue `#2563eb` | home | `color/near-duplicate` |
| Confirm button removes its focus outline | confirm | `state/missing-focus` |
| "Operation bulletin", "Bulletins" and "OB" for one thing | all | `content/term-variants` |
| "OB" never defined on its page | confirm | `content/undefined-abbreviation` |
| "click here" link | home | `content/vague-link` |
| 7-word button "Click here to confirm your booking now" | confirm | `content/length` |
| Name field labelled only by its placeholder | pick-time | `content/placeholder-label` |

Run it after `pnpm install && pnpm build` from the repo root:

```bash
pnpm --filter @uiaudit/example-booking lint:ui
```

Or with no config at all, from the repo root:

```bash
pnpm uiaudit examples/booking/*.html
```

`test/booking.test.ts` checks that every seeded defect is found and that the known false alarms stay away.
