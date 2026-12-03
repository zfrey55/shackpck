# HANDOFF

**Goal:** Home buyback ticker is pausable by everyone, the hero fits phones, and section gaps are even; shipped.

## Done (2026-12-02)

Earlier today, on main and live: buyback form at /sell (prod migration SELLING, RLS 10/10), security
headers via `next.config.js`, `<details>` mobile menu, BUYING field limits, buyback ticker + band (`af218ac`).

`9f28693` (branch `fix/home-ticker-polish`):
- `BuybackTicker.tsx`: CSS-only pause control (sr-only checkbox before the link, visible `<label>` with
  Pause/Play icons after it, wired with `peer-checked`); black 2px focus outlines on the link and the label.
  From the architect review: the checkbox gets `motion-reduce:hidden` (it was an invisible tab stop under
  reduced motion) and `autoComplete="off"` (Firefox restores checkbox state on reload/back).
- `page.tsx`: hero `min-h-[520px]` below sm (`sm:min-h-[400px]`); Coins section `py-16` -> `pt-16`.

Verified (dev, flags NEXT_PUBLIC_ENABLE_CHECKOUT/ACCOUNTS=true per process only; real mouse/keyboard input):
- tsc 0; lint 0 (4 pre-existing warnings); 8/8 `scripts/test-*.ts` exit 0 (before and after the review fixes).
- Pause button at the right end of the strip (375: x 334-375; 1280: x 1239-1280; full 36px height).
  Click pauses + swaps to play icon, second click resumes; does not navigate. Text click -> /sell.
  Hover and keyboard focus pause it. Tab order: pause checkbox, then ticker link, both 2px black outline.
  Space toggles. Checkbox name "Pause ticker" (single `<label for>`, icons aria-hidden). scrollWidth = viewport.
- Reduced motion forced: ticker still, pause button display:none, Tab skips the checkbox and lands on the link.
- Hero: 375x812 hero 520 / content 464, h1 and all 5 buttons inside. 1280x800 unchanged at 400.
- Gaps: every section gap 64px, loading (server HTML) and loaded, 375 and 1280.

## Next

1. Ship `9f28693` + this file: clean-checkout build, ff-merge to main, push; confirm live / HTML has the
   pause checkbox and the ticker link.
2. **320px hero still clips** (hero 520, content 584: h1 top and "Custom build" bottom cut 32px each; 320 is
   the WCAG 1.4.10 reflow width). Reviewer's fix: put the hero content in flow so the box grows with it:
   box `relative flex min-h-[max(50vh,400px)] w-full items-center justify-center overflow-hidden`, content
   `container relative py-10 text-center` (drop `absolute inset-0 ...`); keep desktop at 400 (`sm:py-0` if
   needed). Not done: user asked to report 320 only.
3. Optional: `role="switch"` on the pause checkbox ("Pause ticker, switch, on").

## Watch

- The pause checkbox must stay BEFORE the link and label in the DOM (`peer-*` only reaches later siblings).
- Calling `pause()`/`play()` on a CSS animation from script detaches it from `animation-play-state`.
- netlify.toml `[[headers]]` only reaches CDN-served static files; pages/API get headers from next.config.
- HSTS `includeSubDomains; preload` at 2 years is cached by browsers: any HTTP-only subdomain breaks.
- Never test /api/contact under `next start` locally: NODE_ENV=production tries SendGrid (no keys -> 503).
- No NEXT_PUBLIC_ENABLE_* flags in `.env`; prod sets them in Netlify UI.
- Chrome window resize does not take effect (window maximized); measure in a same-origin iframe.
- Local DB holds 5 LOCAL DEV TEST ContactInquiry rows.

## Files

- `coins/components/BuybackTicker.tsx`
- `coins/app/page.tsx`
- `coins/components/FeaturedSeriesSection.tsx`
- `coins/tailwind.config.ts`
- `coins/lib/contact-inquiry.ts`
