# HANDOFF

**Goal:** The buyback ticker shows site-wide directly under the nav, except on /sell, /checkout and /admin; shipped.

## Done (2026-12-02)

Earlier today, on main and live: buyback form at /sell, security headers, `<details>` mobile menu, ticker pause
control, hero grows with content (`0992d84`).

`6184ae7` (branch `feat/sitewide-ticker`):
- New `coins/components/TickerGate.tsx`: a client component that uses `usePathname` and hides its children on
  `/sell`, `/checkout`, `/admin` and their subpaths.
- `coins/app/layout.tsx`: `<TickerGate><BuybackTicker /></TickerGate>` sits right after `<NavBar />`.
- `coins/app/page.tsx`: the ticker is removed from the top of `<main>`.
- `coins/components/BuybackTicker.tsx` (from the architect review): the root is now
  `<aside aria-label="Sell your coins">`, so the strip is inside a landmark now that it sits outside `<main>`.
- `coins/lib/contact-inquiry.ts`: comment only.

Verified (dev, flags per process only):
- tsc 0, lint 0 (4 pre-existing warnings), all 8 `scripts/test-*.ts` exit 0.
- At 375 and 1280, exactly one ticker 0px under the header on /, /repacks, /checklist, /series, /build,
  /contact, /policy and a 404. No ticker on /sell.
  - /checkout redirects to / (empty cart, client-side) and /admin redirects to /auth/signin (307), so neither
    page could be viewed itself.
  - Their server HTML has no rendered ticker. The markup does appear, inert, in the RSC flight payload.
- Client navigation / -> /sell -> / with real clicks: the strip goes and comes back in the same frame as the
  path change, and the content shifts by exactly 36px.
- On all 8 pages at 375: the ticker scrolls; pause stops it and swaps the icon; resume works; clicking the
  link goes to /sell; the open mobile menu covers the strip; scrollWidth 375.
- Real Tab on all 8 pages (desktop): Sign In -> pause checkbox -> ticker link, with 2px black outlines; the
  ticker pauses on focus.
- Home: ticker -> hero 0px. Section gaps are 64px, unchanged.

## Next

1. Ship: clean-checkout build, ff-merge to main, push. Confirm the live /repacks HTML has the ticker and
   /sell does not.
2. Look at /checkout with an item in the cart on prod, to confirm there's no ticker (only checked by
   inspection so far).
3. Review nits, not done:
   - There's no skip link, and the ticker adds 2 tab stops before `<main>` on every page.
   - Tabbing out of the open mobile menu lands on elements the panel covers; close `<details>` on focusout.
   - Consider `REPEATS` 4 instead of 6 if that still fills the widest screen.
4. Still open: at 160px wide (200% zoom of 320) the hero h1 and the header clip horizontally.

## Watch

- `TickerGate` matches prefixes exactly (`/sell` or `/sell/...`), so a future `/seller` would still show the
  ticker.
- The pause checkbox must stay BEFORE the link and label in the DOM (`peer-*` only reaches later siblings).
- The pause state survives client navigation but resets after /sell or a reload.
- Never test /api/contact under `next start` locally: NODE_ENV=production tries SendGrid (no keys, so 503).
- No NEXT_PUBLIC_ENABLE_* flags in `.env`; prod sets them in the Netlify UI.
- Chrome window resize does not take effect; measure in a same-origin iframe. Long iframe loops must run
  async (store results on `window`) or the CDP call times out at 45s.
- The local DB holds 5 LOCAL DEV TEST ContactInquiry rows.

## Files

- `coins/components/TickerGate.tsx`
- `coins/components/BuybackTicker.tsx`
- `coins/app/layout.tsx`
- `coins/app/page.tsx`
- `coins/components/NavBar.tsx`
- `coins/lib/contact-inquiry.ts`
