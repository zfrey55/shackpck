# HANDOFF

**Goal:** Mobile nav menu closes reliably and does not snap shut on hydration, shipped to shackpck.com.

## Done (2026-12-02)

Earlier today, on main: buyback form at /sell (prod migration SELLING, RLS 10/10), security headers via
`next.config.js` (all 5 live, HSTS 63072000), `<details>` mobile menu, BUYING field length limits.

`5c17702` (on main, live): NavBar `<details>` is uncontrolled (ref, no state). Closes on pathname change,
on any link tap inside it, on a tap outside, and on Escape.

`d4dc9f2` (branch `fix/nav-menu-load`): the close-on-navigation effect compares against a ref of the last
pathname, so it no longer runs on mount. Verified with the delayed-JS proxy on a production build: menu
opened at 0.7s stayed open through hydration (8.1s) and 2s after; tapping Sell then loaded /sell closed.
Dev regression at 375px: other-page link, same-page link, logo on /, body tap, Escape (real keypress),
back all close it; button toggles.

Verified (dev and `next start`, flags NEXT_PUBLIC_ENABLE_CHECKOUT/ACCOUNTS=true set per process only):
- tsc 0; lint 0 (4 pre-existing warnings); 8/8 `scripts/test-*.ts` exit 0.
- 375px: closes on link to another page, same-page link, logo on /, body tap, Escape (real keypress), back;
  menu button toggles and icon swaps; scrollWidth 375.
- Pre-hydration (local proxy delaying /_next/static JS 8s): open before hydration -> tap link -> closed on /sell.
- Scripts disabled: opens natively, links full-load.
- 1024 + 1280: 8 links one row, no menu button; cart opens, closes on icon, outside click and X.

## Next

1. Ship `d4dc9f2`: clean-checkout build, ff-merge to main, push; confirm live / HTML has `<details>` with
   8 links and the live layout chunk carries the new NavBar.
2. Nothing else queued for the nav.

## Watch

- netlify.toml `[[headers]]` only reaches CDN-served static files; pages/API get headers from next.config.
  Keep the two lists identical.
- HSTS `includeSubDomains; preload` at 2 years is cached by browsers: any HTTP-only subdomain breaks.
- Closed `<details>` content keeps layout boxes in Chrome; use `checkVisibility()` / `elementFromPoint`.
- Never test /api/contact under `next start` locally: NODE_ENV=production tries SendGrid (no keys -> 503).
- No NEXT_PUBLIC_ENABLE_* flags in `.env`; prod sets them in Netlify UI (accounts on: "Sign In" renders).
- Slow-JS proxy for pre-hydration tests: forward :3001 -> :3000, delay `/_next/static/*.js`; host the test
  iframe on `/robots.txt` so the parent page does not pre-cache the chunks.
- Chrome window resize does not take effect (window maximized); measure in a same-origin iframe.
- Local DB holds 5 LOCAL DEV TEST ContactInquiry rows.

## Files

- `coins/components/NavBar.tsx`
- `coins/components/CartDropdown.tsx`
- `coins/next.config.js`
- `netlify.toml`
