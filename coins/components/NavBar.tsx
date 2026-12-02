"use client";
import { useState } from 'react';
import Link from 'next/link';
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
  { href: '/policy', label: 'Policy' },
  { href: '/sell', label: 'Sell' },
  { href: '/contact', label: 'Contact' },
] as const;

/**
 * Below lg the page links collapse into a menu button: eight links in one row
 * are wider than a phone and made every page scroll sideways. Cart and account
 * stay in the top row at every width.
 */
export function NavBar() {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);

  return (
    <header className="border-b border-slate-800/70">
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

          <button
            type="button"
            className="rounded-md p-2 text-slate-200 hover:text-gold lg:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
          </button>
        </nav>
      </div>

      {open && (
        <div id="mobile-nav" className="border-t border-slate-800/70 lg:hidden">
          <div className="container flex flex-col py-2">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="py-3 text-base hover:text-gold"
                onClick={() => setOpen(false)}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
