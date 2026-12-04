export const RULE_CONTEXT = {
  product: { name: 'ClinicBook', purpose: 'Book clinic appointments', domain: 'healthcare booking' },
  audience: { who: 'Adult patients, many 60+', readingLevel: 8, locale: 'en-GB' },
  glossary: [{ term: 'Book', avoid: ['Reserve'] }],
};

export const BOOKING_HTML = [
  '<h1>Book an appointment</h1>',
  '<p>Your appointment costs £45 on 6 June.</p>',
  '<button>Submit</button>',
].join('');

export const INVOICE_HTML = '<h1>Pay your invoice</h1><button>Pay invoice</button>';

export const FLOW_HOME_HTML = '<h1>Welcome to ClinicBook</h1><a href="details.html">Continue to payment</a>';
export const FLOW_DETAILS_HTML = '<h1>Your details</h1><button>Next</button>';

export const FLOW_PAYMENT_HTML = '<h1>Payment details</h1><button>Pay now</button>';

export const FLOW_DEFINITION = {
  name: 'Pay for a booking',
  goal: 'Pay for an appointment',
  steps: [{ page: 'home', do: ['click text=Continue to payment'] }, { page: 'details' }],
};

export const CONTENT_PROMPT_MARK = 'Review every text unit';
export const HEURISTICS_PROMPT_MARK = 'Critique this page';
export const CONCEPT_PROMPT_MARK = 'Check icons and terminology';
export const FLOW_PROMPT_MARK = 'cognitive walkthrough';
