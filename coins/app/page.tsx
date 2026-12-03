'use client';

import Link from 'next/link';
import Image from 'next/image';
import { RepackCard } from '@/components/RepackCard';
import { FeaturedSeriesSection } from '@/components/FeaturedSeriesSection';
import { BuybackTicker } from '@/components/BuybackTicker';
import { getHomeFeaturedPacks } from '@/lib/repack-catalog';
import { CARD_REPACK_CATALOG } from '@/lib/card-repack-catalog';
import { BUYBACK_HEADLINE, BUYBACK_PITCH } from '@/lib/contact-inquiry';

export default function HomePage() {
  return (
    <main>
      <BuybackTicker />
      {/* Hero Banner Section - American Silver Eagles, Gold Eagles, Morgan Dollars */}
      <section className="relative">
        {/*
          min-height, not height: the box is at least max(50vh, 400px) and grows
          with its content, so nothing clips on narrow or zoomed-in screens.
          The content is in normal flow for that reason; only the image and the
          overlay are absolutely positioned.
        */}
        <div className="relative flex min-h-[max(50vh,400px)] w-full items-center justify-center overflow-hidden py-10">
          {/* Updated to show Morgan Dollars, American Silver Eagles, and Gold Eagles */}
          <Image
            src="https://images.unsplash.com/photo-1610375461246-83df859d849d?q=80&w=2400&auto=format&fit=crop"
            alt="American Silver Eagles, Gold Eagles, and Morgan Dollars"
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
          {/* Dark overlay for text readability */}
          <div className="absolute inset-0 bg-black/40" />
          
          {/* Hero content */}
          <div className="container relative text-center">
            <div className="mx-auto max-w-4xl">
              <h1 className="text-5xl font-bold tracking-tight sm:text-6xl text-white drop-shadow-lg">
                Shackpack
              </h1>
              <p className="mt-4 text-2xl text-white/90 drop-shadow-md">
                Premium Coin, Bullion and Card Repacks
              </p>
              <p className="mt-4 text-lg text-white/80 max-w-2xl mx-auto">
                Coins and bullion, sports cards and Pokemon cards — every series backed by a published checklist. Contents vary by series.
              </p>
              <div className="mt-8 flex flex-wrap gap-3 justify-center">
                <Link
                  href="/repacks?brand=shackpack"
                  className="rounded-md bg-gold px-5 py-3 font-semibold text-black hover:opacity-90 transition-opacity"
                >
                  Coins and Bullion
                </Link>
                <Link
                  href="/repacks?brand=shackpack&line=sports"
                  className="rounded-md bg-gold/90 px-5 py-3 font-semibold text-black hover:opacity-90 transition-opacity"
                >
                  Sports Cards
                </Link>
                <Link
                  href="/repacks?line=pokemon"
                  className="rounded-md bg-gold/90 px-5 py-3 font-semibold text-black hover:opacity-90 transition-opacity"
                >
                  Pokemon Cards
                </Link>
                <Link 
                  href="/checklist" 
                  className="rounded-md border-2 border-white px-5 py-3 font-semibold text-white hover:bg-white/10 transition-colors"
                >
                  View Checklists
                </Link>
                <Link
                  href="/build"
                  className="rounded-md border-2 border-gold/80 px-5 py-3 font-semibold text-gold hover:bg-gold/10 transition-colors"
                >
                  Custom build
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Buyback band: links to the /sell request form */}
      <section className="container pt-16">
        <div className="rounded-xl border border-gold/30 bg-gold/5 px-6 py-10 text-center">
          <h2 className="text-3xl font-semibold">{BUYBACK_HEADLINE}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-lg text-slate-300">{BUYBACK_PITCH}</p>
          <Link
            href="/sell"
            className="mt-6 inline-block rounded-md bg-gold px-6 py-3 font-semibold text-black hover:opacity-90 transition-opacity"
          >
            Sell your coins
          </Link>
        </div>
      </section>

      {/* Coins and Bullion — featured (unchanged catalog). pt only: the series section below brings its own top padding. */}
      <section className="container pt-16">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-semibold">Coins and Bullion</h2>
          <p className="mt-3 text-lg text-slate-400">
            Featured certified coin and bullion repacks
          </p>
        </div>
        
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {getHomeFeaturedPacks().map((pack) => (
            <RepackCard 
              key={pack.id}
              id={pack.id}
              name={pack.name}
              description={pack.description}
              image={pack.image}
              coinCount={pack.coinCount}
              category={pack.category}
              brand={pack.brand}
            />
          ))}
        </div>

        <div className="text-center mt-12">
          <Link
            href="/repacks?brand=shackpack"
            className="inline-flex items-center gap-2 text-gold hover:underline font-medium"
          >
            View all coin and bullion repacks
            <span>→</span>
          </Link>
        </div>
      </section>

      {/* Featured Series Section */}
      <FeaturedSeriesSection />

      {/* Sports Cards */}
      <section className="container pb-16 pt-0">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-semibold">Sports Cards</h2>
          <p className="mt-3 text-lg text-slate-400">
            Featured sports card repacks — every series backed by a published checklist
          </p>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {/*
            ShackPack card products only. This section has no brand header, so
            an unfiltered map would show a customer's products (e.g. Vault Room
            Breaks) as though they were ours. Per-brand browsing lives on
            /repacks, which renders its own brand tabs.
          */}
          {CARD_REPACK_CATALOG.filter((pack) => pack.brand === 'shackpack').map((pack) => (
            <RepackCard
              key={pack.id}
              id={pack.id}
              name={pack.name}
              description={pack.description}
              image={pack.image}
              coinCount={pack.coinCount}
              category={pack.category}
              brand={pack.brand}
              usePlaceholder={pack.usePlaceholder}
            />
          ))}
        </div>
        <div className="text-center mt-12">
          <Link
            href="/repacks?brand=shackpack&line=sports"
            className="inline-flex items-center gap-2 text-gold hover:underline font-medium"
          >
            View all sports card repacks
            <span>→</span>
          </Link>
        </div>
      </section>

      {/* Info Section */}
      <section className="bg-slate-900/40 py-16">
        <div className="container">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-semibold">Why Choose Shackpack?</h2>
          </div>
          
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 max-w-5xl mx-auto">
            <div className="text-center">
              <div className="text-5xl mb-4">🔍</div>
              <h3 className="font-semibold text-xl text-gold mb-2">Expert Curation</h3>
              <p className="text-slate-400">
                Each pack is assembled by experienced specialists
              </p>
            </div>
            <div className="text-center">
              <div className="text-5xl mb-4">🎯</div>
              <h3 className="font-semibold text-xl text-gold mb-2">Quality Guaranteed</h3>
              <p className="text-slate-400">
                Every item is verified for authenticity and condition before being added to our packs
              </p>
            </div>
            <div className="text-center">
              <div className="text-5xl mb-4">📋</div>
              <h3 className="font-semibold text-xl text-gold mb-2">Published Checklists</h3>
              <p className="text-slate-400">
                Every ShackPack is a professionally sealed product with a fully published checklist. Know what&apos;s possible before you buy — then open and see what you get.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
