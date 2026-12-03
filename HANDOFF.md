# HANDOFF

**Goal:** Security headers actually reach shackpck.com pages; mobile nav works without JS and closes on navigation.

## Done (2026-12-02)

Buyback form shipped earlier today (`56e3f33` on main; prod migration SELLING applied; RLS 10/10 on).

Branch `fix/security-headers-nav`:

| Commit | What |
|---|---|
| `18f5f6e` | `headers()` in `coins/next.config.js` sends the 5 security headers; netlify.toml comment |
| `c421f49` | NavBar mobile menu is a native `<details>` (links in server HTML, inside `<nav>`), closes on pathname change |
| `d544135` | maxLength on BUYING fields (businessName 200, whatnotHandle 100, target price 200, message 10000) |

- Verified: tsc 0; lint 0 (4 pre-existing warnings, untouched files); 8/8 `scripts/test-*.ts` exit 0.
- `next build && next start`: `/` and `/api/contact` both return X-Frame-Options SAMEORIGIN, nosniff,
  Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy, HSTS max-age=63072000; includeSubDomains; preload.
- Nav 375px (same-origin iframe): menu is a solid #0b1220 overlay with 8 links; icon swaps; menu link, logo,
  and back (menu open or closed) all leave it closed; scripts disabled -> opens natively, links full-load;
  scrollWidth 375 throughout. 1024 + 1280: 8 links in one row, menu hidden.
- /contact Buying packs (dev): businessName stops at 200; full submit POST 200, BUYING row.

## Next

1. Clean-checkout build, ff-merge to main, push (no migration).
2. After deploy: `curl -sI https://shackpck.com/` and `/sell`; every security header must be present and HSTS
   must be `max-age=63072000; includeSubDomains; preload`. If not, report; do not attempt another fix.

## Watch

- netlify.toml `[[headers]]` only reaches CDN-served static files; pages/API get headers from next.config.
  Keep the two lists identical.
- HSTS `includeSubDomains; preload` at 2 years is cached by browsers: any HTTP-only subdomain breaks.
- Closed `<details>` content keeps layout boxes in Chrome; use `checkVisibility()` / `elementFromPoint`,
  not getBoundingClientRect, to test whether the menu is shown.
- Never test /api/contact under `next start` locally: NODE_ENV=production tries SendGrid (no keys in .env -> 503).
- Chrome window resize does not take effect (window maximized); measure in a same-origin iframe.
- Local DB holds 5 LOCAL DEV TEST ContactInquiry rows.

## Files

- `coins/next.config.js`
- `netlify.toml`
- `coins/components/NavBar.tsx`
- `coins/components/contact/AboutStep.tsx`
- `coins/components/contact/PreferencesStep.tsx`
- `coins/app/api/contact/route.ts`
