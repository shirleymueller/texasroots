import type { APIRoute } from 'astro';
import type Stripe from 'stripe';
import { confirmFromSession, expireSession } from '../../lib/bookings';
import { requireEnv, stripe } from '../../lib/server';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const sig = request.headers.get('stripe-signature');
  const raw = await request.text();
  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(raw, sig ?? '', requireEnv('STRIPE_WEBHOOK_SECRET'));
  } catch (e) {
    console.error('webhook signature failed', e);
    return new Response('Invalid signature', { status: 400 });
  }
  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        await confirmFromSession(event.data.object as Stripe.Checkout.Session);
        break;
      case 'checkout.session.expired':
        await expireSession((event.data.object as Stripe.Checkout.Session).id);
        break;
    }
    return new Response('ok');
  } catch (e) {
    console.error('webhook handling failed', e);
    return new Response('Retry', { status: 500 }); // Stripe will retry
  }
};
