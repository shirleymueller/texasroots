import { confirmed, pricing } from './property';
import rates from '../data/rates.json';

// Nightly prices and minimum stays come from AirDNA Adapt, refreshed daily into src/data/rates.json.
type RateFile = { updated: string; cleaningFeeCents: number; nights: Record<string, [number, number]> };
const airdna = rates as RateFile;
export const ratesUpdated = airdna.updated;
export const cleaningFeeCents = () => airdna.cleaningFeeCents ?? Math.round(pricing.cleaningFee * 100);
export const nightRate = (d: string) => airdna.nights[d]?.[0] ?? null; // cents
export const minStayFor = (checkIn: string) => airdna.nights[checkIn]?.[1] ?? pricing.minNights;
export function priceRangeCents(days = 365) {
  const today = todayCentral();
  const vals = Object.entries(airdna.nights).filter(([d]) => d >= today).slice(0, days).map(([, v]) => v[0]);
  return vals.length ? { min: Math.min(...vals), max: Math.max(...vals) } : null;
}

const DAY = 86_400_000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function parseDay(s: string): number | null {
  if (typeof s !== 'string' || !ISO.test(s)) return null;
  const t = Date.parse(s + 'T00:00:00Z');
  return Number.isNaN(t) ? null : t;
}

export function toDay(t: number): string {
  return new Date(t).toISOString().slice(0, 10);
}

/** Every night of a stay: check-in date up to (not including) check-out date. */
export function nightsBetween(checkIn: string, checkOut: string): string[] {
  const a = parseDay(checkIn);
  const b = parseDay(checkOut);
  if (a === null || b === null || b <= a) return [];
  const out: string[] = [];
  for (let t = a; t < b; t += DAY) out.push(toDay(t));
  return out;
}

/** Today in Fredericksburg (Central time), as YYYY-MM-DD. */
export function todayCentral(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date());
}

/** Nightly rate in cents (AirDNA's price for that night). */
export function rateFor(night: string): number {
  const c = nightRate(night);
  if (c !== null) return c;
  const dow = new Date(night + 'T00:00:00Z').getUTCDay(); // fallback only; validateStay blocks dates without a rate
  return Math.round((dow === 5 || dow === 6 ? pricing.weekendRate : pricing.weeknightRate) * 100);
}

export interface StayRequest {
  checkIn: string;
  checkOut: string;
  guests: number;
  pets: number;
}

export interface Quote {
  nights: number;
  nightly: { date: string; rate: number }[];
  lodging: number; // cents
  cleaning: number; // cents
  petFee: number; // cents
  discount: number; // cents, book-direct discount (positive number, subtracted)
  damageFee: number; // cents
  taxableSubtotal: number; // cents
  tax: number; // cents
  total: number; // cents
  airbnbTotal: number; // cents, same stay booked on Airbnb (same prices, no discount or damage fee), tax included
  savings: number; // cents, airbnbTotal - total
}

export type Validation = { ok: true } | { ok: false; error: string };

export function validateStay(req: StayRequest, maxGuests: number): Validation {
  const a = parseDay(req.checkIn);
  const b = parseDay(req.checkOut);
  if (a === null || b === null) return { ok: false, error: 'Please choose check-in and check-out dates.' };
  if (b <= a) return { ok: false, error: 'Check-out must be after check-in.' };
  const today = parseDay(todayCentral())!;
  if (a < today) return { ok: false, error: 'Check-in can’t be in the past.' };
  if (a > today + 540 * DAY) return { ok: false, error: 'We take bookings up to 18 months out.' };
  const n = (b - a) / DAY;
  const minStay = minStayFor(req.checkIn);
  if (confirmed.pricing && n < minStay) return { ok: false, error: `Minimum stay for that check-in date is ${minStay} nights.` };
  if (confirmed.pricing && nightsBetween(req.checkIn, req.checkOut).some((d) => nightRate(d) === null))
    return { ok: false, error: 'Those dates aren’t open for booking yet. Please contact us.' };
  if (n > pricing.maxNights) return { ok: false, error: `For stays over ${pricing.maxNights} nights, please contact us.` };
  if (!Number.isInteger(req.guests) || req.guests < 1 || req.guests > maxGuests)
    return { ok: false, error: `Guests must be between 1 and ${maxGuests}.` };
  if (!Number.isInteger(req.pets) || req.pets < 0 || req.pets > pricing.maxPets)
    return { ok: false, error: `Up to ${pricing.maxPets} pets, please.` };
  return { ok: true };
}

/** All money math in cents, on the server only. The browser never sends a price. */
export function quote(req: StayRequest): Quote {
  const nights = nightsBetween(req.checkIn, req.checkOut);
  const nightly = nights.map((date) => ({ date, rate: rateFor(date) / 100 }));
  const lodging = nights.reduce((s, d) => s + rateFor(d), 0);
  const cleaning = cleaningFeeCents();
  const petFee = Math.round(pricing.petFeePerNight * 100) * req.pets * nights.length;
  const damageFee = Math.round(pricing.damageFee * 100);
  // 8% off nightly + cleaning, but never less than the damage fee + minimum savings, so direct is always cheaper than Airbnb.
  const discount = Math.min(
    lodging + cleaning,
    Math.max(Math.round((lodging + cleaning) * pricing.directDiscountRate), damageFee + Math.round(pricing.minDirectSavings * 100)),
  );
  const taxableSubtotal = lodging + cleaning + petFee - discount + damageFee;
  const tax = Math.round(taxableSubtotal * pricing.lodgingTaxRate);
  const total = taxableSubtotal + tax;
  const airbnbBase = lodging + cleaning + petFee;
  const airbnbTotal = airbnbBase + Math.round(airbnbBase * pricing.lodgingTaxRate);
  return { nights: nights.length, nightly, lodging, cleaning, petFee, discount, damageFee, taxableSubtotal, tax, total, airbnbTotal, savings: airbnbTotal - total };
}

export const money = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
