import ical from 'node-ical';
import { env, db, hasDb } from './server';
import { nightsBetween, todayCentral } from './pricing';

const chicagoDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' });
const pad = (n: number) => String(n).padStart(2, '0');
/** All-day dates (Airbnb uses these) are calendar days, not moments: read them as-is, never shift by time zone. */
const dayOf = (d: Date & { dateOnly?: boolean }) =>
  d.dateOnly ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : chicagoDay.format(d);

let cache: { at: number; nights: Set<string> } | null = null;
const CACHE_MS = 5 * 60_000;

/** Nights blocked on Airbnb (reservations and owner blocks). */
export async function airbnbBlockedNights(fresh = false): Promise<Set<string>> {
  if (!fresh && cache && Date.now() - cache.at < CACHE_MS) return cache.nights;
  const url = env('AIRBNB_ICAL_URL');
  if (!url) return new Set(); // calendar not connected yet: nothing shown as booked
  const res = await fetch(url, { headers: { accept: 'text/calendar' }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Calendar feed returned ${res.status}`);
  const text = await res.text();
  if (!text.includes('BEGIN:VCALENDAR')) throw new Error('Calendar feed was not a calendar');
  const nights = new Set<string>();
  for (const ev of Object.values(ical.sync.parseICS(text)) as any[]) {
    if (ev?.type !== 'VEVENT' || !ev.start) continue;
    const start = dayOf(ev.start);
    const end = ev.end ? dayOf(ev.end) : start;
    const span = nightsBetween(start, end);
    (span.length ? span : [start]).forEach((n) => nights.add(n));
  }
  cache = { at: Date.now(), nights };
  return nights;
}

/** Nights held by direct bookings (confirmed, or pending checkout that hasn't expired). */
export async function directBlockedNights(): Promise<Set<string>> {
  if (!hasDb()) return new Set(); // no database yet (request mode)
  const { data, error } = await db()
    .from('bookings')
    .select('check_in, check_out, status, hold_expires_at')
    .in('status', ['pending', 'confirmed'])
    .gte('check_out', todayCentral());
  if (error) throw new Error('Booking lookup failed: ' + error.message);
  const now = Date.now();
  const nights = new Set<string>();
  for (const b of data ?? []) {
    if (b.status === 'pending' && b.hold_expires_at && Date.parse(b.hold_expires_at) < now) continue;
    nightsBetween(b.check_in, b.check_out).forEach((n) => nights.add(n));
  }
  return nights;
}

export async function blockedNights(fresh = false): Promise<Set<string>> {
  const [a, d] = await Promise.all([airbnbBlockedNights(fresh), directBlockedNights()]);
  return new Set([...a, ...d]);
}

export async function isAvailable(checkIn: string, checkOut: string): Promise<boolean> {
  const blocked = await blockedNights(true); // always re-check live before taking money
  return nightsBetween(checkIn, checkOut).every((n) => !blocked.has(n));
}

export const calendarConnected = () => !!env('AIRBNB_ICAL_URL');
