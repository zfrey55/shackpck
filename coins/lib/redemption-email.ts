/**
 * Confirmation email to the buyer after a /redeem request. The team
 * notification goes through lib/contact-inquiry-email.ts like every inquiry.
 *
 * In development nothing is sent: the email is logged instead. Never throws:
 * the request is already saved and the team already notified.
 */

import sgMail from '@sendgrid/mail';
import { REDEMPTION_CONTACT_EMAIL } from '@/lib/redemption';

export type RedemptionConfirmation = {
  to: string;
  firstName: string;
  redemptionCode: string;
  whatnotOrderNumber: string;
};

export function redemptionInbox(env: Record<string, string | undefined> = process.env): string {
  return env.REDEMPTION_EMAIL?.trim() || REDEMPTION_CONTACT_EMAIL;
}

/**
 * Anyone can type any address into the form, so this email must not carry a
 * stranger's text. Values are echoed only when they look like what was asked
 * for: no dots, slashes or line breaks, so no links. Otherwise they are left
 * out here; the team email and the saved row always have them in full.
 */
const PLAIN_NAME = /^[\p{L}\p{M}'’ -]{1,40}$/u;
const PLAIN_ID = /^[A-Za-z0-9#-]{1,40}$/;

export function renderRedemptionConfirmation(c: RedemptionConfirmation, inbox: string) {
  const subject = 'We received your ShackPack redemption request';
  const details = [
    ...(PLAIN_ID.test(c.redemptionCode) ? [`Code: ${c.redemptionCode}`] : []),
    ...(PLAIN_ID.test(c.whatnotOrderNumber) ? [`Whatnot order number: ${c.whatnotOrderNumber}`] : []),
  ];
  const text = [
    PLAIN_NAME.test(c.firstName) ? `Hi ${c.firstName},` : 'Hi,',
    '',
    'We received your redemption request.',
    '',
    ...(details.length > 0 ? [...details, ''] : []),
    'What happens next:',
    `1. Reply to this email, or write to ${inbox}, with a photo of your redemption card.`,
    '2. We verify your ID.',
    '3. Your coin ships to your Whatnot order address.',
    '',
    'Nothing is approved until our team has reviewed your request.',
    '',
    'ShackPack Team',
  ].join('\n');
  return { subject, text };
}

export async function sendRedemptionConfirmation(c: RedemptionConfirmation): Promise<boolean> {
  const inbox = redemptionInbox();
  const { subject, text } = renderRedemptionConfirmation(c, inbox);

  if (process.env.NODE_ENV === 'development') {
    console.log(`[redemption-email] DEV: not sent. To: ${c.to}\nSubject: ${subject}\n${text}`);
    return false;
  }
  try {
    const apiKey = process.env.SENDGRID_API_KEY?.trim();
    const from = process.env.FROM_EMAIL?.trim();
    if (!apiKey || !from) throw new Error('SendGrid configuration is missing');
    sgMail.setApiKey(apiKey);
    await sgMail.send({
      from: { email: from, name: process.env.FROM_NAME || 'Shackpack' },
      to: c.to,
      replyTo: inbox,
      subject,
      text,
    });
    return true;
  } catch (err) {
    const e = err as { constructor?: { name?: string }; code?: unknown };
    console.error('[redemption-email] Buyer confirmation failed:', e?.constructor?.name ?? 'Error', e?.code ?? '');
    return false;
  }
}
