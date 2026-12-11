import Stripe from 'stripe';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { confirmed } from './property';

export function env(name: string): string | undefined {
  return (typeof process !== 'undefined' ? process.env[name] : undefined) ?? (import.meta.env as any)[name];
}

export function requireEnv(name: string): string {
  const v = env(name);
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}

let _stripe: Stripe | null = null;
export function stripe(): Stripe {
  if (!_stripe) _stripe = new Stripe(requireEnv('STRIPE_SECRET_KEY'));
  return _stripe;
}

let _db: SupabaseClient | null = null;
/** Server-only client. Uses the service-role key, which bypasses RLS. Never expose it to the browser. */
export function db(): SupabaseClient {
  if (!_db)
    _db = createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false },
    });
  return _db;
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  });
}

export function siteUrl(request: Request): string {
  return env('SITE_URL') || new URL(request.url).origin;
}

export const hasDb = () => !!(env('SUPABASE_URL') && env('SUPABASE_SERVICE_ROLE_KEY'));

/** Instant booking with payment only when every piece is in place; otherwise "request" mode. */
export function bookingMode(): 'book' | 'request' {
  return confirmed.pricing && hasDb() && !!env('STRIPE_SECRET_KEY') && !!env('STRIPE_WEBHOOK_SECRET') && !!env('AIRBNB_ICAL_URL')
    ? 'book'
    : 'request';
}
