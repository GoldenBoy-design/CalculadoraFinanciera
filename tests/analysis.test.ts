import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { runLumpSumVsDca } from '../src/lib/math/lumpSumVsDca';
import {
  calculateCorrelationMatrix,
  calculateCrisisStressTests,
} from '../src/lib/math/analysis';
import { runBacktestWithBenchmark, type TickerSeries } from '../src/lib/math/backtest';

function makeDates(startYear: number, count: number): string[] {
  const out: string[] = [];
  let y = startYear;
  let m = 1;
  for (let i = 0; i < count; i++) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

describe('Lump Sum vs DCA, Correlation Matrix & Crisis Stress Tests', () => {
  it('favors Lump Sum in a monotonically rising market and credits DCA cash yield accurately', () => {
    const dates = makeDates(2020, 36);
    const prices = dates.map((_, i) => 100 * Math.pow(1.01, i));
    const series: TickerSeries = {
      symbol: 'UP',
      updatedAt: '2026-12-05',
      dates,
      adjClose: prices,
    };

    const resNoCashYield = runLumpSumVsDca(series, {
      totalAmount: 12000,
      dcaMonths: 12,
      holdingMonths: 12,
      cashAnnualYield: 0,
    });

    const resWithCashYield = runLumpSumVsDca(series, {
      totalAmount: 12000,
      dcaMonths: 12,
      holdingMonths: 12,
      cashAnnualYield: 0.05,
    });

    expect(resNoCashYield.windowsEvaluated).toBe(24);
    expect(resNoCashYield.lumpSumWinRate).toBe(1);
    expect(resNoCashYield.avgOutperformanceUsd).toBeGreaterThan(0);
    // Crediting 5% T-Bill cash yield on undeployed DCA cash narrows the gap
    expect(resWithCashYield.avgOutperformanceUsd).toBeLessThan(
      resNoCashYield.avgOutperformanceUsd,
    );
  });

  it('favors DCA in a falling market', () => {
    const dates = makeDates(2020, 24);
    const prices = dates.map((_, i) => 100 * Math.pow(0.98, i));
    const series: TickerSeries = {
      symbol: 'DOWN',
      updatedAt: '2026-12-05',
      dates,
      adjClose: prices,
    };

    const res = runLumpSumVsDca(series, {
      totalAmount: 12000,
      dcaMonths: 6,
      holdingMonths: 12,
      cashAnnualYield: 0.04,
    });

    expect(res.lumpSumWinRate).toBe(0);
    expect(res.avgOutperformanceUsd).toBeLessThan(0);
  });

  it('computes exact +1 and -1 Pearson correlations for perfectly correlated and inverse series', () => {
    const dates = makeDates(2021, 13);
    const returns = [0.04, -0.02, 0.03, -0.05, 0.06, -0.01, 0.02, -0.04, 0.05, -0.03, 0.04, 0.01];
    const pA = [100];
    const pB = [100];
    for (const r of returns) {
      pA.push(pA[pA.length - 1] * (1 + r));
      pB.push(pB[pB.length - 1] * (1 - r));
    }

    const corr = calculateCorrelationMatrix(['A', 'B'], {
      A: { symbol: 'A', updatedAt: '2026-12-05', dates, adjClose: pA },
      B: { symbol: 'B', updatedAt: '2026-12-05', dates, adjClose: pB },
    });

    expect(corr).not.toBeNull();
    expect(corr!.matrix[0][0]).toBeCloseTo(1, 6);
    expect(corr!.matrix[1][1]).toBeCloseTo(1, 6);
    expect(corr!.matrix[0][1]).toBeCloseTo(-1, 6);
    expect(corr!.matrix[1][0]).toBeCloseTo(-1, 6);
  });

  it('computes real historical crisis stress tests on SPY & TLT data', () => {
    const dataDir = path.resolve(process.cwd(), 'public/data/tickers');
    const spy = JSON.parse(fs.readFileSync(path.join(dataDir, 'SPY.json'), 'utf8')) as TickerSeries;
    const tlt = JSON.parse(fs.readFileSync(path.join(dataDir, 'TLT.json'), 'utf8')) as TickerSeries;

    const bt = runBacktestWithBenchmark(
      {
        allocations: [
          { symbol: 'SPY', weight: 60 },
          { symbol: 'TLT', weight: 40 },
        ],
        initialAmount: 10000,
        monthlyContribution: 0,
        rebalanceMonths: 12,
      },
      { SPY: spy, TLT: tlt },
      'SPY',
    );

    const crises = calculateCrisisStressTests(bt.portfolio.series, bt.benchmark?.series);
    // SPY + TLT overlap since 2002-08, so 2008 GFC, 2020 COVID, 2022 Bear, and 2023-24 Bull must be covered
    expect(crises.length).toBeGreaterThanOrEqual(4);
    const gfc = crises.find((c) => c.id === 'gfc-2008');
    expect(gfc).toBeDefined();
    // 60/40 SPY/TLT lost significantly less than 100% SPY during 2008 GFC
    expect(gfc!.portfolioReturn).toBeGreaterThan(gfc!.benchmarkReturn!);

    // Real Lump Sum vs DCA on 33+ years of SPY data
    const lsd = runLumpSumVsDca(spy, {
      totalAmount: 100000,
      dcaMonths: 12,
      holdingMonths: 12,
      cashAnnualYield: 0.04,
    });
    expect(lsd.windowsEvaluated).toBeGreaterThan(350);
    expect(lsd.lumpSumWinRate).toBeGreaterThan(0.55);
  });
});
