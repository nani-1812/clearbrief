export const SAMPLE_MESSAGE = `"Hey team! Quick update on the bakery site — we definitely want 5 pages (Home, Menu, Catering, Story, Contact) and online catering inquiry forms."

"Launch needs to happen before May 15 so we catch graduation season. Also, can we use our new warm cream & navy brand colors?"

"Not sure yet if we need online ordering or just a PDF menu, and I still need to ask our photographer for the new pastry photos. Budget should be around what we discussed last Tuesday."`;

export const INITIAL_PROJECTS = [
  {
    id: 'northside-bakery',
    title: 'Northside Bakery Website',
    updatedAt: 'Updated May 15, 2026',
    summary:
      '5-page marketing site with catering inquiry form. Client sent follow-up email expanding page count.',
    status: 'changes',
    badgeLabel: '2 changes',
    icon: 'description',
    accent: 'orange',
  },
  {
    id: 'oakridge-dental',
    title: 'Oakridge Dental Portal',
    updatedAt: 'Updated May 12, 2026',
    summary:
      'Patient intake forms and appointment reminders linked directly to practice manager notes.',
    status: 'approved',
    badgeLabel: 'Approved',
    icon: 'check_box',
    accent: 'navy',
  },
  {
    id: 'cedar-wholesale',
    title: 'Cedar & Co. Wholesale',
    updatedAt: 'Updated May 9, 2026',
    summary:
      'B2B catalog and tiered pricing request awaiting final confirmation on shipping zones.',
    status: 'draft',
    badgeLabel: 'Draft',
    icon: 'edit_note',
    accent: 'navy',
  },
];

export const INITIAL_BRIEF = {
  projectName: 'Northside Bakery Website Refresh',
  rawMessage: SAMPLE_MESSAGE,
  briefText: `Goal: Redesign Northside Bakery's 5-page marketing website (Home, Menu, Catering, Story, Contact) with a catering inquiry form in warm cream and navy brand colors.
Target Launch: May 15 (ahead of graduation season).
Open Scope: Confirm whether Menu uses a downloadable PDF or online ordering.`,
  confirmed: [
    '5 pages + catering inquiry form',
    'Target launch: May 15',
  ],
  confirmedQuote: 'Quote: "definitely want 5 pages... before May 15"',
  unclear: ['Online ordering vs. PDF menu', 'Exact budget figure'],
  unclearQuote: 'Quote: "Not sure yet if we need online ordering"',
  missing: ['Final pastry photography', 'Approved budget sign-off'],
  missingQuote: 'Quote: "still need to ask our photographer"',
  checklist: [
    { id: 'c1', text: 'Lock 5-page sitemap & catering form', done: true },
    { id: 'c2', text: 'Confirm menu format (PDF vs. ordering)', done: false },
    { id: 'c3', text: 'Collect pastry photos before May 1', done: false },
  ],
  questions: [
    'Should the Menu page launch with a PDF menu or full online ordering?',
    'Can you confirm the Tuesday budget figure in writing?',
    'When will the photographer deliver the pastry photos?',
  ],
};

export const INITIAL_CHANGES = [
  {
    id: 'chg-1',
    title: 'Page Count',
    oldValue: '5 pages',
    newValue: '8 pages',
    quote: '"Actually, let\'s add Wholesale, Allergens, and Seasonal Specials too — so 8 pages total."',
    status: 'pending',
    accent: 'orange',
  },
  {
    id: 'chg-2',
    title: 'Launch Date',
    oldValue: 'May 15',
    newValue: 'May 29',
    quote: '"Our photographer pushed the pastry shoot back a week, so May 29 works better for launch."',
    status: 'pending',
    accent: 'navy',
  },
];
