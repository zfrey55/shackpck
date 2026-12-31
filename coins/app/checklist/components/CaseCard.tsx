import { memo } from "react";
import Link from "next/link";
import type { CaseData } from "../types";
import {
  getChecklistCaseLongDescription,
  getChecklistCaseShortLabel,
} from "@/lib/checklist-case-labels";
import { formatIsoDateUs } from "@/lib/redemption";
import { redemptionCoinIndex, redemptionForCase } from "@/lib/redemption-series";

interface CaseCardProps {
  caseData: CaseData;
  /**
   * Fallback 1-based index among series of this type on the selected date
   * (after the stable caseId sort). Used only when the inventory API omits
   * `seriesNumber` on the case.
   */
  seriesOrdinal: number;
}

export const CaseCard = memo(function CaseCard({
  caseData,
  seriesOrdinal,
}: CaseCardProps) {
  // Prefer the inventory API's own series number. `??` falls back only on
  // null/undefined, so a legitimate 0 is preserved and we never render
  // "Series #undefined".
  const seriesNumber = caseData.seriesNumber ?? seriesOrdinal;
  const title = `${getChecklistCaseShortLabel(caseData.caseType)} Series #${seriesNumber}`;
  const subtitle = getChecklistCaseLongDescription(caseData.caseType);
  // Redemption series only (lib/redemption-series.ts). Every other case
  // renders exactly as before.
  const redemption = redemptionForCase(caseData.caseId);
  const redemptionIndex = redemption ? redemptionCoinIndex(redemption, caseData.coins) : -1;

  return (
    <div className="bg-slate-900/40 rounded-lg shadow-lg border border-slate-700 p-6">
      {/* Case Header */}
      <div className="mb-4 pb-4 border-b border-slate-700">
        <h2 className="text-2xl font-bold text-gold mb-1">
          📦 {title}
        </h2>
        <p className="text-slate-300">
          {subtitle}
        </p>
        {redemption && (
          <div data-redemption-note className="mt-4 rounded border border-gold/40 bg-gold/10 p-3 text-sm text-slate-200">
            <p>
              <span className="font-semibold text-gold">Redemption series.</span> One pack in this series
              includes a redemption card for: {redemption.redemptionFor}.
            </p>
            <p className="mt-1">
              As of {formatIsoDateUs(redemption.finalizedOn)}, this series is finalized and item counts will
              not change.
            </p>
            <p className="mt-1">
              <Link href="/redeem" className="text-gold underline">How to redeem and terms</Link>
            </p>
          </div>
        )}
      </div>

      {/* Coins List */}
      <div>
        <h3 className="font-semibold text-lg mb-3 text-slate-200">
          Contents ({caseData.totalCoins} coins):
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {/*
            The API returns coins already in value order, most valuable first,
            so we render the array as-is and never sort it. `position` is a
            slot/scan number, not a value rank — it is unique within a case, so
            we use it as the React key, but it is never displayed. The visible
            number is the render index, which keeps the list reading 1..N.
          */}
          {caseData.coins.map((coin, i) => (
            <div
              key={coin.position}
              className="flex items-start p-3 bg-slate-800/50 rounded border border-slate-700"
            >
              <span className="font-bold text-gold mr-2 min-w-[24px]">
                {i + 1}.
              </span>
              <div className="flex-1">
                <div className="font-medium text-slate-200">{coin.coinType}</div>
                <div className="text-sm text-slate-400">
                  {coin.year} • {coin.grade} • {coin.gradingCompany}
                </div>
                {coin.weight && (
                  <div className="text-xs text-gold mt-1">
                    {coin.weight}
                  </div>
                )}
                {redemption && i === redemptionIndex && (
                  <div data-redemption-line className="text-xs text-gold mt-1">
                    Includes redemption for: {redemption.redemptionFor}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

