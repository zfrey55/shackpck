/**
 * Series that carry a redemption card.
 *
 * ShackHQ's checklist payload has no redemption field, so the site marks these
 * series itself. An entry is matched on the EXACT caseId from getDailyChecklist;
 * the id is identity and is never parsed.
 *
 * FROZEN once published, like the series archives: an entry records what was
 * sealed and promised. Append new series at the top; never edit one to read
 * better. If ShackHQ grows a redemption field, this file goes away.
 *
 * No dollar value belongs here.
 */

export type RedemptionSeries = {
  /** Exact caseId of the series in ShackHQ. */
  caseId: string;
  /** How the series is named on the printed card. */
  seriesLabel: string;
  /**
   * The coin sealed in the same pack as the redemption card, exactly as the
   * checklist lists it. Used to find the line the redemption note sits on.
   */
  packCoin: { coinType: string; year: string; grade: string; gradingCompany: string };
  /** What the card redeems for: year, type, weight, grade. */
  redemptionFor: string;
  /** ISO date the series was finalized; item counts do not change after it. */
  finalizedOn: string;
  /** ISO date the redemption expires, as printed on the card. */
  expiresOn: string;
};

export const REDEMPTION_SERIES: readonly RedemptionSeries[] = [
  {
    caseId: 'the og_20261230_001',
    seriesLabel: 'The OG Series #1 (12/30/2026)',
    packCoin: { coinType: '1C', year: '2025', grade: 'MS67RD', gradingCompany: 'ICG' },
    redemptionFor:
      '2014 George T. Morgan $100 Union (1876 proposed design, private issue), 5 oz pure gold, NGC Ultra Cameo Gem Proof',
    finalizedOn: '2026-12-30',
    expiresOn: '2027-12-31',
  },
];

export function redemptionForCase(caseId: string): RedemptionSeries | undefined {
  return REDEMPTION_SERIES.find((s) => s.caseId === caseId);
}

/** Index of the redemption pack's coin in a case's coin list, or -1 if the list no longer has it. */
export function redemptionCoinIndex(
  series: RedemptionSeries,
  coins: readonly { coinType: string; year: string; grade: string; gradingCompany: string }[]
): number {
  const p = series.packCoin;
  return coins.findIndex(
    (c) => c.coinType === p.coinType && c.year === p.year && c.grade === p.grade && c.gradingCompany === p.gradingCompany
  );
}
