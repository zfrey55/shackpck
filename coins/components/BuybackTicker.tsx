import Link from 'next/link';
import { PauseIcon, PlayIcon } from '@heroicons/react/16/solid';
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
 * Scrolling "we buy coins" strip. The moving part is one link to /sell.
 *
 * Pure CSS, no client JavaScript. It pauses on hover and on keyboard focus,
 * and stands still for visitors who ask their device for reduced motion.
 * Screen readers get the items once (the sr-only span) instead of the
 * repeated tracks.
 *
 * The pause control is a visually hidden checkbox with a visible label, so
 * touch users (who cannot hover) can stop the motion too. The checkbox must
 * stay BEFORE the link and the label in the DOM: both react to it through
 * Tailwind's `peer-checked`, which only reaches later siblings.
 */
export function BuybackTicker() {
  return (
    <aside aria-label="Sell your coins" className="flex bg-gold text-sm font-semibold uppercase tracking-wide text-black">
      {/* motion-reduce:hidden: nothing moves then, and an sr-only checkbox would be an invisible tab stop.
          autoComplete off: stops Firefox restoring a paused state on reload or back. */}
      <input id="buyback-ticker-pause" type="checkbox" autoComplete="off" className="peer sr-only motion-reduce:hidden" />
      <Link
        href="/sell"
        className="group flex min-w-0 flex-1 overflow-hidden py-2 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black peer-checked:[&>div]:[animation-play-state:paused]"
      >
        {/* Built from the same items the tracks show, so the accessible name always contains the visible text. */}
        <span className="sr-only">{BUYBACK_TICKER_ITEMS.join('. ')}.</span>
        <Track hidden />
        <Track hidden />
      </Link>
      <label
        htmlFor="buyback-ticker-pause"
        className="flex shrink-0 cursor-pointer items-center border-l border-black/20 px-3 hover:bg-black/10 motion-reduce:hidden peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-black peer-checked:[&>.icon-pause]:hidden peer-checked:[&>.icon-play]:block"
      >
        <span className="sr-only">Pause ticker</span>
        <PauseIcon className="icon-pause h-4 w-4" aria-hidden="true" />
        <PlayIcon className="icon-play hidden h-4 w-4" aria-hidden="true" />
      </label>
    </aside>
  );
}
