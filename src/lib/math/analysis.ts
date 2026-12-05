import { alignTickerSeries, type BacktestPoint, type TickerSeries } from './backtest';

export interface CorrelationMatrix {
  symbols: string[];
  matrix: number[][]; // matrix[i][j] in [-1, 1]
  monthsUsed: number;
}

export interface CrisisRegimeDefinition {
  id: string;
  start: string; // YYYY-MM
  end: string;   // YYYY-MM
  labelEn: string;
  labelEs: string;
}

export interface CrisisStressResult {
  id: string;
  start: string;
  end: string;
  labelEn: string;
  labelEs: string;
  portfolioReturn: number;
  benchmarkReturn: number | null;
  portfolioMaxDd: number;
  outperformance: number | null;
}

export const HISTORICAL_CRISES: readonly CrisisRegimeDefinition[] = [
  {
    id: 'dotcom',
    start: '2000-03',
    end: '2002-09',
    labelEn: 'Dot-Com Bust',
    labelEs: 'Burbuja Dot-Com',
  },
  {
    id: 'gfc-2008',
    start: '2007-10',
    end: '2009-02',
    labelEn: '2008 Financial Crisis',
    labelEs: 'Crisis Financiera 2008',
  },
  {
    id: 'covid-2020',
    start: '2020-01',
    end: '2020-03',
    labelEn: 'COVID-19 Crash',
    labelEs: 'Caída COVID-19',
  },
  {
    id: 'bear-2022',
    start: '2021-12',
    end: '2022-09',
    labelEn: '2022 Inflation & Rate Hikes',
    labelEs: 'Bear Market 2022 (Tasas)',
  },
  {
    id: 'ai-rally',
    start: '2022-12',
    end: '2024-12',
    labelEn: '2023–2024 AI Bull Run',
    labelEs: 'Rally Alcista IA 2023–2024',
  },
];

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n <= 1) return 0;

  let meanX = 0;
  let meanY = 0;
  for (let i = 0; i < n; i++) {
    meanX += xs[i];
    meanY += ys[i];
  }
  meanX /= n;
  meanY /= n;

  let cov = 0;
  let varX = 0;
  let varY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    cov += dx * dy;
    varX += dx * dx;
    varY += dy * dy;
  }

  const denom = Math.sqrt(varX * varY);
  if (denom === 0) return 0;
  return Math.max(-1, Math.min(1, cov / denom));
}

/**
 * Computes the pairwise Pearson correlation matrix of monthly returns across symbols
 * over their common date intersection.
 */
export function calculateCorrelationMatrix(
  symbols: string[],
  tickerMap: Record<string, TickerSeries>,
  startDate?: string,
  endDate?: string,
): CorrelationMatrix | null {
  const unique = Array.from(new Set(symbols)).filter((s) => Boolean(tickerMap[s]));
  if (unique.length < 2) return null;

  const seriesList = unique.map((s) => tickerMap[s]);
  const aligned = alignTickerSeries(seriesList, startDate, endDate);
  if (aligned.dates.length < 3) return null;

  const returnsBySymbol: Record<string, number[]> = {};
  for (const sym of unique) {
    const prices = aligned.pricesBySymbol[sym];
    const rets: number[] = [];
    for (let i = 1; i < prices.length; i++) {
      rets.push(prices[i] / prices[i - 1] - 1);
    }
    returnsBySymbol[sym] = rets;
  }

  const matrix: number[][] = unique.map((symA) =>
    unique.map((symB) =>
      symA === symB ? 1 : pearsonCorrelation(returnsBySymbol[symA], returnsBySymbol[symB]),
    ),
  );

  return {
    symbols: unique,
    matrix,
    monthsUsed: aligned.dates.length - 1,
  };
}

/**
 * Evaluates portfolio and benchmark TWR performance during major historical market regimes
 * covered by the evaluated backtest date range.
 */
export function calculateCrisisStressTests(
  portfolioSeries: BacktestPoint[],
  benchmarkSeries?: BacktestPoint[] | null,
): CrisisStressResult[] {
  if (portfolioSeries.length < 2) return [];

  const portByDate = new Map(portfolioSeries.map((p) => [p.date, p]));
  const benchByDate = benchmarkSeries
    ? new Map(benchmarkSeries.map((p) => [p.date, p]))
    : null;

  const results: CrisisStressResult[] = [];

  for (const regime of HISTORICAL_CRISES) {
    const startPt = portByDate.get(regime.start);
    const endPt = portByDate.get(regime.end);
    if (!startPt || !endPt || startPt.twrIndex <= 0) continue;

    const portfolioReturn = endPt.twrIndex / startPt.twrIndex - 1;

    // Max drawdown specifically inside this crisis window
    let peak = startPt.twrIndex;
    let maxDd = 0;
    for (const pt of portfolioSeries) {
      if (pt.date < regime.start || pt.date > regime.end) continue;
      if (pt.twrIndex > peak) peak = pt.twrIndex;
      const dd = peak > 0 ? (pt.twrIndex - peak) / peak : 0;
      if (dd < maxDd) maxDd = dd;
    }

    let benchmarkReturn: number | null = null;
    if (benchByDate) {
      const bStart = benchByDate.get(regime.start);
      const bEnd = benchByDate.get(regime.end);
      if (bStart && bEnd && bStart.twrIndex > 0) {
        benchmarkReturn = bEnd.twrIndex / bStart.twrIndex - 1;
      }
    }

    results.push({
      id: regime.id,
      start: regime.start,
      end: regime.end,
      labelEn: regime.labelEn,
      labelEs: regime.labelEs,
      portfolioReturn,
      benchmarkReturn,
      portfolioMaxDd: maxDd,
      outperformance:
        benchmarkReturn !== null ? portfolioReturn - benchmarkReturn : null,
    });
  }

  return results;
}
