import Link from 'next/link';
import { BUYBACK_TICKER_ITEMS } from '@/lib/contact-inquiry';

/** Enough repeats that one track is wider than any screen, so the loop never shows a gap. */
const REPEATS = 6;

function Track({ hidden }: { hidden?: boolean }) {
  return (
    <div
      aria-hidden={hidden || undefined}
      className="flex shrink-0 animate-ticker items-center group-hover:[animation-play-state:paused] group-focus-visible:[animation-play-state:paused] motion-reduce:animate-none"
    >
      {Array.from({ length: REPEATS }, (_, r) =>
        BUYBACK_TICKER_ITEMS.map((item) => (
          <span key={`${r}-${item}`} className="flex items-center whitespace-nowrap">
            <span className="px-4">{item}</span>
            <span className="text-black/50">◆</span>
          </span>
        ))
      )}
    </div>
  );
}

/**
 * Scrolling "we buy coins" strip. The whole strip is one link to /sell.
 *
 * Pure CSS, no client JavaScript. It pauses on hover and on keyboard focus,
 * and stands still for visitors who ask their device for reduced motion.
 * Screen readers get the items once (the sr-only span) instead of the
 * repeated tracks.
 */
export function BuybackTicker() {
  return (
    <Link
      href="/sell"
      className="group flex overflow-hidden bg-gold py-2 text-sm font-semibold uppercase tracking-wide text-black"
    >
      {/* Built from the same items the tracks show, so the accessible name always contains the visible text. */}
      <span className="sr-only">{BUYBACK_TICKER_ITEMS.join('. ')}.</span>
      <Track hidden />
      <Track hidden />
    </Link>
  );
}
