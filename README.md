# Texas Roots B&B — texasrootsfredericksburg.com

Direct-booking website. Every change goes through GitHub; the host publishes `main` automatically.

## Where things live
- **Prices, fees, rules, policies:** `src/lib/property.ts` (one file — change a number, commit).
- **Photos:** drop files into `src/assets/photos/` named as listed in `src/lib/photos.ts` (e.g. `exterior.jpg`, `hot-tub.jpg`). They are resized automatically.
- **Database setup:** run `supabase/schema.sql` once in the Supabase SQL editor.
- **Environment variables:** see `.env.example`. Set them in the hosting dashboard, never in the repo.

## Booking flow
1. Guest picks dates → `/api/availability` (Airbnb iCal + direct bookings) and `/api/quote` (server-side price).
2. `/api/checkout` re-checks availability, holds the dates in the database (overlaps are impossible), opens Stripe Checkout.
3. Stripe → `/api/stripe-webhook` confirms the booking and emails guest + owner. `/confirmation` does the same as a backup.
4. Airbnb imports `/calendar/<CALENDAR_EXPORT_TOKEN>.ics` so direct bookings block Airbnb.

## Stripe webhook
Endpoint `https://texasrootsfredericksburg.com/api/stripe-webhook`, events:
`checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`.
