import type { TLabelContinuityOptions } from '@uiaudit/plugin-interaction';
import { brokenStep, labelContinuity } from '@uiaudit/plugin-interaction';
import { RuleTester } from '@uiaudit/testing';
import {
  CART_PAGE,
  CHECKOUT_PAGE,
  DEAD_BUTTON_CART_PAGE,
  GENERIC_CART_PAGE,
  PAYMENT_LINK_CART_PAGE,
  PAYMENT_PAGE,
} from './fixtures/index';

const CHECKOUT_FLOW = [
  { name: 'checkout', steps: [{ page: 'cart', do: ['click text=Continue to payment'] }, { page: 'checkout' }] },
];
const PAYMENT_FLOW = [
  { name: 'checkout', steps: [{ page: 'cart', do: ['click text=Continue to payment'] }, { page: 'payment' }] },
];
const GENERIC_FLOW = [
  { name: 'checkout', steps: [{ page: 'cart', do: ['click text=Continue'] }, { page: 'checkout' }] },
];

new RuleTester().run(brokenStep, {
  valid: [
    {
      name: 'every step reaches the next page',
      pages: { cart: CART_PAGE, checkout: CHECKOUT_PAGE },
      flows: CHECKOUT_FLOW,
    },
  ],
  invalid: [
    {
      name: 'missing control breaks the flow',
      pages: { cart: '<h1>Cart</h1>', checkout: CHECKOUT_PAGE },
      flows: CHECKOUT_FLOW,
      issues: [
        {
          flow: 'checkout',
          pageId: 'cart',
          messageIncludes: "Flow 'checkout' broke at step 1 on 'cart'",
          severity: 'error',
        },
      ],
    },
    {
      name: 'control that does nothing',
      pages: { cart: DEAD_BUTTON_CART_PAGE, checkout: CHECKOUT_PAGE },
      flows: CHECKOUT_FLOW,
      issues: [{ flow: 'checkout', messageIncludes: "did nothing, so 'checkout' was never reached" }],
    },
  ],
});

new RuleTester().run(labelContinuity, {
  valid: [
    {
      name: 'label names the destination',
      pages: { cart: PAYMENT_LINK_CART_PAGE, payment: PAYMENT_PAGE },
      flows: PAYMENT_FLOW,
    },
    {
      name: 'generic labels are not judged',
      pages: { cart: GENERIC_CART_PAGE, checkout: CHECKOUT_PAGE },
      flows: GENERIC_FLOW,
    },
    {
      name: 'synonyms from options',
      pages: { cart: CART_PAGE, checkout: CHECKOUT_PAGE },
      flows: CHECKOUT_FLOW,
      options: { synonyms: [['checkout', 'payment']] } as TLabelContinuityOptions,
    },
    {
      name: 'glossary variants count as the same term',
      pages: { cart: CART_PAGE, checkout: CHECKOUT_PAGE },
      context: { glossary: [{ term: 'Checkout', avoid: ['payment'] }] },
      flows: CHECKOUT_FLOW,
    },
  ],
  invalid: [
    {
      name: 'continue to payment lands on checkout',
      pages: { cart: CART_PAGE, checkout: CHECKOUT_PAGE },
      flows: CHECKOUT_FLOW,
      issues: [
        {
          flow: 'checkout',
          pageId: 'cart',
          nodeCount: 1,
          messageIncludes: `"Continue to payment" leads to 'Checkout'`,
        },
      ],
    },
  ],
});
