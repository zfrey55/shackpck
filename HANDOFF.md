# HANDOFF

**Goal:** Buyers can request a redemption at /redeem, and the checklist marks the redemption series.

## Done (2026-12-30)

`feat(redeem)` on `feat/redeem`:
- /redeem: steps, form, terms, expiry by series. No buyback ticker. Linked in the footer and sitemap.
- The form posts to /api/contact as reason REDEMPTION. The code and order number are saved in `lineDetails`.
  The team email goes to `REDEMPTION_EMAIL` or the address in `lib/redemption.ts`; the buyer gets a confirmation.
- /checklist: `the og_20261230_001` shows the redemption note, the finalized statement and the line on its 1C.
- The buyer email repeats the name, code and order number only when they look plain (no dots, slashes or line
  breaks), so the form can't be used to mail a stranger a link. The team email and the row keep the full values.

Verified (dev):
- tsc 0, lint 0 (4 pre-existing warnings), all 9 `scripts/test-*.ts` exit 0, clean-checkout build 0.
- Browser: empty submit shows 7 inline errors. A submit with SP-1230-1231 shows success, saves the row and logs
  both emails. The Hammer Series #1 on the same date has no redemption content.
- The buyer-email hardening came after the browser check; it is covered by the fixture tests.

Shipped (2026-12-30): the migration is applied to prod, `check-rls.ts` shows RLS on for all 10 tables, and
`main` is pushed at `da3103c`. https://shackpck.com/redeem is live with no ticker and is in the sitemap.

Live test (2026-12-31): one submission with the fake code TEST-0000-0000 showed success. The team email and the
buyer email both reached the Gmail inbox, not spam, and the buyer email had the name, code and order number.

Nav link (2026-12-31, `feat/nav-redeem`): "Redeem" sits after Checklists in `NAV_LINKS` in `NavBar.tsx`, which feeds
both the desktop row and the mobile menu. Verified in dev with the accounts and checkout flags on: no wrap or
sideways scroll at 375, 1024 and 1280; tab order follows the visual order in both layouts; the mobile link opens
/redeem and closes the menu. tsc, lint, all 9 test scripts and the clean-checkout build exit 0.

## Next

None for this feature. Older open items are at the end of Watch.

## Watch

- `db:migrate:prod` needs local `main` and a clean tree: merge first, stash, migrate, pop, then push.
- Leave `coins/public/coin-icon.svg` (deleted in the working tree) and
  `coins/public/images/packs/Shackpack-envelope.png` (untracked) out of commits. `PackImagePlaceholder.tsx`
  still uses the icon.
- If the team email fails but the row saves, the buyer still sees success and nobody is told. Spam-flagged
  submissions send no email either. No screen reads the table, so check now and then for
  `reason = 'REDEMPTION' AND "emailSent" = false`.
- The OG is under Other > Blue Collar Bullion on /checklist, not under ShackPack.
- `REDEMPTION_SERIES` matches the exact ShackHQ caseId. If ShackHQ changes the 1C's fields, the note stays but
  the coin line disappears.
- Never test /api/contact under `next start` locally: NODE_ENV=production tries SendGrid.
- Test rows: the local DB has one LOCAL DEV TEST redemption; prod has one "Live TEST" with code TEST-0000-0000.
- Carried over: /checkout with a cart item has not been checked for the ticker on prod; there is no skip link;
  the hero h1 and header clip at 160px wide.
- The nav row is nearly full at 1024px: signed in, with the cart, 23px is left between the logo and Home. A tenth
  link needs a higher breakpoint than `lg` or smaller gaps.

## Files

- `coins/app/redeem/page.tsx`
- `coins/components/redeem/RedemptionForm.tsx`
- `coins/lib/redemption.ts`
- `coins/lib/redemption-series.ts`
- `coins/lib/redemption-email.ts`
- `coins/app/api/contact/route.ts`
- `coins/app/checklist/components/CaseCard.tsx`
- `coins/scripts/test-redemption.ts`
- `coins/components/NavBar.tsx`
