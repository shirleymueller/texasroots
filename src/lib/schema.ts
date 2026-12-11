import { amenities, confirmed, property } from './property';
import { priceRangeCents } from './pricing';
const range = priceRangeCents();

export const lodgingSchema = {
  '@context': 'https://schema.org',
  '@type': 'BedAndBreakfast',
  '@id': `${property.domain}/#lodging`,
  name: property.name,
  description:
    'Renovated 1950s farmhouse vacation rental in Fredericksburg, Texas. 3 bedrooms, 2 baths, sleeps 7, with a private hot tub and party barn, a 6-minute walk to Main Street.',
  url: property.domain,
  sameAs: ['https://www.airbnb.com/rooms/52048468'],
  containedInPlace: { '@type': 'City', name: 'Fredericksburg, Texas' },
  image: [`${property.domain}/og.jpg`],
  ...(confirmed.email ? { email: property.email } : {}),
  telephone: property.phone.tel,
  address: {
    '@type': 'PostalAddress',
    streetAddress: property.address.street,
    addressLocality: property.address.city,
    addressRegion: property.address.region,
    postalCode: property.address.postalCode,
    addressCountry: property.address.country,
  },
  priceRange: confirmed.pricing && range ? `$${Math.round(range.min / 100)}–$${Math.round(range.max / 100)} per night` : '$$',
  numberOfRooms: property.bedrooms,
  checkinTime: '15:00',
  checkoutTime: '11:00',
  petsAllowed: true,
  amenityFeature: amenities.map((a) => ({ '@type': 'LocationFeatureSpecification', name: a, value: true })),
  containsPlace: {
    '@type': 'Accommodation',
    name: 'Texas Roots farmhouse',
    numberOfBedrooms: property.bedrooms,
    numberOfBathroomsTotal: property.bathrooms,
    occupancy: { '@type': 'QuantitativeValue', maxValue: property.maxGuests },
    floorSize: { '@type': 'QuantitativeValue', value: property.sqft, unitCode: 'FTK' },
  },
};

export const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${property.domain}/#website`,
  name: property.name,
  url: property.domain,
  publisher: { '@id': `${property.domain}/#lodging` },
};

export const breadcrumb = (items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [{ name: 'Home', path: '/' }, ...items].map((it, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: it.name,
    item: `${property.domain}${it.path}`,
  })),
});

export const faqSchema = (faqs: { q: string; a: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});
