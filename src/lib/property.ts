// ─────────────────────────────────────────────────────────────
// ALL PROPERTY FACTS, PRICES AND POLICIES LIVE HERE.
// Change a number here, commit, and the whole site + checkout update.
// Items marked [VERIFY] need Shirley's confirmation before launch.
// ─────────────────────────────────────────────────────────────

// Flip each to true once Shirley confirms the real values below.
// Until then the site hides them, and booking runs in "request" mode (no card taken).
export const confirmed = {
  pricing: true, // nightly rates + minimum stays come from AirDNA (src/data/rates.json); cleaning fee from Airbnb via AirDNA
  times: true, // from Airbnb listing: check-in after 3 PM, check-out by 11 AM
  cancellation: true, // Firm, matching the Airbnb listing (confirmed Dec 11)
  email: true, // public email mailbox exists
};

export const property = {
  name: 'Texas Roots B&B',
  shortName: 'Texas Roots',
  tagline: 'A 1950s farmhouse a short walk from Main Street',
  domain: 'https://texasrootsfredericksburg.com',
  email: 'texassunshineproperties@gmail.com', // public contact (confirmed by Shirley Dec 11)
  phone: { display: '(214) 789-7111', tel: '+12147897111' }, // matches the Google Business Profile (confirmed by Shirley Dec 11)
  // Property manager: copied on every new direct booking (never shown on the site)
  manager: { name: 'Rachel Martinez', company: 'Racen Property Management', email: 'rmartinez@racenfbgtx.com' },
  address: {
    street: '809 E Highway St',
    city: 'Fredericksburg',
    region: 'TX',
    postalCode: '78624',
    country: 'US',
  },
  bedrooms: 3,
  bathrooms: 2,
  sqft: 1614,
  maxGuests: 7,
  beds: [
    { room: 'Bedroom 1', bed: 'King bed', note: 'Shiplap walls' },
    { room: 'Bedroom 2', bed: 'Queen bed' },
    { room: 'Bedroom 3', bed: 'Queen bed' },
    { room: 'Front room', bed: 'Daybed', note: 'Plus armchair and a small desk' },
  ],
  checkInTime: '3:00 PM',
  checkOutTime: '11:00 AM',
};

export const pricing = {
  currency: 'usd',
  // Fallbacks only. Real nightly prices, minimum stays and the cleaning fee come from AirDNA (src/data/rates.json).
  weeknightRate: 225,
  weekendRate: 275,
  cleaningFee: 235,
  petFeePerNight: 50, // per pet, per night (from Airbnb listing)
  maxPets: 2, // [VERIFY]
  minNights: 1, // fallback; AirDNA sets the minimum stay per check-in date
  maxNights: 28, // stays of 30+ days change the tax rules, keep under 30
  // Fredericksburg city HOT 7% + Texas state HOT 6% = 13%.
  // Applied to nightly rate + cleaning + pet fees. Confirm with your CPA.
  lodgingTaxRate: 0.13,
  // Book direct and save: % off nightly rates + cleaning versus the same stay on Airbnb (decided Dec 11).
  directDiscountRate: 0.08,
  // Flat damage protection fee per stay (decided Dec 11). Taxed like the other fees. Confirm with your CPA.
  damageFee: 49,
  // The discount is raised when needed so a direct guest always pays at least this much less than on Airbnb.
  minDirectSavings: 10,
  // Optional date overrides, e.g. holidays or Oktoberfest: { '2027-10-01': 350 }
  nightlyOverrides: {} as Record<string, number>,
};

export const policies = {
  // Firm policy, matching Texas Roots' Airbnb listing.
  cancellation: [
    'Full refund if you cancel at least 30 days before check-in.',
    'Partial refund (50%) if you cancel 7 to 30 days before check-in.',
    'No refund if you cancel less than 7 days before check-in.',
  ],
  houseRules: [
    'Maximum 7 overnight guests.',
    'Pets considered case by case at $50 per pet, per night. Tell us the breed and weight when you book.',
    'Hot tub rules apply: rinse off first, no food, drinks, oils or lotions in the tub, only use the jet buttons, and keep the lid closed when not in use. A minimum $65 charge applies if the tub is left dirty.',
  ],
};

export const amenities = [
  'Private hot tub',
  'Party barn with bar seating and pass-through window',
  'Ping pong table',
  'Fire pit',
  'Cornhole set',
  'Outdoor seating area',
  'Fully equipped kitchen',
  'Stainless steel appliances',
  'Breakfast bar',
  'Dining table for 8',
  'Leather sectional',
  '3 smart TVs with cable',
  'Free WiFi',
  'Work desk',
  'On-site parking',
  'Professionally cleaned after every stay',
];
