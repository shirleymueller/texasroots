import type Stripe from 'stripe';
import { db } from './server';
import { sendBookingEmails, type BookingRow } from './email';

/**
 * Mark a booking paid. Safe to call more than once (webhook + confirmation page):
 * only the call that flips pending → confirmed sends the emails.
 */
export async function confirmFromSession(session: Stripe.Checkout.Session): Promise<BookingRow | null> {
  if (session.payment_status !== 'paid') return null;
  const pi = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id ?? null;
  const { data, error } = await db()
    .from('bookings')
    .update({ status: 'confirmed', stripe_payment_intent: pi, confirmed_at: new Date().toISOString() })
    .eq('stripe_session_id', session.id)
    .in('status', ['pending', 'expired'])
    .select()
    .maybeSingle();
  if (error) throw new Error('Could not confirm booking: ' + error.message);
  if (data) {
    await sendBookingEmails(data as BookingRow);
    return data as BookingRow;
  }
  const { data: existing } = await db().from('bookings').select().eq('stripe_session_id', session.id).maybeSingle();
  return (existing as BookingRow) ?? null;
}

export async function expireSession(sessionId: string) {
  await db().from('bookings').update({ status: 'expired' }).eq('stripe_session_id', sessionId).eq('status', 'pending');
}

/** Free up dates held by abandoned checkouts. */
export async function releaseStaleHolds() {
  await db().from('bookings').update({ status: 'expired' }).eq('status', 'pending').lt('hold_expires_at', new Date().toISOString());
}
