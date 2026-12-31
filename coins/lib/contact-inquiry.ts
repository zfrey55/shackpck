/**
 * Contact inquiry form: option sets and payload types shared by the form
 * (components/contact/), the API route and the notification email.
 *
 * This module imports NO catalog. The client form gets its product lists as
 * props from the server page, so nothing here drags the catalogs into the
 * browser; catalog-derived data lives in lib/contact-inquiry-catalog.ts.
 *
 * No option names a price. Target price per case is free text and is never
 * parsed.
 */

import type { ProductLine } from '@/lib/product-lines';

export const INQUIRY_REASONS = ['BUYING', 'ORDER', 'OTHER'] as const;
export type InquiryReason = (typeof INQUIRY_REASONS)[number];

/**
 * Buyback requests come from their own form at /sell, not the /contact wizard,
 * so SELLING is deliberately NOT in INQUIRY_REASONS (which drives the wizard's
 * reason picker). It shares the API route, the table and the email pipeline.
 */
export const BUYBACK_REASON = 'SELLING' as const;

/**
 * Inbox for buyback requests (the /sell form). Kept separate from ADMIN_EMAIL,
 * which gets every other inquiry. Override with the BUYBACK_EMAIL env var.
 */
export const DEFAULT_BUYBACK_EMAIL = 'buyback@theshackhq.com';
/**
 * Redemption card requests come from their own form at /redeem, so REDEMPTION is
 * also NOT in INQUIRY_REASONS. Copy and inbox live in lib/redemption.ts.
 */
export const REDEMPTION_REASON = 'REDEMPTION' as const;
export type StoredReason = InquiryReason | typeof BUYBACK_REASON | typeof REDEMPTION_REASON;

export const REASON_LABELS: Record<StoredReason, string> = {
  BUYING: 'Buying packs',
  ORDER: 'Existing order',
  OTHER: 'Other',
  SELLING: 'Selling coins or bullion (buyback)',
  REDEMPTION: 'Redemption card',
};

/**
 * Buyback copy, shared by the home page band and /sell so the wording cannot
 * drift. No price, formula or guaranteed offer is ever stated.
 */
export const BUYBACK_HEADLINE = 'We Buy Coins and Bullion';
/** Repeated across the site-wide scrolling ticker (rendered in app/layout.tsx). */
export const BUYBACK_TICKER_ITEMS = [BUYBACK_HEADLINE, 'Request an offer', 'Sell your coins to ShackPack'] as const;
export const BUYBACK_PITCH =
  'Have coins or bullion to sell? Tell us what you have and we will review it and reach out with an offer.';
export const BUYBACK_TERMS =
  'Submitting this form is a request for an offer, not a sale. Offers are made after review and are not guaranteed. Valid government-issued ID is required before any purchase is completed.';

/** Form order, which is also the order blocks and email sections render in. */
export const INQUIRY_LINES = ['coins', 'sports', 'pokemon'] as const satisfies readonly ProductLine[];

export const INQUIRY_LINE_LABELS: Record<ProductLine, string> = {
  coins: 'Coins & Bullion',
  sports: 'Sports Cards',
  pokemon: 'Pokemon',
};

export function isInquiryLine(value: unknown): value is ProductLine {
  return (INQUIRY_LINES as readonly unknown[]).includes(value);
}

/** Offered alongside the real products on a line that has ShackPack products. */
export const RECOMMEND_PRODUCT = 'recommend';
/** The ONLY product option on a line with no ShackPack products. */
export const CUSTOM_PRODUCT = 'custom';

export const SPECIAL_PRODUCT_LABELS: Record<string, string> = {
  [RECOMMEND_PRODUCT]: 'Not sure, recommend one',
  [CUSTOM_PRODUCT]: 'Custom / not sure',
};

export const PACKS_PER_SET: Record<ProductLine, readonly string[]> = {
  coins: ['10', '20', 'custom'],
  sports: ['10', 'custom'],
  pokemon: ['10', 'custom'],
};

export const PACKS_PER_SET_LABELS: Record<string, string> = {
  '10': '10',
  '20': '20',
  custom: 'Custom',
};

export const SETS_PER_MONTH = ['1', '2-5', '6-10', '10+'] as const;

export const CUSTOM_BRANDING = ['YES', 'NO', 'MAYBE'] as const;
export type CustomBranding = (typeof CUSTOM_BRANDING)[number];

export const CUSTOM_BRANDING_LABELS: Record<CustomBranding, string> = {
  YES: 'Yes',
  NO: 'No',
  MAYBE: 'Maybe',
};

export const TIMELINES = ['asap', 'within-30-days', 'just-exploring'] as const;
export type Timeline = (typeof TIMELINES)[number];

export const TIMELINE_LABELS: Record<Timeline, string> = {
  asap: 'ASAP',
  'within-30-days': 'Within 30 days',
  'just-exploring': 'Just exploring',
};

/** A purchasable catalog product as the form sees it. */
export type InquiryProduct = { id: string; name: string };
export type ProductsByLine = Record<ProductLine, InquiryProduct[]>;

export type LineDetail = {
  products: string[];
  packsPerSet: string;
  setsPerMonth: string;
};

/**
 * Spam handling. The honeypot is an off-screen field people never see; the
 * minimum fill time flags submissions made within 3 seconds of the form
 * loading. A flagged submission gets the normal success response and no email,
 * but its row IS saved with emailError `spam-suspected: <check>`, so a real lead
 * caught by a false positive can still be found.
 *
 * The honeypot name is deliberately meaningless. It was `companyWebsite`
 * ("Company website"), and Chrome address autofill filling it is the most likely
 * reason real inquiries were silently dropped on 2026-09-17, before flagged
 * submissions were saved.
 */
export const HONEYPOT_FIELD = 'hp_field_x';
export const MIN_FILL_MS = 3000;

export type SpamCheck = 'honeypot' | 'too-fast';
export const spamSuspectedError = (check: SpamCheck) => `spam-suspected: ${check}`;

/** The one success body every accepted submission gets, spam-suspected ones included. */
export const INQUIRY_SUCCESS_BODY = { ok: true } as const;
