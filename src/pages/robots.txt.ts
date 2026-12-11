import type { APIRoute } from 'astro';
export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /calendar/\nDisallow: /confirmation\n\nSitemap: https://texasrootsfredericksburg.com/sitemap.xml\n`, { headers: { 'content-type': 'text/plain' } });
