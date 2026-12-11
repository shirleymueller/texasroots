import type { APIRoute } from 'astro';
import { isAvailable } from '../../lib/availability';
import { quote, validateStay } from '../../lib/pricing';
import { confirmed, property } from '../../lib/property';
import { json } from '../../lib/server';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  let body: any;
  try { body = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const stay = { checkIn: String(body.checkIn ?? ''), checkOut: String(body.checkOut ?? ''), guests: Number(body.guests), pets: Number(body.pets ?? 0) };
  const v = validateStay(stay, property.maxGuests);
  if (!v.ok) return json({ error: v.error }, 422);
  try {
    if (!(await isAvailable(stay.checkIn, stay.checkOut)))
      return json({ error: 'Sorry, some of those nights were just booked. Please pick different dates.', unavailable: true }, 409);
  } catch (e) {
    console.error(e);
    return json({ error: 'We couldn’t check availability right now. Please try again shortly.' }, 503);
  }
  return json({ available: true, quote: confirmed.pricing ? quote(stay) : null });
};
