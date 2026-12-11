import { confirmed, pricing } from './property';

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

export function rateFor(night: string): number {
  const override = pricing.nightlyOverrides[night];
  if (override) return override;
  const dow = new Date(night + 'T00:00:00Z').getUTCDay(); // 5 = Fri, 6 = Sat
  return dow === 5 || dow === 6 ? pricing.weekendRate : pricing.weeknightRate;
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
  taxableSubtotal: number; // cents
  tax: number; // cents
  total: number; // cents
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
  if (confirmed.pricing && n < pricing.minNights) return { ok: false, error: `Minimum stay is ${pricing.minNights} nights.` };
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
  const nightly = nights.map((date) => ({ date, rate: rateFor(date) }));
  const lodging = nightly.reduce((s, n) => s + Math.round(n.rate * 100), 0);
  const cleaning = Math.round(pricing.cleaningFee * 100);
  const petFee = Math.round(pricing.petFeePerNight * 100) * req.pets * nights.length;
  const taxableSubtotal = lodging + cleaning + petFee;
  const tax = Math.round(taxableSubtotal * pricing.lodgingTaxRate);
  return { nights: nights.length, nightly, lodging, cleaning, petFee, taxableSubtotal, tax, total: taxableSubtotal + tax };
}

export const money = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
