'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Routes where the site-wide buyback ticker is NOT shown:
 *   /sell      the ticker only links here, so it would point at the page you are on
 *   /redeem    a buyer redeeming a card is not here to sell
 *   /checkout  nothing should pull a buyer off the payment page
 *   /admin     staff screens
 */
const HIDDEN_PREFIXES = ['/sell', '/redeem', '/checkout', '/admin'] as const;

/**
 * Shows its children (the ticker) on every route except the ones above. The
 * ticker itself is passed in as children so it stays a server component.
 */
export function TickerGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '';
  const hidden = HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  return hidden ? null : <>{children}</>;
}
