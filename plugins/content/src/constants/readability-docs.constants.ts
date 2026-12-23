export const READABILITY_DOCS_URL =
  'https://github.com/AbdurrahmanTalha/uiaudit/blob/development/apps/docs/content/docs/rules/content/readability.md';

export const READABILITY_DETAILS = `The reading grade is the Flesch-Kincaid grade level. It estimates the US school grade needed to read a text, so grade 8 suits readers aged about 13 to 14.

It is worked out from sentence length and word length:

    grade = 0.39 x (words / sentences) + 11.8 x (syllables / words) - 15.59

For example, 20 words per sentence and 1.6 syllables per word gives 7.8 + 18.9 - 15.6, or about grade 11. At 12 words per sentence, the same words score about grade 8.

The target is the first of these that is set:

1. The rule's \`target\` option
2. \`audience.readingLevel\` in uiaudit.context.yaml
3. The default, 8

An issue is reported when the grade is above the target plus \`tolerance\`. Body text, helper text, error messages, empty states and tooltips are scored. Headings, buttons and links are not. Text shorter than \`minWords\` is skipped. The whole page is also scored when it has at least 30 words, unless \`page\` is false.

The formula does not measure meaning. Long but familiar words raise the grade, and short jargon does not. Short texts can swing a lot on a single long word. It is designed for English, so the rule is skipped when \`audience.locale\` is set to another language.

Background: https://en.wikipedia.org/wiki/Flesch%E2%80%93Kincaid_readability_tests`;
