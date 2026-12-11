import type { APIRoute } from 'astro';
import { db, env } from '../../lib/server';
import { todayCentral } from '../../lib/pricing';
import { property } from '../../lib/property';

export const prerender = false;

// Private feed for Airbnb to import: Airbnb → Calendar → Availability → Connect calendars → Import.
// URL: https://texasrootsfredericksburg.com/calendar/<CALENDAR_EXPORT_TOKEN>.ics
const icsDate = (d: string) => d.replaceAll('-', '');
const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

export const GET: APIRoute = async ({ params }) => {
  const token = env('CALENDAR_EXPORT_TOKEN');
  if (!token || token.length < 16 || params.token !== token) return new Response('Not found', { status: 404 });
  const { data, error } = await db()
    .from('bookings')
    .select('id, check_in, check_out')
    .eq('status', 'confirmed')
    .gte('check_out', todayCentral());
  if (error) return new Response('Unavailable', { status: 503 });
  const now = stamp();
  const events = (data ?? []).map((b) =>
    ['BEGIN:VEVENT', `UID:${b.id}@texasrootsfredericksburg.com`, `DTSTAMP:${now}`,
     `DTSTART;VALUE=DATE:${icsDate(b.check_in)}`, `DTEND;VALUE=DATE:${icsDate(b.check_out)}`,
     'SUMMARY:Reserved (direct)', 'TRANSP:OPAQUE', 'END:VEVENT'].join('\r\n'));
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${property.shortName}//Direct Bookings//EN`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ...events, 'END:VCALENDAR', ''].join('\r\n');
  return new Response(body, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'no-store' } });
};
