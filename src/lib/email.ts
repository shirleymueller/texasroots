import { env } from './server';
import { property, policies } from './property';
import { money } from './pricing';

export interface BookingRow {
  id: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string | null;
  check_in: string;
  check_out: string;
  guests: number;
  pets: number;
  pet_details: string | null;
  total_amount: number;
  tax_amount: number;
  notes: string | null;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const nice = (d: string) =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

async function send(to: string | string[], subject: string, html: string, replyTo?: string) {
  const key = env('RESEND_API_KEY');
  if (!key) {
    console.warn('RESEND_API_KEY not set; email skipped:', subject);
    return;
  }
  const from = env('EMAIL_FROM') || `${property.name} <bookings@texasrootsfredericksburg.com>`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from, to: Array.isArray(to) ? to : [to], subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (!res.ok) console.error('Email failed', res.status, await res.text());
}

const shell = (body: string) => `<!doctype html><html><body style="margin:0;background:#f6f1e7;font-family:Georgia,serif;color:#2b2620">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<p style="font-size:22px;margin:0 0 24px;color:#7a3e22">${property.name}</p>${body}
<p style="font-size:13px;color:#6b6257;margin-top:32px">${property.address.street}, ${property.address.city}, ${property.address.region} ${property.address.postalCode}</p>
</div></body></html>`;

const table = (b: BookingRow) => `<table style="width:100%;border-collapse:collapse;font-size:15px">
<tr><td style="padding:6px 0;color:#6b6257">Check-in</td><td style="text-align:right">${nice(b.check_in)} · ${property.checkInTime}</td></tr>
<tr><td style="padding:6px 0;color:#6b6257">Check-out</td><td style="text-align:right">${nice(b.check_out)} · ${property.checkOutTime}</td></tr>
<tr><td style="padding:6px 0;color:#6b6257">Guests</td><td style="text-align:right">${b.guests}${b.pets ? ` + ${b.pets} pet${b.pets > 1 ? 's' : ''}` : ''}</td></tr>
<tr><td style="padding:6px 0;color:#6b6257">Total paid</td><td style="text-align:right"><strong>${money(b.total_amount)}</strong> <span style="color:#6b6257">(incl. ${money(b.tax_amount)} lodging tax)</span></td></tr>
<tr><td style="padding:6px 0;color:#6b6257">Confirmation #</td><td style="text-align:right">${b.id.slice(0, 8).toUpperCase()}</td></tr>
</table>`;

export async function sendBookingEmails(b: BookingRow) {
  const owner = env('OWNER_EMAIL') || property.email;
  const guestHtml = shell(`<p>Hi ${esc(b.guest_name.split(' ')[0])},</p>
<p>You're booked! Thank you for staying with us directly. Here are your details:</p>${table(b)}
<p>We'll send door code and arrival instructions a few days before check-in. Questions? Just reply to this email.</p>
<p style="font-size:14px;color:#6b6257"><strong>Cancellation policy</strong><br>${policies.cancellation.map(esc).join('<br>')}</p>`);
  const ownerHtml = shell(`<p><strong>New direct booking</strong></p>${table(b)}
<p>Guest: ${esc(b.guest_name)} · ${esc(b.guest_email)}${b.guest_phone ? ' · ' + esc(b.guest_phone) : ''}</p>
${b.pet_details ? `<p>Pet details: ${esc(b.pet_details)}</p>` : ''}${b.notes ? `<p>Notes: ${esc(b.notes)}</p>` : ''}
<p style="color:#7a3e22"><strong>${esc(property.manager.company)}:</strong> please block these dates on Airbnb now (Airbnb only picks up website bookings every few hours), then reach out to the guest by email or text with arrival details and the door code before check-in. This guest booked on the website, so there is no Airbnb message thread.</p>
<p style="font-size:14px;color:#6b6257">Paid in full on the website (not through Airbnb). Refunds and any damage charges go through the owners, not Airbnb.</p>`);
  await Promise.all([
    send(b.guest_email, `You're booked at ${property.name} · ${nice(b.check_in)}`, guestHtml, owner),
    send([owner, property.manager.email], `New direct booking: ${nice(b.check_in)} – ${nice(b.check_out)} (${b.guest_name})`, ownerHtml, b.guest_email),
  ]);
}
