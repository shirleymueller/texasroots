import type { APIRoute } from 'astro';
const pages = [
  ['/', '1.0'], ['/property', '0.9'], ['/book', '0.9'], ['/things-to-do', '0.8'],
  ['/wine-country-stay', '0.8'], ['/group-getaways', '0.8'], ['/pet-friendly-rental', '0.7'],
  ['/best-time-to-visit-fredericksburg', '0.7'], ['/fredericksburg-weekend-itinerary', '0.7'], ['/fredericksburg-oktoberfest', '0.7'],
  ['/christmas-in-fredericksburg', '0.7'], ['/fredericksburg-peach-season', '0.7'], ['/fredericksburg-wildflowers', '0.7'],
  ['/enchanted-rock-guide', '0.7'], ['/fredericksburg-with-kids', '0.7'],
  ['/faq', '0.7'], ['/contact', '0.6'], ['/privacy-policy', '0.2'], ['/terms', '0.2'],
];
export const GET: APIRoute = () => {
  const today = new Date().toISOString().slice(0, 10);
  const urls = pages.map(([p, pr]) => `<url><loc>https://texasrootsfredericksburg.com${p}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { 'content-type': 'application/xml' } });
};
