export const SAMPLE_MESSAGE = `Hey team! Quick update on the bakery site — we definitely want 5 pages (Home, Menu, Catering, Story, Contact) and online catering inquiry forms. Launch needs to happen before May 15 so we catch graduation season. Also, can we use our new warm cream & navy brand colors? Not sure yet if we need online ordering or just a PDF menu, and I still need to ask our photographer for the new pastry photos. Budget should be around what we discussed last Tuesday.`;

export const INITIAL_PROJECTS = [
  {
    id: 'northside-bakery',
    title: 'Northside Bakery Website',
    updatedAt: 'Updated May 15, 2026, 2:30 PM',
    summary:
      '5-page marketing site with catering inquiry form. Client sent follow-up email expanding page count.',
    status: 'changes',
    badgeLabel: 'Needs check',
    icon: 'description',
    accent: 'orange',
  },
  {
    id: 'oakridge-dental',
    title: 'Oakridge Dental Portal',
    updatedAt: 'Updated May 12, 2026, 11:10 AM',
    summary:
      'Patient intake forms and appointment reminders linked directly to practice manager notes.',
    status: 'approved',
    badgeLabel: 'Saved',
    icon: 'check_box',
    accent: 'navy',
  },
  {
    id: 'cedar-wholesale',
    title: 'Cedar & Co. Wholesale',
    updatedAt: 'Updated May 9, 2026, 4:45 PM',
    summary:
      'Shop catalog and price tiers. Still waiting to hear about shipping zones.',
    status: 'draft',
    badgeLabel: 'Draft',
    icon: 'edit_note',
    accent: 'navy',
  },
];

export const INITIAL_BRIEF = {
  projectName: 'Northside Bakery Website Refresh',
  rawMessage: SAMPLE_MESSAGE,
  briefText: `What we're making: Northside Bakery's 5-page website (Home, Menu, Catering, Story, Contact) with a catering form in warm cream and navy colors.
Deadline: May 15 (before graduation season).
Not decided yet: Should the Menu page be a PDF or online ordering?`,
  confirmed: [
    '5 pages + catering inquiry form',
    'Deadline: May 15',
  ],
  confirmedItems: [
    {
      text: '5 pages + catering inquiry form',
      quote: 'definitely want 5 pages (Home, Menu, Catering, Story, Contact) and online catering inquiry forms',
    },
    {
      text: 'Deadline: May 15',
      quote: 'Launch needs to happen before May 15',
    },
  ],
  confirmedQuote: 'Client wrote: "definitely want 5 pages... before May 15"',
  unclear: ['Online ordering or PDF menu', 'Exact budget amount'],
  unclearItems: [
    {
      text: 'Online ordering or PDF menu',
      quote: 'Not sure yet if we need online ordering or just a PDF menu',
    },
    {
      text: 'Exact budget amount',
      quote: 'Budget should be around what we discussed last Tuesday',
    },
  ],
  unclearQuote: 'Client wrote: "Not sure yet if we need online ordering"',
  missing: ['New pastry photos', 'Final budget OK'],
  missingItems: [
    {
      text: 'New pastry photos',
      quote: 'I still need to ask our photographer for the new pastry photos',
    },
    {
      text: 'Final budget OK',
      quote: '',
    },
  ],
  missingQuote: 'Client wrote: "still need to ask our photographer"',
  checklist: [
    { id: 'c1', text: 'Confirm 5 pages and catering form', done: true },
    { id: 'c2', text: 'Ask about PDF menu or online ordering', done: false },
    { id: 'c3', text: 'Get pastry photos before May 1', done: false },
  ],
  questions: [
    'Should the Menu page use a PDF or online ordering?',
    'Can you send the budget number you talked about on Tuesday?',
    'When will your photographer send the pastry photos?',
  ],
};

export const INITIAL_CHANGES = [
  {
    id: 'chg-1',
    title: 'Number of pages',
    oldValue: '5 pages',
    newValue: '8 pages',
    quote: '"Actually, let\'s add Wholesale, Allergens, and Seasonal Specials too — so 8 pages total."',
    status: 'pending',
    accent: 'orange',
  },
  {
    id: 'chg-2',
    title: 'Deadline',
    oldValue: 'May 15',
    newValue: 'May 29',
    quote: '"Our photographer pushed the pastry shoot back a week, so May 29 works better for launch."',
    status: 'pending',
    accent: 'navy',
  },
];
