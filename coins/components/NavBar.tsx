"use client";
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { Bars3Icon, UserIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { CartDropdown } from './CartDropdown';
import { isAccountsEnabled, isCheckoutEnabled } from '@/lib/feature-flags';

/** One list for both layouts, so the desktop row and the mobile menu cannot drift. */
const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/repacks', label: 'Packs' },
  { href: '/build', label: 'Build' },
  { href: '/series', label: 'Series' },
  { href: '/checklist', label: 'Checklists' },
  { href: '/redeem', label: 'Redeem' },
  { href: '/policy', label: 'Policy' },
  { href: '/sell', label: 'Sell' },
  { href: '/contact', label: 'Contact' },
] as const;

/**
 * Below lg the page links collapse into a menu button: nine links in one row
 * are wider than a phone and made every page scroll sideways. Cart and account
 * stay in the top row at every width.
 *
 * The menu is a native <details>, so it opens before the page's JavaScript has
 * loaded and its links are in the server HTML, inside the <nav> landmark.
 *
 * It is deliberately uncontrolled. React state could disagree with the element
 * (a menu opened before hydration was open in the DOM and closed in state, so
 * "close on navigation" did nothing). The element is the only source of truth
 * and React just closes it: on navigation, on any link tap, on a tap outside,
 * and on Escape.
 */
export function NavBar() {
  const { data: session } = useSession();
  const menuRef = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();

  // Close on any navigation: menu link, logo, back/forward, account, cart.
  // Only when the path actually changes: effects also run once on mount, and
  // closing then snapped shut a menu the visitor opened before hydration.
  const lastPathname = useRef(pathname);
  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    if (menuRef.current) menuRef.current.open = false;
  }, [pathname]);

  // Close on a tap outside, on any link inside (covers a link to the current
  // page, where the pathname does not change), and on Escape.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const menu = menuRef.current;
      if (!menu?.open || !(e.target instanceof Element)) return;
      if (!menu.contains(e.target) || e.target.closest('a')) menu.open = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menuRef.current) menuRef.current.open = false;
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <header className="relative border-b border-slate-800/70">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="text-lg font-semibold">Shackpack</Link>

        <nav className="flex items-center gap-4 lg:gap-6">
          <div className="hidden items-center gap-6 lg:flex">
            {NAV_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-gold">{l.label}</Link>
            ))}
          </div>

          {isCheckoutEnabled() && <CartDropdown />}

          {isAccountsEnabled() && (
            session ? (
              <div className="flex items-center gap-4">
                <Link href="/account" className="hover:text-gold flex items-center gap-1">
                  <UserIcon className="w-5 h-5" />
                  <span className="hidden sm:inline">Account</span>
                </Link>
                <button
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="text-slate-400 hover:text-gold text-sm"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link href="/auth/signin" className="hover:text-gold">
                Sign In
              </Link>
            )
          )}

          <details ref={menuRef} className="group lg:hidden">
            <summary
              className="cursor-pointer list-none rounded-md p-2 text-slate-200 hover:text-gold [&::-webkit-details-marker]:hidden"
              aria-label="Menu"
            >
              <Bars3Icon className="h-6 w-6 group-open:hidden" />
              <XMarkIcon className="hidden h-6 w-6 group-open:block" />
            </summary>
            <div className="absolute inset-x-0 top-16 z-40 border-y border-slate-800/70 bg-charcoal">
              <div className="container flex flex-col py-2">
                {NAV_LINKS.map((l) => (
                  <Link key={l.href} href={l.href} className="py-3 text-base hover:text-gold">
                    {l.label}
                  </Link>
                ))}
              </div>
            </div>
          </details>
        </nav>
      </div>
    </header>
  );
}
