export const SENTENCE_CASE_CONTEXT = { voice: { rules: ['Sentence case for buttons and headings'] } };

export const BOOKING_GLOSSARY_CONTEXT = { glossary: [{ term: 'Book', avoid: ['Reserve'] }] };

export const CONFIRM_PAGE_CONTEXT = {
  pages: [{ id: 'confirm', url: '/confirm.html', mustShow: ['date', 'price', 'clinic address'] }],
};

export const COMPLEX_PARAGRAPH =
  'Appointments necessitate prior confirmation utilising the electronic correspondence mechanism previously transmitted to your registered communication address, notwithstanding any administrative irregularities.';

export const SIMPLE_PARAGRAPH =
  'You can book a visit online. Pick a day and a time. We will send you an email to confirm it.';
