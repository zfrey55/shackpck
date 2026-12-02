# HANDOFF

**Goal:** Ship the buyback request form at /sell (ContactReason SELLING) to production.

## Done (2026-12-02, branch `feat/buyback-form`)

| Commit | What |
|---|---|
| `99a6616` | /sell buyback form, SELLING enum + migration, homepage band, nav/footer/sitemap links |
| `26418d6` | Forms: `method="post"` + submit disabled until hydration (/sell, /contact); maxLength = zod limits; Referrer-Policy `strict-origin-when-cross-origin` |
| `4afa685` | NavBar: links collapse into a menu button below lg |

- Verified: tsc 0; lint 0 (4 pre-existing warnings, untouched files); 8/8 `scripts/test-*.ts` exit 0.
- Dev browser: /sell + /contact Buying packs submissions POST 200 and save rows; phone stops at 40 chars.
- Nav (same-origin iframes): 375px scrollWidth 375, menu lists all 8 links, tapping a link navigates and
  closes it; 1280 + 1024 one row, menu hidden; 1024 with accounts/checkout flags on and signed-in markup
  injected (no real session) fits in one row.
- Local dev DB has the SELLING migration; prod does not until the ship step runs.

## Next

1. Clean-checkout build, then ship in order, stopping on any failure:
   `git checkout main && git merge --ff-only feat/buyback-form` -> `cd coins && npm run db:migrate:prod`
   (expect only `20261202000000_contact_reason_selling`) -> `scripts/check-rls.ts` vs prod ->
   `git push origin main`.
2. After the Netlify deploy: https://shackpck.com/sell in a 375px frame renders, no sideways scroll.
   No test lead in prod.

## Watch

- Do NOT push before the prod migration: the push triggers the Netlify deploy.
- Never add a statement using `'SELLING'` to the same migration file (ALTER TYPE ADD VALUE).
- Enum values cannot be dropped.
- `schema.prisma` has no `directUrl`; a transaction-pooler prod URL may hang `migrate deploy`.
- `NEXT_PUBLIC_ENABLE_ACCOUNTS` / `_CHECKOUT` are not set in any repo file; prod values live in Netlify UI.
- Chrome window resize does not take effect (window maximized); measure in a same-origin iframe.
- `git stash -u` on a clean tree saves nothing; never `stash pop` blindly after it.
- Local DB holds 4 LOCAL DEV TEST ContactInquiry rows.

## Files

- `coins/components/NavBar.tsx`
- `coins/components/sell/BuybackForm.tsx`
- `coins/components/contact/ContactWizard.tsx`
- `coins/components/contact/fields.tsx`
- `coins/app/api/contact/route.ts`
- `coins/lib/contact-inquiry.ts`
- `coins/prisma/migrations/20261202000000_contact_reason_selling/migration.sql`
- `coins/scripts/db-migrate-prod.mjs`
- `coins/scripts/check-rls.ts`
- `netlify.toml`
