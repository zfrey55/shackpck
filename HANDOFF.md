# HANDOFF

**Goal:** The home hero grows with its content so it never clips on narrow or zoomed-in screens; shipped.

## Done (2026-12-02)

Earlier today, on main and live: buyback form at /sell (prod migration SELLING, RLS 10/10), security
headers via `next.config.js`, `<details>` mobile menu, field limits, buyback ticker and band, ticker pause
control (`9f28693`).

`0992d84` (branch `fix/hero-grow`), `coins/app/page.tsx`:
- Hero box is now `relative flex min-h-[max(50vh,400px)] w-full items-center justify-center overflow-hidden
  py-10`. The content is in normal flow (`container relative text-center`, inner `mx-auto max-w-4xl`). Only
  the image and the overlay are absolutely positioned.

Verified (dev, same-origin iframes):
- tsc 0, lint 0 (4 pre-existing warnings), all 8 `scripts/test-*.ts` exit 0.
- Hero height / content height: 320 = 664 / 584, 375×812 = 544 / 464, 1280×800 = 400 / 264.
  - The heading and all 5 buttons are inside the box at every width.
  - Padding is 40/40 on phones. At 1280 the content is centred, 68/68 vertically and 192/192 horizontally.
- At every width the image and the overlay cover the box exactly (0 offset, 0 size difference).
- The ticker sits flush on the hero (0px). Hero to band: 0 between the sections plus the band's 64px
  `pt-16`, unchanged.
- No sideways scroll: scrollWidth is 320 at 320 and 375 at 375.

## Next

1. **160px (200% zoom of 320) still clips horizontally.** Report only, not fixed.
   - The h1 "Shackpack" at `text-5xl` (48px) needs 236px but has 128px, so the hero's `overflow-hidden`
     cuts it at "Shackp".
   - The header also overflows (scrollWidth 248, menu button at x 249), so the mobile menu is off-screen.
   - Possible fixes: `text-4xl` below a small breakpoint, or `break-words`. For the header, shrink the gap or
     the logo below about 250px.
2. Optional: `role="switch"` on the ticker pause checkbox.

## Watch

- 375 hero went from 520 to 544: the old `min-h-[520px]` phone override was dropped, so the height now comes
  from content plus `py-10`.
- The pause checkbox must stay BEFORE the link and label in the DOM (`peer-*` only reaches later siblings).
- netlify.toml `[[headers]]` only reaches CDN-served static files. Pages and API get headers from
  next.config.
- Never test /api/contact under `next start` locally: NODE_ENV=production tries SendGrid (no keys, so 503).
- No NEXT_PUBLIC_ENABLE_* flags in `.env`; prod sets them in the Netlify UI.
- Chrome window resize does not take effect; measure in a same-origin iframe.
- The local DB holds 5 LOCAL DEV TEST ContactInquiry rows.

## Files

- `coins/app/page.tsx`
- `coins/components/BuybackTicker.tsx`
- `coins/components/NavBar.tsx` (160px overflow)
- `coins/tailwind.config.ts`
