/**
 * Fallback alerts to ADMIN_EMAIL for redemption requests the team might not
 * otherwise see:
 *   undelivered  the team email failed twice
 *   spam         the request was flagged spam-suspected, so no team email went out
 *
 * Never throws and never fails the request. It uses the same SendGrid account
 * as the team email, so an account-wide outage can stop both: /admin/redemptions
 * is the record that does not depend on email.
 *
 * In development nothing is sent: the alert is logged instead.
 */

import sgMail from '@sendgrid/mail';
import type { InquiryInput } from '@/lib/contact-inquiry-schema';
import { SITE_URL } from '@/lib/site-metadata';

export type RedemptionInquiry = Extract<InquiryInput, { reason: 'REDEMPTION' }>;
export type RedemptionAlertKind = 'undelivered' | 'spam';

export const REDEMPTION_ALERT_SUBJECTS: Record<RedemptionAlertKind, string> = {
  undelivered: 'ACTION: redemption request not delivered',
  spam: 'CHECK: redemption request flagged as spam',
};

/**
 * Time allowed per send for a redemption, so a slow SendGrid cannot run the
 * function past its limit: team, retry, then the alert and buyer email together.
 */
export const SEND_DEADLINE_MS = { team: 3000, retry: 2000, followUp: 2000 } as const;

/** Flagged requests can be posted by a bot, so spam alerts stop after this many in an hour. */
export const SPAM_ALERTS_PER_HOUR = 10;

/** `flaggedLastHour` includes the current request; null means it could not be counted, so send. */
export function spamAlertDecision(flaggedLastHour: number | null): { send: boolean; isLast: boolean } {
  if (flaggedLastHour === null) return { send: true, isLast: false };
  return { send: flaggedLastHour <= SPAM_ALERTS_PER_HOUR, isLast: flaggedLastHour === SPAM_ALERTS_PER_HOUR };
}

/** Rejects if `work` has not settled in time. The send itself is not cancelled. */
export async function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(Object.assign(new Error('Send timed out'), { code: 'TIMEOUT' })), ms);
  });
  try {
    return await Promise.race([work, deadline]);
  } finally {
    clearTimeout(timer);
  }
}

/** Runs `attempt` once more if it throws. A second failure is rethrown. */
export async function withOneRetry<T>(
  attempt: (n: 1 | 2) => Promise<T>,
  onRetry: (err: unknown) => void
): Promise<T> {
  try {
    return await attempt(1);
  } catch (err) {
    onRetry(err);
    return attempt(2);
  }
}

export type RedemptionAlertMeta = {
  /** Null when the save failed: this alert may then be the only record. */
  inquiryId: string | null;
  /** The email error, or which spam check flagged it. Never the honeypot value. */
  reason: string;
  /** True on the last spam alert before the hourly cap. */
  isLast?: boolean;
};

export function renderRedemptionAlert(kind: RedemptionAlertKind, inquiry: RedemptionInquiry, meta: RedemptionAlertMeta) {
  // One line per value, so typed text cannot fake another labelled line.
  const line = (label: string, value: string | null | undefined) =>
    `${label}: ${(value ?? '').replace(/\s+/g, ' ').trim() || '(none)'}`;
  const text = [
    kind === 'undelivered'
      ? 'The team email for this redemption request failed twice. Follow up with the buyer directly.'
      : 'This redemption request was flagged as spam, so the normal emails were not sent. Check whether it is a real buyer.',
    '',
    line('Inquiry id', meta.inquiryId ?? 'NOT SAVED (this email may be the only record)'),
    line('Code', inquiry.redemptionCode),
    line('Whatnot order number', inquiry.whatnotOrderNumber),
    line('Whatnot username', inquiry.whatnotUsername),
    line('Name', `${inquiry.firstName} ${inquiry.lastName}`),
    line('Email', inquiry.email),
    line('Phone', inquiry.phone),
    line('Reason', meta.reason),
    '',
    ...(meta.isLast
      ? [`${SPAM_ALERTS_PER_HOUR} requests were flagged in the last hour. More alerts are paused until that slows down.`, '']
      : []),
    `All redemption requests: ${SITE_URL}/admin/redemptions`,
  ].join('\n');
  return { subject: REDEMPTION_ALERT_SUBJECTS[kind], text };
}

export async function sendRedemptionAlert(
  kind: RedemptionAlertKind,
  inquiry: RedemptionInquiry,
  meta: RedemptionAlertMeta
): Promise<void> {
  try {
    const { subject, text } = renderRedemptionAlert(kind, inquiry, meta);
    if (process.env.NODE_ENV === 'development') {
      console.log(`[redemption-alert] DEV: not sent. To: ADMIN_EMAIL\nSubject: ${subject}\n${text}`);
      return;
    }
    const apiKey = process.env.SENDGRID_API_KEY?.trim();
    const to = process.env.ADMIN_EMAIL?.trim();
    const from = process.env.FROM_EMAIL?.trim();
    if (!apiKey || !to || !from) throw new Error('SendGrid configuration is missing');
    sgMail.setApiKey(apiKey);
    await withDeadline(
      sgMail.send({ from: { email: from, name: process.env.FROM_NAME || 'Shackpack' }, to, subject, text }),
      SEND_DEADLINE_MS.followUp
    );
  } catch (err) {
    const e = err as { constructor?: { name?: string }; code?: unknown };
    console.error(
      `[redemption-alert] ${kind} alert failed for inquiry ${meta.inquiryId ?? 'NOT SAVED'}:`,
      e?.constructor?.name ?? 'Error',
      e?.code ?? ''
    );
  }
}
