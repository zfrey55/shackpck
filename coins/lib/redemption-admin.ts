/** Pure helpers for the read-only list at /admin/redemptions. */

import { z } from 'zod';

export const REDEMPTIONS_PER_PAGE = 50;

const querySchema = z.object({ page: z.coerce.number().int().min(1).max(1000).catch(1) });

/** ?page= as a number. Missing, repeated or invalid values give page 1. */
export function parseRedemptionsPage(query: Record<string, string | string[] | undefined>): number {
  return querySchema.parse({ page: Array.isArray(query.page) ? undefined : query.page }).page;
}

const text = z.string().trim().min(1).nullable().catch(null);
const detailsSchema = z
  .object({ redemptionCode: text, whatnotOrderNumber: text })
  .catch({ redemptionCode: null, whatnotOrderNumber: null });

/** The code and order number live in the lineDetails JSON; anything malformed becomes null. */
export function redemptionDetails(lineDetails: unknown) {
  return detailsSchema.parse(lineDetails);
}

/** `emailError` is written by app/api/contact/route.ts. */
export function emailStatusLabel(emailSent: boolean, emailError: string | null): string {
  if (emailSent) return 'Sent';
  if (!emailError) return 'Not recorded';
  const spam = /^spam-suspected: (.+)$/.exec(emailError);
  return spam ? `Flagged as spam (${spam[1]})` : `Not sent (${emailError.replace(/^not sent: /, '')})`;
}

const etFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  dateStyle: 'medium',
  timeStyle: 'short',
});

/** Explicit zone: the server runs in UTC, which would show evening requests on the next day. */
export function formatEastern(date: Date): string {
  return `${etFormat.format(date)} ET`;
}
