import type { Metadata } from 'next';
import { RedemptionForm } from '@/components/redeem/RedemptionForm';
import {
  REDEMPTION_CONTACT_EMAIL,
  REDEMPTION_HEADLINE,
  REDEMPTION_PITCH,
  REDEMPTION_STEPS,
  REDEMPTION_TERMS,
  formatIsoDateUs,
} from '@/lib/redemption';
import { REDEMPTION_SERIES } from '@/lib/redemption-series';

export const metadata: Metadata = {
  title: 'Redeem Your Card | ShackPack',
  description:
    'Pulled a ShackPack redemption card? Send us your code and Whatnot order number and our team will verify and fulfill your redemption.',
  alternates: { canonical: '/redeem' },
};

/** Redemption request page. Server component; only the form is a client tree. */
export default function RedeemPage() {
  return (
    <main className="container py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold">{REDEMPTION_HEADLINE}</h1>
        <p className="mt-4 text-slate-300">{REDEMPTION_PITCH}</p>

        <section aria-labelledby="how-to-redeem" className="mt-8">
          <h2 id="how-to-redeem" className="text-xl font-semibold">How to redeem</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-slate-300">
            {REDEMPTION_STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-slate-400">
            Prefer email? Write to{' '}
            <a href={`mailto:${REDEMPTION_CONTACT_EMAIL}`} className="text-gold hover:underline">
              {REDEMPTION_CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>

        <RedemptionForm />

        <section id="terms" aria-labelledby="redemption-terms" className="mt-12 border-t border-slate-800 pt-8">
          <h2 id="redemption-terms" className="text-xl font-semibold">Redemption terms</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-300">
            {REDEMPTION_TERMS.map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ul>
          <h3 className="mt-6 text-sm font-semibold text-slate-200">Expiry by series</h3>
          <ul className="mt-2 space-y-1 text-sm text-slate-300">
            {REDEMPTION_SERIES.map((s) => (
              <li key={s.caseId}>
                {s.seriesLabel}: expires {formatIsoDateUs(s.expiresOn)}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
