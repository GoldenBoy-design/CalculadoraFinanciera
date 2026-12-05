import {
  calculateDrawdowns,
  calculatePortfolioMetrics,
  type PortfolioMetrics,
} from './metrics';

export interface TickerSeries {
  symbol: string;
  updatedAt: string;
  dates: string[];
  adjClose: number[];
}

export interface AllocationItem {
  symbol: string;
  weight: number; // Porcentaje (ej. 60) o fracción; se normaliza internamente
}

export type RebalanceFrequency = 0 | 3 | 12;

export interface BacktestInput {
  allocations: AllocationItem[];
  initialAmount: number;
  monthlyContribution: number;
  rebalanceMonths: RebalanceFrequency;
  annualRiskFreeRate?: number;
  startDate?: string; // YYYY-MM opcional
  endDate?: string;   // YYYY-MM opcional
}

export interface BacktestPoint {
  date: string;
  value: number;
  invested: number;
  twrIndex: number;
  monthlyReturn: number;
  drawdown: number;
}

export interface BacktestResult {
  startDate: string;
  endDate: string;
  normalizedWeights: { symbol: string; weight: number }[];
  series: BacktestPoint[];
  metrics: PortfolioMetrics;
}

export interface BacktestComparisonResult {
  portfolio: BacktestResult;
  benchmark: BacktestResult | null;
  benchmarkSymbol: string | null;
}

export interface AlignedSeries {
  dates: string[];
  pricesBySymbol: Record<string, number[]>;
}

/**
 * Normaliza los pesos del portafolio para que sumen exactamente 1.0.
 * Agrupa símbolos duplicados si los hubiera.
 */
export function normalizeAllocations(
  allocations: AllocationItem[],
): { symbol: string; weight: number }[] {
  const merged = new Map<string, number>();

  for (const item of allocations) {
    const symbol = item.symbol.trim().toUpperCase();
    if (!symbol || !Number.isFinite(item.weight) || item.weight <= 0) continue;
    merged.set(symbol, (merged.get(symbol) ?? 0) + item.weight);
  }

  const entries = Array.from(merged.entries());
  const totalWeight = entries.reduce((acc, [, w]) => acc + w, 0);

  if (entries.length === 0 || totalWeight <= 0) {
    throw new Error('Assign a positive weight to at least one asset.');
  }

  return entries.map(([symbol, weight]) => ({
    symbol,
    weight: weight / totalWeight,
  }));
}

/**
 * Alinea todas las series de tickers a su rango común exacto [startDate, endDate].
 */
export function alignTickerSeries(
  seriesList: TickerSeries[],
  requestedStart?: string,
  requestedEnd?: string,
): AlignedSeries {
  if (seriesList.length === 0) {
    throw new Error('No historical price series provided.');
  }

  let commonStart = '';
  let commonEnd = '9999-99';

  const lookupMaps = seriesList.map((series) => {
    if (series.dates.length === 0 || series.dates.length !== series.adjClose.length) {
      throw new Error(`Price series for ${series.symbol} is empty or inconsistent.`);
    }

    const first = series.dates[0];
    const last = series.dates[series.dates.length - 1];
    if (first > commonStart) commonStart = first;
    if (last < commonEnd) commonEnd = last;

    const map = new Map<string, number>();
    for (let i = 0; i < series.dates.length; i++) {
      const price = series.adjClose[i];
      if (Number.isFinite(price) && price > 0) {
        map.set(series.dates[i], price);
      }
    }
    return { symbol: series.symbol, map };
  });

  if (requestedStart && requestedStart > commonStart) {
    commonStart = requestedStart;
  }
  if (requestedEnd && requestedEnd < commonEnd) {
    commonEnd = requestedEnd;
  }

  // Usar las fechas del primer ticker dentro del rango común y verificar que todos los demás la tengan
  const candidateDates = seriesList[0].dates.filter(
    (d) => d >= commonStart && d <= commonEnd,
  );

  const alignedDates: string[] = [];
  const pricesBySymbol: Record<string, number[]> = {};
  for (const { symbol } of lookupMaps) {
    pricesBySymbol[symbol] = [];
  }

  for (const date of candidateDates) {
    let allPresent = true;
    for (const { map } of lookupMaps) {
      if (!map.has(date)) {
        allPresent = false;
        break;
      }
    }
    if (!allPresent) continue;

    alignedDates.push(date);
    for (const { symbol, map } of lookupMaps) {
      pricesBySymbol[symbol].push(map.get(date)!);
    }
  }

  if (alignedDates.length < 2) {
    throw new Error(
      'Not enough overlapping months between the selected assets to run a backtest.',
    );
  }

  return { dates: alignedDates, pricesBySymbol };
}

/**
 * Ejecuta la simulación mes a mes con TWR, DCA y rebalanceo periódico.
 */
export function runBacktest(
  input: BacktestInput,
  tickerMap: Record<string, TickerSeries>,
): BacktestResult {
  const normalized = normalizeAllocations(input.allocations);
  const seriesList = normalized.map(({ symbol }) => {
    const data = tickerMap[symbol];
    if (!data) {
      throw new Error(`Missing historical data for ticker ${symbol}.`);
    }
    return data;
  });

  const aligned = alignTickerSeries(seriesList, input.startDate, input.endDate);
  return runBacktestOnAligned(input, normalized, aligned);
}

/**
 * Ejecuta el backtest del portafolio y el benchmark exactamente sobre las mismas fechas.
 */
export function runBacktestWithBenchmark(
  input: BacktestInput,
  tickerMap: Record<string, TickerSeries>,
  benchmarkSymbol?: string | null,
): BacktestComparisonResult {
  const normalized = normalizeAllocations(input.allocations);
  const cleanBenchmark = benchmarkSymbol?.trim().toUpperCase() || null;

  const symbolsToAlign = new Set<string>(normalized.map((a) => a.symbol));
  if (cleanBenchmark) {
    symbolsToAlign.add(cleanBenchmark);
  }

  const seriesList: TickerSeries[] = [];
  for (const symbol of symbolsToAlign) {
    const data = tickerMap[symbol];
    if (!data) {
      throw new Error(`Missing historical data for ticker ${symbol}.`);
    }
    seriesList.push(data);
  }

  const aligned = alignTickerSeries(seriesList, input.startDate, input.endDate);
  const portfolio = runBacktestOnAligned(input, normalized, aligned);

  let benchmark: BacktestResult | null = null;
  if (cleanBenchmark) {
    benchmark = runBacktestOnAligned(
      {
        ...input,
        allocations: [{ symbol: cleanBenchmark, weight: 100 }],
      },
      [{ symbol: cleanBenchmark, weight: 1 }],
      aligned,
    );
  }

  return {
    portfolio,
    benchmark,
    benchmarkSymbol: cleanBenchmark,
  };
}

function runBacktestOnAligned(
  input: BacktestInput,
  normalized: { symbol: string; weight: number }[],
  aligned: AlignedSeries,
): BacktestResult {
  const { dates, pricesBySymbol } = aligned;
  const assetCount = normalized.length;
  const weights = normalized.map((a) => a.weight);
  const priceArrays = normalized.map((a) => pricesBySymbol[a.symbol]);

  const initialAmount = Math.max(0, input.initialAmount);
  const monthlyContribution = Math.max(0, input.monthlyContribution);
  const rebalanceMonths = input.rebalanceMonths;

  const holdings = weights.map((w) => initialAmount * w);
  let invested = initialAmount;
  let twrIndex = 1;

  const twrSeries: number[] = [1];
  const monthlyReturns: number[] = [];
  const rawPoints: Omit<BacktestPoint, 'drawdown'>[] = [
    {
      date: dates[0],
      value: initialAmount,
      invested: initialAmount,
      twrIndex: 1,
      monthlyReturn: 0,
    },
  ];

  for (let t = 1; t < dates.length; t++) {
    let prevTotal = 0;
    for (let i = 0; i < assetCount; i++) prevTotal += holdings[i];

    // 1. Retorno de cada activo y actualización de posiciones
    let valueBeforeDca = 0;
    for (let i = 0; i < assetCount; i++) {
      const prevPrice = priceArrays[i][t - 1];
      const currPrice = priceArrays[i][t];
      const assetReturn = currPrice / prevPrice - 1;
      holdings[i] *= 1 + assetReturn;
      valueBeforeDca += holdings[i];
    }

    // 2. Retorno real del portafolio antes del aporte (Time-Weighted Return)
    let twrStep = 0;
    if (prevTotal > 0) {
      twrStep = valueBeforeDca / prevTotal - 1;
    } else {
      // Si el capital inicial fue 0 y recién se empieza a aportar, usar retorno ponderado teórico
      for (let i = 0; i < assetCount; i++) {
        const assetReturn = priceArrays[i][t] / priceArrays[i][t - 1] - 1;
        twrStep += weights[i] * assetReturn;
      }
    }

    twrIndex *= 1 + twrStep;
    twrSeries.push(twrIndex);
    monthlyReturns.push(twrStep);

    // 3. Aporte mensual repartido por peso objetivo
    if (monthlyContribution > 0) {
      for (let i = 0; i < assetCount; i++) {
        holdings[i] += monthlyContribution * weights[i];
      }
      invested += monthlyContribution;
    }

    // 4. Rebalanceo periódico (t % 12 === 0 anual, t % 3 === 0 trimestral)
    let totalAfterDca = 0;
    for (let i = 0; i < assetCount; i++) totalAfterDca += holdings[i];

    if (rebalanceMonths > 0 && t % rebalanceMonths === 0 && totalAfterDca > 0) {
      for (let i = 0; i < assetCount; i++) {
        holdings[i] = totalAfterDca * weights[i];
      }
    }

    rawPoints.push({
      date: dates[t],
      value: totalAfterDca,
      invested,
      twrIndex,
      monthlyReturn: twrStep,
    });
  }

  const { series: drawdownSeries } = calculateDrawdowns(twrSeries);
  const series: BacktestPoint[] = rawPoints.map((pt, idx) => ({
    ...pt,
    drawdown: drawdownSeries[idx] ?? 0,
  }));

  const finalValue = series[series.length - 1]?.value ?? initialAmount;
  const metrics = calculatePortfolioMetrics({
    dates,
    twrSeries,
    monthlyReturns,
    finalValue,
    totalInvested: invested,
    annualRiskFreeRate: input.annualRiskFreeRate ?? 0.04,
  });

  return {
    startDate: dates[0],
    endDate: dates[dates.length - 1],
    normalizedWeights: normalized,
    series,
    metrics,
  };
}
