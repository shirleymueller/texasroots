import type { APIRoute } from 'astro';
import { isAvailable } from '../../lib/availability';
import { releaseStaleHolds } from '../../lib/bookings';
import { money, quote, validateStay } from '../../lib/pricing';
import { pricing, property } from '../../lib/property';
import { bookingMode, db, json, siteUrl, stripe } from '../../lib/server';

export const prerender = false;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clip = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n);

export const POST: APIRoute = async ({ request }) => {
  if (bookingMode() !== 'book') return json({ error: 'Online payment isn’t open yet. Please send a booking request instead.' }, 503);
  let body: any;
  try { body = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }

  if (body.website) return json({ error: 'Bad request' }, 400); // honeypot

  const stay = { checkIn: clip(body.checkIn, 10), checkOut: clip(body.checkOut, 10), guests: Number(body.guests), pets: Number(body.pets ?? 0) };
  const v = validateStay(stay, property.maxGuests);
  if (!v.ok) return json({ error: v.error }, 422);

  const name = clip(body.name, 120);
  const email = clip(body.email, 200).toLowerCase();
  const phone = clip(body.phone, 40);
  const petDetails = clip(body.petDetails, 500);
  const notes = clip(body.notes, 1000);
  if (name.length < 2) return json({ error: 'Please enter your full name.' }, 422);
  if (!EMAIL.test(email)) return json({ error: 'Please enter a valid email address.' }, 422);
  if (stay.pets > 0 && petDetails.length < 3) return json({ error: 'Please tell us the breed and weight of your pet(s).' }, 422);
  if (body.agree !== true) return json({ error: 'Please agree to the house rules and cancellation policy.' }, 422);

  let heldId: string | null = null;
  try {
    await releaseStaleHolds();
    if (!(await isAvailable(stay.checkIn, stay.checkOut)))
      return json({ error: 'Sorry, those dates were just booked. Please choose different dates.', unavailable: true }, 409);

    const q = quote(stay);
    const sessionExpires = Math.floor(Date.now() / 1000) + 30 * 60; // Stripe minimum
    const holdUntil = new Date((sessionExpires + 5 * 60) * 1000).toISOString();

    // 1. Hold the dates. The database refuses overlapping holds, so two guests can't race for the same nights.
    const { data: booking, error } = await db()
      .from('bookings')
      .insert({
        guest_name: name, guest_email: email, guest_phone: phone || null,
        check_in: stay.checkIn, check_out: stay.checkOut, guests: stay.guests, pets: stay.pets,
        pet_details: petDetails || null, notes: notes || null,
        total_amount: q.total, tax_amount: q.tax, price_breakdown: q,
        status: 'pending', hold_expires_at: holdUntil,
      })
      .select('id')
      .single();
    if (error) {
      if (error.code === '23P01') return json({ error: 'Someone is checking out with those dates right now. Please try other dates or check back in 30 minutes.', unavailable: true }, 409);
      throw new Error(error.message);
    }
    heldId = booking.id;

    // 2. Stripe Checkout. Line items are built from the server-side quote only.
    const base = siteUrl(request);
    // Stripe line items can't be negative, so the book-direct discount comes off the lodging line (any rest off cleaning).
    const offLodging = Math.min(q.discount, q.lodging);
    const offCleaning = q.discount - offLodging;
    const lines: { name: string; amount: number; description?: string }[] = [
      {
        name: `Lodging · ${q.nights} night${q.nights > 1 ? 's' : ''} (${stay.checkIn} to ${stay.checkOut})`,
        amount: q.lodging - offLodging,
        description: `Includes your book-direct savings of ${money(q.discount)}`,
      },
      ...(q.cleaning - offCleaning > 0 ? [{ name: 'Cleaning fee', amount: q.cleaning - offCleaning }] : []),
      ...(q.petFee ? [{ name: `Pet fee · ${stay.pets} pet${stay.pets > 1 ? 's' : ''} × ${q.nights} nights`, amount: q.petFee }] : []),
      { name: 'Damage protection fee', amount: q.damageFee },
      { name: `Texas & Fredericksburg lodging tax (${Math.round(pricing.lodgingTaxRate * 100)}%)`, amount: q.tax },
    ];
    const session = await stripe().checkout.sessions.create({
      mode: 'payment',
      customer_email: email,
      expires_at: sessionExpires,
      line_items: lines.map((l) => ({
        quantity: 1,
        price_data: { currency: pricing.currency, unit_amount: l.amount, product_data: { name: l.name, ...(l.description ? { description: l.description } : {}) } },
      })),
      metadata: {
        booking_id: booking.id,
        property: property.name,
        check_in: stay.checkIn,
        check_out: stay.checkOut,
        guests: String(stay.guests),
        pets: String(stay.pets),
        guest_email: email,
      },
      payment_intent_data: {
        description: `${property.name} · ${stay.checkIn} to ${stay.checkOut}`,
        metadata: { booking_id: booking.id, check_in: stay.checkIn, check_out: stay.checkOut },
      },
      success_url: `${base}/confirmation?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/book?checkIn=${stay.checkIn}&checkOut=${stay.checkOut}&guests=${stay.guests}&pets=${stay.pets}&cancelled=1`,
    });

    await db().from('bookings').update({ stripe_session_id: session.id }).eq('id', booking.id);
    return json({ url: session.url });
  } catch (e) {
    console.error('checkout failed', e);
    if (heldId) await db().from('bookings').update({ status: 'expired' }).eq('id', heldId).then(() => {}, () => {});
    return json({ error: 'We couldn’t start checkout. Please try again, or contact us and we’ll help.' }, 500);
  }
};
