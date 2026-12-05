import type { TickerSeries } from './backtest';

export interface LumpSumVsDcaInput {
  totalAmount: number;
  dcaMonths: number;         // e.g. 6, 12, 24, 36 months to deploy capital
  holdingMonths: number;     // evaluation horizon >= dcaMonths (e.g. 12, 24, 36, 60)
  cashAnnualYield: number;   // annual yield earned by undeployed DCA cash (e.g. 0.04 for T-Bills/HYSA)
}

export interface RollingComparisonWindow {
  startDate: string;
  endDate: string;
  lumpSumFinal: number;
  dcaFinal: number;
  diffUsd: number;           // lumpSumFinal - dcaFinal
  diffPct: number;           // (lumpSumFinal / dcaFinal) - 1
  lumpSumWon: boolean;
}

export interface LumpSumVsDcaResult {
  symbol: string;
  windowsEvaluated: number;
  lumpSumWins: number;
  dcaWins: number;
  lumpSumWinRate: number;    // 0..1
  avgOutperformanceUsd: number;
  medianOutperformanceUsd: number;
  avgOutperformancePct: number;
  medianOutperformancePct: number;
  bestLumpSumWindow: RollingComparisonWindow;
  bestDcaWindow: RollingComparisonWindow;
  windows: RollingComparisonWindow[];
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

/**
 * Evaluates EVERY historical rolling entry month for Lump Sum vs. Dollar-Cost Averaging (DCA),
 * accurately crediting uninvested DCA cash with an optional monthly T-Bill / HYSA yield.
 */
export function runLumpSumVsDca(
  series: TickerSeries,
  input: LumpSumVsDcaInput,
): LumpSumVsDcaResult {
  const totalAmount = Math.max(100, input.totalAmount);
  const dcaMonths = Math.max(2, Math.min(60, Math.round(input.dcaMonths)));
  const holdingMonths = Math.max(dcaMonths, Math.min(120, Math.round(input.holdingMonths)));
  const cashMonthlyFactor = Math.pow(Math.max(0, 1 + input.cashAnnualYield), 1 / 12);

  const n = series.dates.length;
  if (n <= holdingMonths) {
    throw new Error(
      `Not enough historical months in ${series.symbol} (${n}) for a ${holdingMonths}-month horizon.`,
    );
  }

  const windows: RollingComparisonWindow[] = [];
  const tranche = totalAmount / dcaMonths;

  for (let start = 0; start + holdingMonths < n; start++) {
    const end = start + holdingMonths;
    const startPrice = series.adjClose[start];
    const endPrice = series.adjClose[end];

    // 1. Lump Sum: invests 100% on day 0
    const lumpSumFinal = totalAmount * (endPrice / startPrice);

    // 2. DCA: deploys equal tranches over dcaMonths; remaining cash earns cashAnnualYield
    let shares = tranche / startPrice;
    let remainingCash = totalAmount - tranche;

    for (let step = 1; step < dcaMonths; step++) {
      // Cash earns one month of yield before next deployment
      remainingCash *= cashMonthlyFactor;
      const buyAmount =
        step === dcaMonths - 1 ? remainingCash : Math.min(remainingCash, tranche);
      const price = series.adjClose[start + step];
      shares += buyAmount / price;
      remainingCash -= buyAmount;
    }

    // Any residual cash left after dcaMonths (should be ~0, kept for numerical safety)
    if (remainingCash > 0) {
      remainingCash *= Math.pow(cashMonthlyFactor, holdingMonths - dcaMonths + 1);
    }

    const dcaFinal = shares * endPrice + remainingCash;
    const diffUsd = lumpSumFinal - dcaFinal;
    const diffPct = dcaFinal > 0 ? lumpSumFinal / dcaFinal - 1 : 0;

    windows.push({
      startDate: series.dates[start],
      endDate: series.dates[end],
      lumpSumFinal,
      dcaFinal,
      diffUsd,
      diffPct,
      lumpSumWon: diffUsd >= 0,
    });
  }

  let lumpSumWins = 0;
  let sumDiffUsd = 0;
  let sumDiffPct = 0;
  let bestLumpSumWindow = windows[0];
  let bestDcaWindow = windows[0];

  for (const w of windows) {
    if (w.lumpSumWon) lumpSumWins++;
    sumDiffUsd += w.diffUsd;
    sumDiffPct += w.diffPct;
    if (w.diffPct > bestLumpSumWindow.diffPct) bestLumpSumWindow = w;
    if (w.diffPct < bestDcaWindow.diffPct) bestDcaWindow = w;
  }

  const count = windows.length;
  return {
    symbol: series.symbol,
    windowsEvaluated: count,
    lumpSumWins,
    dcaWins: count - lumpSumWins,
    lumpSumWinRate: count > 0 ? lumpSumWins / count : 0,
    avgOutperformanceUsd: count > 0 ? sumDiffUsd / count : 0,
    medianOutperformanceUsd: median(windows.map((w) => w.diffUsd)),
    avgOutperformancePct: count > 0 ? sumDiffPct / count : 0,
    medianOutperformancePct: median(windows.map((w) => w.diffPct)),
    bestLumpSumWindow,
    bestDcaWindow,
    windows,
  };
}
