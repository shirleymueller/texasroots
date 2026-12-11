import type { APIRoute } from 'astro';
import { blockedNights } from '../../lib/availability';
import { json } from '../../lib/server';
import { pricing, property } from '../../lib/property';
import { todayCentral } from '../../lib/pricing';

export const prerender = false;

export const GET: APIRoute = async () => {
  try {
    const today = todayCentral();
    const blocked = [...(await blockedNights())].filter((d) => d >= today).sort();
    return json(
      { blocked, today, minNights: pricing.minNights, maxNights: pricing.maxNights, maxGuests: property.maxGuests, maxPets: pricing.maxPets },
      200,
      { 'cache-control': 'public, max-age=60' },
    );
  } catch (e) {
    console.error(e);
    return json({ error: 'Availability is temporarily unavailable. Please try again shortly.' }, 503);
  }
};
