/**
 * Redemption cards: copy and contact details shared by /redeem, the checklist
 * redemption line and the redemption emails, so the wording cannot drift from
 * the printed card.
 *
 * A redemption is handled by a person. The site only takes the request (the
 * /redeem form, reason REDEMPTION on /api/contact) and never validates, locks
 * or approves a code. No dollar value is stated anywhere.
 */

/**
 * The address printed on the card. Shown on /redeem, and the inbox redemption
 * requests are sent to. Override the inbox with the REDEMPTION_EMAIL env var.
 */
export const REDEMPTION_CONTACT_EMAIL = 'gjpacking123@gmail.com';

export const REDEMPTION_HEADLINE = 'Redeem Your ShackPack Card';
export const REDEMPTION_PITCH =
  'Pulled a redemption card from a ShackPack? Send us your details below, or email us, and our team will take it from there.';

/** The three steps on the back of the card. */
export const REDEMPTION_STEPS = [
  `Contact us with the form on this page or at ${REDEMPTION_CONTACT_EMAIL}.`,
  'Send your code, Whatnot order number, and a photo of your redemption card.',
  'We verify your ID. Your coin ships.',
] as const;

/** The terms on the back of the card. The expiry date is per series. */
export const REDEMPTION_TERMS = [
  'One redemption per code.',
  'Original Whatnot buyer only.',
  'Ships only to the Whatnot order address.',
  'No cash value, no substitutions.',
  'Void if the code is altered or already used.',
  'Expires on the date printed on your card.',
  'Fulfilled by ShackPack, not the seller.',
] as const;

/** Codes are compared by a person; this only tidies what was typed. */
export function normalizeRedemptionCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

/** "2026-12-30" -> "12/30/2026". String math only, so no timezone can shift the day. */
export function formatIsoDateUs(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${m}/${d}/${y}`;
}
