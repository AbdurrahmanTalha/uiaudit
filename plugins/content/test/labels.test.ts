import { RuleTester } from '@uiaudit/testing';
import contentPlugin, { actionLabelDrift, labelDestination, placeholderLabel, vagueLink, vagueLinkOptionsSchema } from '@uiaudit/plugin-content';

const tester = new RuleTester({ plugins: [contentPlugin] });

tester.run(actionLabelDrift, {
  valid: [
    {
      name: 'same label everywhere',
      pages: { home: '<a href="book.html">Book now</a>', prices: '<a href="book.html">Book now</a>', book: '<h1>Book</h1>' },
    },
  ],
  invalid: [
    {
      name: 'two labels for one action',
      pages: { home: '<a href="book.html">Book now</a>', prices: '<a href="book.html">Reserve a slot</a>', book: '<h1>Book</h1>' },
      issues: [{ messageIncludes: 'labelled 2 ways: "Book now" (1 page), "Reserve a slot" (1 page)', pageId: 'prices' }],
    },
  ],
});

tester.run(vagueLink, {
  valid: [
    { name: 'descriptive link', html: '<a href="prices.html">See our prices</a>' },
    { name: 'same text, same place', html: '<a href="hours.html">Opening hours</a><p>or</p><a href="hours.html">Opening hours</a>' },
  ],
  invalid: [
    { name: 'click here', html: '<a href="prices.html">Click here</a>', issues: [{ messageIncludes: '"Click here" does not say where the link goes' }] },
    {
      name: 'same text, different places',
      html: '<a href="a.html">Opening hours</a><p>or</p><a href="b.html">Opening hours</a>',
      issues: [{ messageIncludes: '"Opening hours" links to 2 different places', nodeCount: 0 }],
    },
    { name: 'custom vague phrase', html: '<a href="x.html">Tap me</a>', options: vagueLinkOptionsSchema.parse({ phrases: ['Tap me'] }), issues: [{ messageIncludes: '"Tap me"' }] },
  ],
});

tester.run(labelDestination, {
  valid: [
    { name: 'label matches title', pages: { cart: '<a href="checkout.html">Continue to checkout</a>', checkout: '<h1>Checkout</h1>' } },
    { name: 'generic label is ignored', pages: { cart: '<a href="checkout.html">Continue</a>', checkout: '<h1>Checkout</h1>' } },
    { name: 'plural and singular match', pages: { home: '<a href="bulletins.html">Bulletins</a>', bulletins: '<h1>Operation bulletin</h1>' } },
  ],
  invalid: [
    {
      name: 'label does not match title',
      pages: { cart: '<a href="checkout.html">Continue to payment</a>', checkout: '<h1>Checkout</h1>' },
      issues: [{ messageIncludes: '"Continue to payment" leads to a page titled "Checkout"', pageId: 'cart' }],
    },
  ],
});

tester.run(placeholderLabel, {
  valid: [
    { name: 'label for field', html: '<label for="e">Email</label><input id="e" placeholder="name@example.com">' },
    { name: 'wrapping label', html: '<label>Email <input placeholder="name@example.com"></label>' },
    { name: 'aria label', html: '<input aria-label="Search" placeholder="Search">' },
    { name: 'submit button', html: '<input type="submit" placeholder="Go">' },
  ],
  invalid: [
    { name: 'placeholder only', html: '<input placeholder="Email">', issues: [{ messageIncludes: 'Placeholder "Email" is the only label for this field', nodeCount: 1 }] },
    { name: 'textarea placeholder only', html: '<textarea placeholder="Message"></textarea>', issues: [{ messageIncludes: '"Message"' }] },
  ],
});
