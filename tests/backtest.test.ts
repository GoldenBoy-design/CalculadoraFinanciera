import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  alignTickerSeries,
  normalizeAllocations,
  runBacktest,
  runBacktestWithBenchmark,
  type TickerSeries,
} from '../src/lib/math/backtest';
import {
  calculateAnnualizedVolatility,
  calculateCagr,
  calculateDrawdowns,
  calculateSharpeRatio,
} from '../src/lib/math/metrics';

function buildMonthlyDates(startYear: number, count: number): string[] {
  const dates: string[] = [];
  let y = startYear;
  let m = 1;
  for (let i = 0; i < count; i++) {
    dates.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return dates;
}

describe('backtest engine & metrics', () => {
  it('computes exact CAGR, TWR, and Max Drawdown without DCA', () => {
    // 13 fechas = 12 meses exactos.
    // Mes 0..6: sube de 100 a 150 (+50%), Mes 6..9: cae de 150 a 105 (-30% drawdown exacto),
    // Mes 9..12: recupera a 121 (+21% total en 1 año => CAGR = 21%).
    const dates = buildMonthlyDates(2023, 13);
    const prices = [100, 110, 120, 130, 140, 145, 150, 135, 120, 105, 110, 115, 121];
    const tickerMap: Record<string, TickerSeries> = {
      AAA: { symbol: 'AAA', updatedAt: '2026-12-05', dates, adjClose: prices },
    };

    const result = runBacktest(
      {
        allocations: [{ symbol: 'AAA', weight: 100 }],
        initialAmount: 10000,
        monthlyContribution: 0,
        rebalanceMonths: 0,
        annualRiskFreeRate: 0.04,
      },
      tickerMap,
    );

    expect(result.series).toHaveLength(13);
    expect(result.metrics.finalValue).toBeCloseTo(12100, 6);
    expect(result.metrics.totalInvested).toBe(10000);
    expect(result.metrics.cagr).toBeCloseTo(0.21, 6);
    expect(result.metrics.maxDrawdown).toBeCloseTo(-0.3, 6);
    expect(result.metrics.annualizedVolatility).toBeGreaterThan(0);
  });

  it('keeps TWR and Max Drawdown unaffected by monthly DCA deposits', () => {
    const dates = buildMonthlyDates(2022, 25); // 24 meses exactos
    const prices = dates.map((_, i) => 100 * Math.pow(1.01, i));
    // Introducir una caída en el mes 12 para verificar drawdown
    prices[12] = prices[11] * 0.8; // -20% en un mes

    const tickerMap: Record<string, TickerSeries> = {
      VOO: { symbol: 'VOO', updatedAt: '2026-12-05', dates, adjClose: prices },
    };

    const noDca = runBacktest(
      {
        allocations: [{ symbol: 'VOO', weight: 100 }],
        initialAmount: 10000,
        monthlyContribution: 0,
        rebalanceMonths: 0,
      },
      tickerMap,
    );

    const withDca = runBacktest(
      {
        allocations: [{ symbol: 'VOO', weight: 100 }],
        initialAmount: 10000,
        monthlyContribution: 1000,
        rebalanceMonths: 0,
      },
      tickerMap,
    );

    // El TWR (CAGR, Max Drawdown, Volatilidad y Sharpe) debe ser idéntico con o sin aportes
    expect(withDca.metrics.cagr).toBeCloseTo(noDca.metrics.cagr, 10);
    expect(withDca.metrics.maxDrawdown).toBeCloseTo(noDca.metrics.maxDrawdown, 10);
    expect(withDca.metrics.annualizedVolatility).toBeCloseTo(
      noDca.metrics.annualizedVolatility,
      10,
    );
    expect(withDca.metrics.sharpeRatio).toBeCloseTo(noDca.metrics.sharpeRatio, 10);

    // Pero el capital aportado y valor final sí crecen con el DCA (10,000 + 24 * 1,000 = 34,000)
    expect(withDca.metrics.totalInvested).toBe(34000);
    expect(withDca.metrics.finalValue).toBeGreaterThan(noDca.metrics.finalValue);
  });

  it('applies annual rebalancing accurately and outperforms buy-and-hold on mean-reverting assets', () => {
    // Dos activos que se alternan: año 1 A duplica y B queda igual; año 2 B duplica y A cae 50%.
    // Sin rebalanceo (50/50 en $10,000):
    //   Fin año 1: A=$10,000, B=$5,000 (total $15,000)
    //   Fin año 2: A=$5,000, B=$10,000 (total $15,000)
    // Con rebalanceo anual:
    //   Fin año 1 tras rebalanceo: A=$7,500, B=$7,500
    //   Fin año 2: A=$3,750, B=$15,000 (total $18,750)
    const dates = buildMonthlyDates(2022, 25); // 24 meses
    const pricesA = [100];
    const pricesB = [100];

    const upFactor = Math.pow(2, 1 / 12);
    const downFactor = Math.pow(0.5, 1 / 12);

    for (let m = 1; m <= 24; m++) {
      if (m <= 12) {
        pricesA.push(pricesA[m - 1] * upFactor);
        pricesB.push(pricesB[m - 1]);
      } else {
        pricesA.push(pricesA[m - 1] * downFactor);
        pricesB.push(pricesB[m - 1] * upFactor);
      }
    }

    const tickerMap: Record<string, TickerSeries> = {
      A: { symbol: 'A', updatedAt: '2026-12-05', dates, adjClose: pricesA },
      B: { symbol: 'B', updatedAt: '2026-12-05', dates, adjClose: pricesB },
    };

    const buyAndHold = runBacktest(
      {
        allocations: [
          { symbol: 'A', weight: 50 },
          { symbol: 'B', weight: 50 },
        ],
        initialAmount: 10000,
        monthlyContribution: 0,
        rebalanceMonths: 0,
      },
      tickerMap,
    );

    const annualRebalance = runBacktest(
      {
        allocations: [
          { symbol: 'A', weight: 50 },
          { symbol: 'B', weight: 50 },
        ],
        initialAmount: 10000,
        monthlyContribution: 0,
        rebalanceMonths: 12,
      },
      tickerMap,
    );

    expect(buyAndHold.metrics.finalValue).toBeCloseTo(15000, 4);
    expect(annualRebalance.metrics.finalValue).toBeCloseTo(18750, 4);
  });

  it('aligns different start/end dates across portfolio and benchmark cleanly', () => {
    const spyDates = buildMonthlyDates(2015, 60); // 2015-01 .. 2019-12
    const jepiDates = buildMonthlyDates(2017, 24); // 2017-01 .. 2018-12

    const tickerMap: Record<string, TickerSeries> = {
      SPY: {
        symbol: 'SPY',
        updatedAt: '2026-12-05',
        dates: spyDates,
        adjClose: spyDates.map((_, i) => 200 + i * 2),
      },
      JEPI: {
        symbol: 'JEPI',
        updatedAt: '2026-12-05',
        dates: jepiDates,
        adjClose: jepiDates.map((_, i) => 50 + i * 0.5),
      },
    };

    const aligned = alignTickerSeries([tickerMap.SPY, tickerMap.JEPI]);
    expect(aligned.dates[0]).toBe('2017-01');
    expect(aligned.dates[aligned.dates.length - 1]).toBe('2018-12');
    expect(aligned.dates).toHaveLength(24);

    const comparison = runBacktestWithBenchmark(
      {
        allocations: [
          { symbol: 'SPY', weight: 60 },
          { symbol: 'JEPI', weight: 40 },
        ],
        initialAmount: 10000,
        monthlyContribution: 250,
        rebalanceMonths: 12,
      },
      tickerMap,
      'SPY',
    );

    expect(comparison.portfolio.startDate).toBe('2017-01');
    expect(comparison.portfolio.endDate).toBe('2018-12');
    expect(comparison.benchmark?.startDate).toBe('2017-01');
    expect(comparison.benchmark?.endDate).toBe('2018-12');
  });

  it('normalizes arbitrary weights and computes metrics helpers accurately', () => {
    const normalized = normalizeAllocations([
      { symbol: 'voo', weight: 3 },
      { symbol: 'SCHD', weight: 1 },
    ]);
    expect(normalized).toEqual([
      { symbol: 'VOO', weight: 0.75 },
      { symbol: 'SCHD', weight: 0.25 },
    ]);

    expect(calculateCagr(1.21, 24)).toBeCloseTo(0.1, 6);
    expect(calculateDrawdowns([1, 1.2, 0.9, 1.1]).maxDrawdown).toBeCloseTo(-0.25, 6);
    expect(calculateAnnualizedVolatility([0.02, -0.02, 0.02, -0.02])).toBeGreaterThan(0);
    expect(calculateSharpeRatio([0.02, 0.03, 0.01, 0.025], 0.04)).toBeGreaterThan(0);
  });

  it('validates generated public/data JSON files and runs real VOO/SCHD vs SPY backtest', () => {
    const dataDir = path.resolve(process.cwd(), 'public/data');
    const index = JSON.parse(fs.readFileSync(path.join(dataDir, 'index.json'), 'utf8')) as {
      tickers: { symbol: string }[];
    };
    expect(index.tickers.length).toBeGreaterThanOrEqual(10);

    const tickerMap: Record<string, TickerSeries> = {};
    for (const sym of ['VOO', 'SCHD', 'SPY']) {
      const series = JSON.parse(
        fs.readFileSync(path.join(dataDir, 'tickers', `${sym}.json`), 'utf8'),
      ) as TickerSeries;
      expect(series.dates.length).toBe(series.adjClose.length);
      expect(series.adjClose.every((p) => Number.isFinite(p) && p > 0)).toBe(true);
      tickerMap[sym] = series;
    }

    const res = runBacktestWithBenchmark(
      {
        allocations: [
          { symbol: 'VOO', weight: 60 },
          { symbol: 'SCHD', weight: 40 },
        ],
        initialAmount: 10000,
        monthlyContribution: 500,
        rebalanceMonths: 12,
        annualRiskFreeRate: 0.04,
      },
      tickerMap,
      'SPY',
    );

    expect(res.portfolio.metrics.months).toBeGreaterThan(120);
    expect(res.portfolio.metrics.cagr).toBeGreaterThan(0.05);
    expect(res.portfolio.metrics.maxDrawdown).toBeLessThan(0);
    expect(res.benchmark).not.toBeNull();
    expect(res.benchmark!.startDate).toBe(res.portfolio.startDate);
    expect(res.benchmark!.endDate).toBe(res.portfolio.endDate);
  });
});
