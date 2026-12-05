export interface DrawdownAnalysis {
  maxDrawdown: number;
  peakIndex: number;
  troughIndex: number;
  series: number[];
}

export interface AnnualReturn {
  year: string;
  returnPct: number;
}

export interface PortfolioMetrics {
  cagr: number;
  totalTwrReturn: number;
  maxDrawdown: number;
  annualizedVolatility: number;
  sharpeRatio: number;
  sortinoRatio: number;
  calmarRatio: number;
  finalValue: number;
  totalInvested: number;
  totalProfit: number;
  bestMonth: number;
  worstMonth: number;
  positiveMonthsPct: number;
  months: number;
  annualReturns: AnnualReturn[];
}

export function calculateCagr(twrIndex: number, months: number): number {
  if (months <= 0 || twrIndex <= 0) return 0;
  return Math.pow(twrIndex, 12 / months) - 1;
}

export function calculateDrawdowns(twrSeries: number[]): DrawdownAnalysis {
  if (twrSeries.length === 0) {
    return { maxDrawdown: 0, peakIndex: 0, troughIndex: 0, series: [] };
  }

  let runningPeak = twrSeries[0];
  let runningPeakIdx = 0;
  let maxDrawdown = 0;
  let maxPeakIdx = 0;
  let maxTroughIdx = 0;
  const series: number[] = [];

  for (let i = 0; i < twrSeries.length; i++) {
    const value = twrSeries[i];
    if (value >= runningPeak) {
      runningPeak = value;
      runningPeakIdx = i;
    }

    const dd = runningPeak > 0 ? (value - runningPeak) / runningPeak : 0;
    series.push(dd);

    if (dd < maxDrawdown) {
      maxDrawdown = dd;
      maxPeakIdx = runningPeakIdx;
      maxTroughIdx = i;
    }
  }

  return {
    maxDrawdown,
    peakIndex: maxPeakIdx,
    troughIndex: maxTroughIdx,
    series,
  };
}

export function calculateSampleStdDev(values: number[]): number {
  const n = values.length;
  if (n <= 1) return 0;

  let sum = 0;
  for (let i = 0; i < n; i++) sum += values[i];
  const mean = sum / n;

  let squaredDiffSum = 0;
  for (let i = 0; i < n; i++) {
    const diff = values[i] - mean;
    squaredDiffSum += diff * diff;
  }

  return Math.sqrt(squaredDiffSum / (n - 1));
}

export function calculateAnnualizedVolatility(monthlyReturns: number[]): number {
  return calculateSampleStdDev(monthlyReturns) * Math.sqrt(12);
}

export function calculateSharpeRatio(
  monthlyReturns: number[],
  annualRiskFreeRate = 0.04,
): number {
  const n = monthlyReturns.length;
  if (n <= 1) return 0;

  const rfMonthly = annualRiskFreeRate / 12;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += monthlyReturns[i];
  const mean = sum / n;
  const stdDev = calculateSampleStdDev(monthlyReturns);

  if (stdDev === 0) return 0;
  return ((mean - rfMonthly) / stdDev) * Math.sqrt(12);
}

export function calculateSortinoRatio(
  monthlyReturns: number[],
  annualRiskFreeRate = 0.04,
): number {
  const n = monthlyReturns.length;
  if (n <= 1) return 0;

  const rfMonthly = annualRiskFreeRate / 12;
  let sum = 0;
  let downsideSqSum = 0;

  for (let i = 0; i < n; i++) {
    sum += monthlyReturns[i];
    const diff = monthlyReturns[i] - rfMonthly;
    if (diff < 0) {
      downsideSqSum += diff * diff;
    }
  }

  const mean = sum / n;
  const downsideDev = Math.sqrt(downsideSqSum / n);
  if (downsideDev === 0) return 0;

  return ((mean - rfMonthly) / downsideDev) * Math.sqrt(12);
}

export function calculateAnnualReturns(
  dates: string[],
  monthlyReturns: number[],
): AnnualReturn[] {
  // dates[0] is the baseline month; monthlyReturns[i] corresponds to dates[i + 1]
  const byYear = new Map<string, number>();

  for (let i = 0; i < monthlyReturns.length; i++) {
    const date = dates[i + 1];
    if (!date) continue;
    const year = date.slice(0, 4);
    const prev = byYear.get(year) ?? 1;
    byYear.set(year, prev * (1 + monthlyReturns[i]));
  }

  return Array.from(byYear.entries()).map(([year, factor]) => ({
    year,
    returnPct: factor - 1,
  }));
}

export function calculatePortfolioMetrics(params: {
  dates: string[];
  twrSeries: number[];
  monthlyReturns: number[];
  finalValue: number;
  totalInvested: number;
  annualRiskFreeRate?: number;
}): PortfolioMetrics {
  const {
    dates,
    twrSeries,
    monthlyReturns,
    finalValue,
    totalInvested,
    annualRiskFreeRate = 0.04,
  } = params;

  const months = monthlyReturns.length;
  const finalTwr = twrSeries.length > 0 ? twrSeries[twrSeries.length - 1] : 1;
  const cagr = calculateCagr(finalTwr, months);
  const { maxDrawdown } = calculateDrawdowns(twrSeries);
  const annualizedVolatility = calculateAnnualizedVolatility(monthlyReturns);
  const sharpeRatio = calculateSharpeRatio(monthlyReturns, annualRiskFreeRate);
  const sortinoRatio = calculateSortinoRatio(monthlyReturns, annualRiskFreeRate);
  const calmarRatio = maxDrawdown < 0 ? cagr / Math.abs(maxDrawdown) : 0;

  let bestMonth = 0;
  let worstMonth = 0;
  let positiveCount = 0;

  if (monthlyReturns.length > 0) {
    bestMonth = monthlyReturns[0];
    worstMonth = monthlyReturns[0];
    for (let i = 0; i < monthlyReturns.length; i++) {
      const r = monthlyReturns[i];
      if (r > bestMonth) bestMonth = r;
      if (r < worstMonth) worstMonth = r;
      if (r > 0) positiveCount++;
    }
  }

  return {
    cagr,
    totalTwrReturn: finalTwr - 1,
    maxDrawdown,
    annualizedVolatility,
    sharpeRatio,
    sortinoRatio,
    calmarRatio,
    finalValue,
    totalInvested,
    totalProfit: finalValue - totalInvested,
    bestMonth,
    worstMonth,
    positiveMonthsPct: months > 0 ? positiveCount / months : 0,
    months,
    annualReturns: calculateAnnualReturns(dates, monthlyReturns),
  };
}
