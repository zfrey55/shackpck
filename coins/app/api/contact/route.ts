import { NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { INQUIRY_SUCCESS_BODY, MIN_FILL_MS, spamSuspectedError, type SpamCheck } from '@/lib/contact-inquiry';
import { inquirySchema, type InquiryInput } from '@/lib/contact-inquiry-schema';
import { sendInquiryEmail } from '@/lib/contact-inquiry-email';
import {
  SEND_DEADLINE_MS,
  sendRedemptionAlert,
  spamAlertDecision,
  withDeadline,
  withOneRetry,
  type RedemptionInquiry,
} from '@/lib/redemption-alert';
import { sendRedemptionConfirmation } from '@/lib/redemption-email';
import { clientIp, ipIdentifier, rateLimit, tooManyRequests } from '@/lib/rate-limit';

/** SendGrid + Prisma require Node; avoids Edge/runtime surprises on Netlify */
export const runtime = 'nodejs';

/**
 * POST /api/contact — the /contact form, the buyback form at /sell
 * (reason SELLING) and the redemption card form at /redeem (reason REDEMPTION).
 *
 * Order of work, chosen so a lead is never lost:
 *   1. save the ContactInquiry row
 *   2. send the notification email (logged instead of sent in development)
 *   3. record emailSent / emailError on the row
 *
 * A failed save does not stop the email; the save error goes into the email
 * and the server log. Missing SendGrid config still saves, then returns 503.
 * Honeypot and too-fast submissions are SAVED with emailSent=false and
 * emailError 'spam-suspected: <check>', are not emailed, and get the normal
 * success body. Nothing is dropped silently: a real lead caught by a false
 * positive is still in the table.
 *
 * REDEMPTION only: a failed team email is retried once, and if it fails again,
 * or if the submission was flagged as spam, ADMIN_EMAIL gets a short alert
 * (lib/redemption-alert.ts). Neither changes the response.
 */

/** Non-empty env required to email (FROM_EMAIL must be a SendGrid-verified sender). */
function contactFormEnvGap(): 'SENDGRID_API_KEY' | 'ADMIN_EMAIL' | 'FROM_EMAIL' | null {
  if (!process.env.SENDGRID_API_KEY?.trim()) return 'SENDGRID_API_KEY';
  if (!process.env.ADMIN_EMAIL?.trim()) return 'ADMIN_EMAIL';
  if (!process.env.FROM_EMAIL?.trim()) return 'FROM_EMAIL';
  return null;
}

/** Error class and code only: never a message that could carry connection details. */
function describeError(err: unknown): string {
  if (!err || typeof err !== 'object') return String(err);
  const code = 'code' in err ? ` ${String((err as { code?: unknown }).code)}` : '';
  return `${err.constructor?.name ?? 'Error'}${code}`;
}

function toRow(inquiry: InquiryInput): Prisma.ContactInquiryCreateInput {
  const base = {
    reason: inquiry.reason,
    firstName: inquiry.firstName,
    lastName: inquiry.lastName,
    email: inquiry.email,
    phone: inquiry.phone ?? null,
  };
  if (inquiry.reason === 'REDEMPTION') {
    // No new columns: the code and order number ride in lineDetails.
    return {
      ...base,
      whatnotHandle: inquiry.whatnotUsername,
      productLines: [],
      lineDetails: { redemptionCode: inquiry.redemptionCode, whatnotOrderNumber: inquiry.whatnotOrderNumber },
      message: inquiry.message ?? null,
    };
  }
  if (inquiry.reason !== 'BUYING') {
    return { ...base, productLines: [], lineDetails: {}, message: inquiry.message };
  }
  return {
    ...base,
    businessName: inquiry.businessName,
    whatnotHandle: inquiry.whatnotHandle ?? null,
    state: inquiry.state,
    productLines: inquiry.productLines,
    lineDetails: inquiry.lineDetails as Prisma.InputJsonValue,
    customBranding: inquiry.customBranding,
    targetPricePerCase: inquiry.targetPricePerCase ?? null,
    timeline: inquiry.timeline,
    message: inquiry.message ?? null,
    sourcePack: inquiry.sourcePack ?? null,
  };
}

async function recordEmailOutcome(id: string, emailSent: boolean, emailError: string | null) {
  try {
    await prisma.contactInquiry.update({ where: { id }, data: { emailSent, emailError } });
  } catch (err) {
    console.error(`[api/contact] Could not record email outcome on inquiry ${id}:`, describeError(err));
  }
}

/** Tell ADMIN_EMAIL about a flagged redemption, up to an hourly cap. Never throws. */
async function alertFlaggedRedemption(inquiry: RedemptionInquiry, inquiryId: string | null, check: SpamCheck) {
  let flagged: number | null = null;
  try {
    flagged = await prisma.contactInquiry.count({
      where: {
        reason: 'REDEMPTION',
        emailError: { startsWith: 'spam-suspected' },
        createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
      },
    });
  } catch (err) {
    console.error('[api/contact] Could not count flagged redemptions; alerting anyway:', describeError(err));
  }
  const { send, isLast } = spamAlertDecision(flagged);
  if (!send) {
    console.warn(`[api/contact] Spam alert skipped for inquiry ${inquiryId}: ${flagged} flagged in the last hour.`);
    return;
  }
  await sendRedemptionAlert('spam', inquiry, { inquiryId, reason: spamSuspectedError(check), isLast });
}

export async function POST(request: NextRequest) {
  // First, before validation or any save: 5 per 10 minutes per IP (fails open).
  const limited = await rateLimit('contact', ipIdentifier(clientIp(request.headers)));
  if (!limited.ok) {
    return tooManyRequests({ error: 'Too many submissions, try again shortly.' }, limited.retryAfterSec);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid form data. Please check your entries.' }, { status: 400 });
  }

  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid form data. Please check your entries.' }, { status: 400 });
  }
  const inquiry = parsed.data;

  const spamCheck: SpamCheck | null = inquiry.honeypot
    ? 'honeypot'
    : inquiry.elapsedMs < MIN_FILL_MS
      ? 'too-fast'
      : null;
  if (spamCheck) {
    // Saved, not emailed. The honeypot value itself is never logged: autofill
    // can put a real visitor's details in it.
    let flaggedId: string | null = null;
    try {
      const row = await prisma.contactInquiry.create({
        data: { ...toRow(inquiry), emailSent: false, emailError: spamSuspectedError(spamCheck) },
        select: { id: true },
      });
      flaggedId = row.id;
      console.warn(`[api/contact] Spam-suspected (${spamCheck}): saved inquiry ${row.id}, email skipped.`);
    } catch (err) {
      console.error(`[api/contact] Spam-suspected (${spamCheck}): save failed, email skipped:`, describeError(err));
    }
    if (inquiry.reason === 'REDEMPTION') await alertFlaggedRedemption(inquiry, flaggedId, spamCheck);
    return NextResponse.json(INQUIRY_SUCCESS_BODY);
  }

  const missingEnv = process.env.NODE_ENV === 'development' ? null : contactFormEnvGap();

  // 1. Save.
  let saved: { id: string; createdAt: Date } | null = null;
  let saveError: string | null = null;
  try {
    saved = await prisma.contactInquiry.create({
      data: toRow(inquiry),
      select: { id: true, createdAt: true },
    });
  } catch (err) {
    saveError = describeError(err);
    console.error('[api/contact] Failed to save inquiry; emailing it anyway:', saveError);
  }

  if (missingEnv) {
    console.error(
      `[api/contact] Contact email disabled: ${missingEnv} is missing or empty. Add it in Netlify → Site configuration → Environment variables (runtime).`
    );
    if (saved) await recordEmailOutcome(saved.id, false, `not sent: ${missingEnv} is not configured`);
    return NextResponse.json({ error: 'Contact form is temporarily unavailable.' }, { status: 503 });
  }

  // 2. Email.
  let emailSent = false;
  let emailError: string | null = null;
  let sendFailed = false;
  const sendTeamEmail = () =>
    sendInquiryEmail(inquiry, {
      inquiryId: saved?.id ?? null,
      submittedAt: saved?.createdAt ?? new Date(),
      saveError,
    });
  try {
    const result =
      inquiry.reason === 'REDEMPTION'
        ? await withOneRetry(
            (n) => withDeadline(sendTeamEmail(), n === 1 ? SEND_DEADLINE_MS.team : SEND_DEADLINE_MS.retry),
            (err) => console.warn('[api/contact] Redemption team email failed, retrying once:', describeError(err))
          )
        : await sendTeamEmail();
    emailSent = result.sent;
    emailError = result.note;
  } catch (err) {
    const sgBody =
      err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { body?: unknown } }).response?.body
        : undefined;
    sendFailed = true;
    emailError = describeError(err);
    console.error('[api/contact] Email send failed:', emailError, sgBody ?? '');
  }

  // 3. Record the outcome, before any follow-up email can run out of time.
  if (saved) await recordEmailOutcome(saved.id, emailSent, emailError);

  // Redemption only, and never fails the request: alert ADMIN_EMAIL if the team
  // email failed, and tell the buyer what happens next once the request is
  // saved or the team has it.
  if (inquiry.reason === 'REDEMPTION') {
    const followUps: Promise<unknown>[] = [];
    if (sendFailed) {
      followUps.push(
        sendRedemptionAlert('undelivered', inquiry, { inquiryId: saved?.id ?? null, reason: emailError ?? 'unknown' })
      );
    }
    if (saved || emailSent) {
      const confirmation = sendRedemptionConfirmation({
        to: inquiry.email,
        firstName: inquiry.firstName,
        redemptionCode: inquiry.redemptionCode,
        whatnotOrderNumber: inquiry.whatnotOrderNumber,
      });
      followUps.push(withDeadline(confirmation, SEND_DEADLINE_MS.followUp));
    }
    for (const r of await Promise.allSettled(followUps)) {
      if (r.status === 'rejected') console.error('[api/contact] Redemption follow-up email:', describeError(r.reason));
    }
  }

  if (!saved && !emailSent) {
    return NextResponse.json(
      { error: 'Failed to send message. Please try again or email us directly.' },
      { status: 500 }
    );
  }
  return NextResponse.json(INQUIRY_SUCCESS_BODY);
}
