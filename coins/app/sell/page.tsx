import type { Metadata } from 'next';
import { BuybackForm } from '@/components/sell/BuybackForm';
import { BUYBACK_HEADLINE, BUYBACK_PITCH } from '@/lib/contact-inquiry';

export const metadata: Metadata = {
  title: 'Sell Your Coins and Bullion | ShackPack',
  description:
    'ShackPack buys coins and bullion. Describe what you have, leave a phone number, and our team will review it and reach out with an offer.',
  alternates: { canonical: '/sell' },
};

/** Buyback request page. Server component; only the form is a client tree. */
export default function SellPage() {
  return (
    <main className="container py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold">{BUYBACK_HEADLINE}</h1>
        <p className="mt-4 text-slate-300">{BUYBACK_PITCH}</p>
        <BuybackForm />
      </div>
    </main>
  );
}
