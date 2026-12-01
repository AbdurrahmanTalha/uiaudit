# uiaudit seeded-defect bench

Generated 2026-12-01T16:41:07.586Z with seed 20261201: 60 sites (12 clean), 3 pages each, 140s.

| metric | value |
| --- | --- |
| precision | 100.0% (198/198 issues) |
| recall | 98.6% (142/144 faults) |
| F1 | 99.3% |
| false positives on clean sites | 0 |

## Recall by category

| category | detected | recall |
| --- | --- | --- |
| accessibility | 23/23 | 100.0% |
| communicational | 35/37 | 94.6% |
| content | 38/38 | 100.0% |
| physical | 46/46 | 100.0% |

## Recall by fault

| fault | detected | recall |
| --- | --- | --- |
| button-drift | 14/14 | 100.0% |
| competing-actions | 5/5 | 100.0% |
| dead-hover | 7/9 | 77.8% |
| empty-button | 4/4 | 100.0% |
| long-button | 2/2 | 100.0% |
| low-contrast | 9/9 | 100.0% |
| missing-alt | 10/10 | 100.0% |
| missing-focus | 5/5 | 100.0% |
| missing-pointer | 6/6 | 100.0% |
| nav-reordered | 12/12 | 100.0% |
| near-alignment | 4/4 | 100.0% |
| near-duplicate-colour | 9/9 | 100.0% |
| non-inclusive | 5/5 | 100.0% |
| off-scale-gap | 8/8 | 100.0% |
| placeholder-label | 5/5 | 100.0% |
| term-variants | 8/8 | 100.0% |
| undefined-abbreviation | 9/9 | 100.0% |
| uneven-sibling-gap | 11/11 | 100.0% |
| vague-link | 9/9 | 100.0% |

## Precision by rule

| rule | matched | false positives | precision |
| --- | --- | --- | --- |
| a11y/button-name | 4 | 0 | 100.0% |
| a11y/color-contrast | 9 | 0 | 100.0% |
| a11y/image-alt | 10 | 0 | 100.0% |
| affordance/cursor | 13 | 0 | 100.0% |
| color/near-duplicate | 9 | 0 | 100.0% |
| component/drift | 14 | 0 | 100.0% |
| content/action-label-drift | 8 | 0 | 100.0% |
| content/inclusive | 5 | 0 | 100.0% |
| content/length | 2 | 0 | 100.0% |
| content/placeholder-label | 5 | 0 | 100.0% |
| content/term-variants | 8 | 0 | 100.0% |
| content/undefined-abbreviation | 17 | 0 | 100.0% |
| content/vague-link | 9 | 0 | 100.0% |
| layout/near-alignment | 4 | 0 | 100.0% |
| layout/sibling-spacing | 11 | 0 | 100.0% |
| nav/position-shift | 24 | 0 | 100.0% |
| page/primary-action | 5 | 0 | 100.0% |
| spacing/off-scale | 20 | 0 | 100.0% |
| state/inconsistent-hover | 7 | 0 | 100.0% |
| state/missing-focus | 14 | 0 | 100.0% |

## Missed fault samples

- `dead-hover` on contact (expected state/inconsistent-hover)
- `dead-hover` on contact (expected state/inconsistent-hover)
