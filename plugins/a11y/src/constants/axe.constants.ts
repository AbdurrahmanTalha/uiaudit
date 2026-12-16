import type { TAxeImpact, TSeverity } from '@uiaudit/core';
import type { IAxeRuleSpec } from '../types/index';
import {
  BUTTON_NAME_RULE_ID,
  COLOR_CONTRAST_RULE_ID,
  IMAGE_ALT_RULE_ID,
  LABEL_RULE_ID,
  LINK_NAME_RULE_ID,
} from './rule-id.constants';

export const TARGET_SIZE_AXE_IDS = ['target-size'];

export const COLOR_CONTRAST_SPEC: IAxeRuleSpec = {
  id: COLOR_CONTRAST_RULE_ID,
  axeIds: ['color-contrast'],
  description: 'Text should have enough contrast against its background.',
  why: 'Low-contrast text is hard or impossible to read for people with low vision and for everyone in bright light.',
  bad: '<p style="color:#aaa;background:#fff">Light grey text</p>',
  good: '<p style="color:#444;background:#fff">Readable text</p>',
};

export const BUTTON_NAME_SPEC: IAxeRuleSpec = {
  id: BUTTON_NAME_RULE_ID,
  axeIds: ['button-name', 'input-button-name'],
  description: 'Buttons should have an accessible name.',
  why: 'Screen reader users hear only "button" when a button has no text or label, so they cannot tell what it does.',
  bad: '<button><svg aria-hidden="true"></svg></button>',
  good: '<button aria-label="Close dialog"><svg aria-hidden="true"></svg></button>',
};

export const LINK_NAME_SPEC: IAxeRuleSpec = {
  id: LINK_NAME_RULE_ID,
  axeIds: ['link-name'],
  description: 'Links should have discernible text.',
  why: 'A link without text is announced only as "link", leaving screen reader users guessing where it goes.',
  bad: '<a href="/cart"><img src="cart.svg"></a>',
  good: '<a href="/cart"><img src="cart.svg" alt="Cart"></a>',
};

export const IMAGE_ALT_SPEC: IAxeRuleSpec = {
  id: IMAGE_ALT_RULE_ID,
  axeIds: ['image-alt', 'input-image-alt', 'role-img-alt', 'svg-img-alt', 'area-alt', 'object-alt'],
  description: 'Images should have alternative text.',
  why: 'Without alt text, people who cannot see the image miss the information it carries.',
  bad: '<img src="chart.png">',
  good: '<img src="chart.png" alt="Revenue grew 20% in Q3">',
};

export const LABEL_SPEC: IAxeRuleSpec = {
  id: LABEL_RULE_ID,
  axeIds: ['label', 'select-name', 'aria-input-field-name', 'aria-toggle-field-name'],
  description: 'Form fields should have labels.',
  why: 'Unlabelled fields are announced without a purpose, and placeholder text disappears as soon as people type.',
  bad: '<input placeholder="Email">',
  good: '<label for="email">Email</label><input id="email">',
};

export const AXE_RULE_SPECS: IAxeRuleSpec[] = [
  COLOR_CONTRAST_SPEC,
  BUTTON_NAME_SPEC,
  LINK_NAME_SPEC,
  IMAGE_ALT_SPEC,
  LABEL_SPEC,
];

export const IMPACT_SEVERITY: Record<Exclude<TAxeImpact, null>, TSeverity> = {
  critical: 'error',
  serious: 'error',
  moderate: 'warning',
  minor: 'info',
};

export const UNKNOWN_IMPACT_SEVERITY: TSeverity = 'warning';

export const ID_SELECTOR_PATTERN = /^#([A-Za-z][\w-]*)$/;

export const FAILURE_SUMMARY_HEADER_PATTERN = /^fix (any|all) of the following:?$/i;
