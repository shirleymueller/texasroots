import type { APIRoute } from 'astro';
// Search engines and AI answer engines are welcome on public pages (Dec 2026 decision: maximize visibility).
// Booking endpoints, the calendar feed and the confirmation page stay private for everyone.
const privatePaths = ['/api/', '/calendar/', '/confirmation'];
const agents = ['*', 'Googlebot', 'Bingbot', 'Google-Extended', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'PerplexityBot', 'Applebot', 'Applebot-Extended'];
const body =
  agents.map((a) => `User-agent: ${a}\nAllow: /\n${privatePaths.map((p) => `Disallow: ${p}`).join('\n')}\n`).join('\n') +
  `\nSitemap: https://texasrootsfredericksburg.com/sitemap.xml\n`;
export const GET: APIRoute = () => new Response(body, { headers: { 'content-type': 'text/plain' } });
