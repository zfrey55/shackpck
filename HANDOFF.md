# HANDOFF

**Goal:** Home page leads with the buyback offer (gold ticker under the nav, band under the hero); shipped.

## Done (2026-12-02)

Earlier today, on main and live: buyback form at /sell (prod migration SELLING, RLS 10/10), security
headers via `next.config.js` (all 5 live, HSTS 63072000), `<details>` mobile menu (closes on navigation,
outside tap, Escape, same-page links; stays open through hydration), BUYING field length limits.

`af218ac` (branch `feat/home-buyback-ticker`): `coins/components/BuybackTicker.tsx` (CSS-only marquee, one
link to /sell), `ticker` keyframes in `tailwind.config.ts`, `BUYBACK_TICKER_ITEMS`, and `/` reordered to:
ticker, hero, buyback band, Coins and Bullion, Active Series, Sports Cards, Why Choose Shackpack.
Two accessibility fixes from the architect review went into this commit: the link's sr-only name is built
from `BUYBACK_TICKER_ITEMS` (it had omitted "Sell your coins to ShackPack", a WCAG 2.5.3 Label in Name
failure), and the tracks also pause on keyboard focus (`group-focus-visible`).

Verified (dev, flags NEXT_PUBLIC_ENABLE_CHECKOUT/ACCOUNTS=true per process only):
- tsc 0; lint 0 (4 pre-existing warnings); 8/8 `scripts/test-*.ts` exit 0 (before and after the fixes).
- 375 + 1280: ticker top = header bottom (65px), gold, 36px tall; moves right-to-left ~148px/s; each track
  4438px and track 2 starts at track 1's end; 1ms before the loop the first item is at x=0.1 vs 0 at start,
  same text under the same point (no jump); scrollWidth = viewport.
- Real hover pauses it; real Tab focus pauses it and it resumes on blur; real click goes to /sell.
- Reduced motion (page's own `prefers-reduced-motion` rule forced on): no animation, text reads from the left.
- Chrome's accessibility tree names the link with all three items.

## Next

1. Ship `af218ac` + this file: clean-checkout build, ff-merge to main, push; confirm live / has the ticker
   link to /sell and the new section order.
2. Doubled 128px gap between Coins and Bullion and Active Series (Coins `py-16` + FeaturedSeriesSection
   `py-16`; other gaps 64px). Fix: Coins section `py-16` -> `pt-16` in `coins/app/page.tsx`.
   FeaturedSeriesSection is only used on `/`. Not done: user asked to report it.
3. WCAG 2.2.2 Pause, Stop, Hide (Level A): the ticker moves indefinitely and touch users cannot pause it.
   Option: a "Pause ticker" checkbox outside the link plus `group-has-[:checked]:[animation-play-state:paused]`.
   Needs a design decision from the user.
4. Pre-existing hero clipping at phone widths: hero box `h-[50vh] min-h-[400px] overflow-hidden` is ~406px at
   375x812 but its content is 464px, so the "Shackpack" h1 top and the "Custom build" button bottom are cut
   by ~29px each.
5. Ticker focus ring is the browser default 1px blue outline, faint on gold. Option: `focus-visible:outline-2
   focus-visible:-outline-offset-2 focus-visible:outline-black`.

## Watch

- Calling `pause()`/`play()` on a CSS animation from script detaches it from `animation-play-state`; reload
  before testing hover/focus pause after any Web Animations seeking.
- netlify.toml `[[headers]]` only reaches CDN-served static files; pages/API get headers from next.config.
- HSTS `includeSubDomains; preload` at 2 years is cached by browsers: any HTTP-only subdomain breaks.
- Never test /api/contact under `next start` locally: NODE_ENV=production tries SendGrid (no keys -> 503).
- No NEXT_PUBLIC_ENABLE_* flags in `.env`; prod sets them in Netlify UI.
- Chrome window resize does not take effect (window maximized); measure in a same-origin iframe.
- Local DB holds 5 LOCAL DEV TEST ContactInquiry rows.

## Files

- `coins/components/BuybackTicker.tsx`
- `coins/app/page.tsx`
- `coins/tailwind.config.ts`
- `coins/lib/contact-inquiry.ts`
- `coins/components/FeaturedSeriesSection.tsx`
- `coins/components/NavBar.tsx`
