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
  price_breakdown?: { discount?: number; damageFee?: number; savings?: number } | null;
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

const SITE = 'https://texasrootsfredericksburg.com';
const C = { walnut: '#2b2017', ink: '#1d1813', gold: '#c99b5f', cedar: '#9a6230', rust: '#9b3b26', cream: '#f4ead7', paper: '#fbf6ec', muted: '#6b6257', line: '#e3d6bf' };
const SERIF = "Georgia,'Times New Roman',serif";

const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px auto 4px"><tr><td style="background:${C.rust};border-radius:4px">
<a href="${href}" style="display:inline-block;padding:13px 28px;font-family:${SERIF};font-size:15px;letter-spacing:1px;color:#fff;text-decoration:none">${label}</a></td></tr></table>`;

/** Branded email wrapper: walnut header with the logo, cream card, walnut footer. Table layout for email clients. */
const shell = (body: string, preheader = '') => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${property.name}</title></head>
<body style="margin:0;padding:0;background:${C.cream}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cream}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${C.paper};border:1px solid ${C.line};border-radius:6px;overflow:hidden">
<tr><td align="center" style="background:${C.walnut};padding:28px 24px 22px;border-bottom:4px solid ${C.gold}">
<a href="${SITE}" style="text-decoration:none"><img src="${SITE}/logo.png" width="96" height="96" alt="${property.name}" style="display:block;margin:0 auto 12px;border:0;border-radius:50%"></a>
<div style="font-family:${SERIF};font-size:22px;letter-spacing:4px;color:${C.gold};text-transform:uppercase">Texas Roots B&amp;B</div>
<div style="font-family:${SERIF};font-size:12px;letter-spacing:3px;color:${C.cream};opacity:.8;text-transform:uppercase;margin-top:6px">&#9733; Fredericksburg, Texas &#9733;</div>
</td></tr>
<tr><td style="padding:32px 32px 28px;font-family:${SERIF};font-size:16px;line-height:1.6;color:${C.ink}">${body}</td></tr>
<tr><td align="center" style="background:${C.walnut};padding:22px 24px;font-family:${SERIF};font-size:13px;line-height:1.7;color:${C.cream}">
<div style="color:${C.gold};letter-spacing:2px;text-transform:uppercase;font-size:12px;margin-bottom:6px">${property.name}</div>
${property.address.street}, ${property.address.city}, ${property.address.region} ${property.address.postalCode}<br>
<a href="tel:${property.phone.tel}" style="color:${C.cream}">${property.phone.display}</a> &nbsp;&middot;&nbsp; <a href="mailto:${property.email}" style="color:${C.cream}">${property.email}</a><br> <a href="${SITE}" style="color:${C.cream}">texasrootsfredericksburg.com</a>
</td></tr>
</table></td></tr></table></body></html>`;

const heading = (text: string) =>
  `<h1 style="margin:0 0 6px;font-family:${SERIF};font-weight:normal;font-size:26px;color:${C.walnut}">${text}</h1>
<div style="width:64px;height:3px;background:${C.gold};margin:0 0 20px"></div>`;

const row = (label: string, value: string, last = false) =>
  `<tr><td style="padding:10px 0;${last ? '' : `border-bottom:1px solid ${C.line};`}color:${C.muted};font-size:14px">${label}</td><td align="right" style="padding:10px 0;${last ? '' : `border-bottom:1px solid ${C.line};`}font-size:15px">${value}</td></tr>`;

const table = (b: BookingRow) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff;border:1px solid ${C.line};border-radius:4px;padding:6px 18px;margin:8px 0 4px">
${row('Check-in', `${nice(b.check_in)} &middot; ${property.checkInTime}`)}
${row('Check-out', `${nice(b.check_out)} &middot; ${property.checkOutTime}`)}
${row('Guests', `${b.guests}${b.pets ? ` + ${b.pets} pet${b.pets > 1 ? 's' : ''}` : ''}`)}
${b.price_breakdown?.savings ? row('Book-direct savings', `<strong style="color:${C.cedar}">${money(b.price_breakdown.savings)}</strong> <span style="color:${C.muted};font-size:13px">vs. Airbnb</span>`) : ''}
${row('Total paid', `<strong>${money(b.total_amount)}</strong><br><span style="color:${C.muted};font-size:13px">incl. ${money(b.tax_amount)} lodging tax</span>`)}
${row('Confirmation #', `<strong style="letter-spacing:1px">${b.id.slice(0, 8).toUpperCase()}</strong>`, true)}
</table>`;

export function renderBookingEmails(b: BookingRow) {
  const guestHtml = shell(`${heading("You're booked!")}
<p style="margin:0 0 16px">Hi ${esc(b.guest_name.split(' ')[0])},</p>
<p style="margin:0 0 16px">Thank you for booking direct with us. We can't wait to host you in Fredericksburg. Here are your stay details:</p>${table(b)}
<p style="margin:20px 0 0">We'll send your door code and arrival instructions a few days before check-in. Questions in the meantime? Just reply to this email.</p>
${button(`${SITE}/things-to-do`, 'Plan your Fredericksburg trip')}
<p style="margin:28px 0 0;padding-top:18px;border-top:1px solid ${C.line};font-size:13px;line-height:1.6;color:${C.muted}"><strong style="color:${C.walnut}">Cancellation policy</strong><br>${policies.cancellation.map(esc).join('<br>')}</p>`, `Your stay ${nice(b.check_in)} to ${nice(b.check_out)} is confirmed.`);
  const ownerHtml = shell(`${heading('New direct booking')}
${table(b)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0 0;font-size:15px">
${row('Guest', esc(b.guest_name))}
${row('Email', `<a href="mailto:${esc(b.guest_email)}" style="color:${C.cedar}">${esc(b.guest_email)}</a>`, !b.guest_phone && !b.pet_details && !b.notes)}
${b.guest_phone ? row('Phone', `<a href="tel:${esc(b.guest_phone)}" style="color:${C.cedar}">${esc(b.guest_phone)}</a>`, !b.pet_details && !b.notes) : ''}
${b.pet_details ? row('Pets', esc(b.pet_details), !b.notes) : ''}${b.notes ? row('Notes', esc(b.notes), true) : ''}
</table>
<div style="margin:24px 0 0;padding:16px 18px;background:#fff;border-left:4px solid ${C.rust};font-size:15px"><strong style="color:${C.rust}">${esc(property.manager.company)}:</strong> please block these dates on Airbnb now (Airbnb only picks up website bookings every few hours), then reach out to the guest by email or text with arrival details and the door code before check-in. This guest booked on the website, so there is no Airbnb message thread.</div>
<p style="margin:16px 0 0;font-size:13px;color:${C.muted}">Paid in full on the website (not through Airbnb). Refunds and any damage charges go through the owners, not Airbnb.</p>`, `${b.guest_name}: ${nice(b.check_in)} to ${nice(b.check_out)}`);
  return { guestHtml, ownerHtml };
}

export async function sendBookingEmails(b: BookingRow) {
  const owner = env('OWNER_EMAIL') || property.email;
  const { guestHtml, ownerHtml } = renderBookingEmails(b);
  await Promise.all([
    send(b.guest_email, `You're booked at ${property.name} · ${nice(b.check_in)}`, guestHtml, owner),
    send([owner, property.manager.email], `New direct booking: ${nice(b.check_in)} – ${nice(b.check_out)} (${b.guest_name})`, ownerHtml, b.guest_email),
  ]);
}
