import { describe, expect, it } from 'vitest';
import { calculateCoastFire } from '../src/lib/math/coastFire';
import { calculateFeeDrag, summarizeFeeDrag } from '../src/lib/math/feeDrag';
import { runMonteCarlo } from '../src/lib/math/montecarlo';
import { decodeAllocation, encodeAllocation } from '../src/lib/urlState';
import { formatYearMonth } from '../src/lib/format';
import {
  getLocaleFromPath,
  localizePath,
  translateCategory,
} from '../src/lib/i18n';

describe('Fee Drag, Coast FIRE, Monte Carlo & URL state', () => {
  it('calculates fee drag savings between low-cost ETF and high-fee active fund', () => {
    const input = {
      initialAmount: 50000,
      monthlyContribution: 500,
      annualGrossReturn: 0.08,
      lowExpenseRatio: 0.0003,
      highExpenseRatio: 0.015,
      years: 30,
    };

    const series = calculateFeeDrag(input);
    const summary = summarizeFeeDrag(series, input);

    expect(series).toHaveLength(30);
    expect(summary.totalInvested).toBe(50000 + 500 * 12 * 30);
    expect(summary.finalGrossValue).toBeGreaterThan(summary.finalLowFeeValue);
    expect(summary.finalLowFeeValue).toBeGreaterThan(summary.finalHighFeeValue);
    expect(summary.savingsWithLowFee).toBeGreaterThan(100000);
    expect(summary.opportunityCostHigh).toBeGreaterThan(0);
  });

  it('computes inflation-adjusted Coast FIRE number and milestone ages accurately', () => {
    const result = calculateCoastFire({
      currentAge: 30,
      retirementAge: 65,
      currentInvested: 150000,
      monthlyContribution: 1000,
      annualRetirementSpending: 48000,
      safeWithdrawalRate: 0.04,
      annualNominalReturn: 0.08,
      annualInflation: 0.03,
    });

    // FIRE number real = 48,000 / 0.04 = 1,200,000
    expect(result.fireNumberReal).toBeCloseTo(1200000, 6);
    // Real return Fisher = 1.08 / 1.03 - 1 ≈ 4.854369%
    const expectedRealReturn = 1.08 / 1.03 - 1;
    expect(result.realAnnualReturn).toBeCloseTo(expectedRealReturn, 8);
    // Coast number today = 1,200,000 / (1 + real)^35
    const expectedCoast = 1200000 / Math.pow(1 + expectedRealReturn, 35);
    expect(result.coastNumberTodayReal).toBeCloseTo(expectedCoast, 4);
    expect(result.coastFireAge).not.toBeNull();
    expect(result.series).toHaveLength(36); // edades 30..65 inclusive
  });

  it('runs deterministic Monte Carlo simulations with ordered percentiles', () => {
    const input = {
      initialAmount: 50000,
      monthlyContribution: 500,
      monthlyWithdrawal: 0,
      annualExpectedReturn: 0.08,
      annualVolatility: 0.15,
      annualInflation: 0.025,
      years: 20,
      simulations: 1000,
      targetGoal: 300000,
      adjustForInflation: true,
      seed: 42,
    };

    const run1 = runMonteCarlo(input);
    const run2 = runMonteCarlo(input);

    expect(run1.finalP50).toBe(run2.finalP50);
    expect(run1.series).toHaveLength(21);
    expect(run1.finalP10).toBeLessThanOrEqual(run1.finalP25);
    expect(run1.finalP25).toBeLessThanOrEqual(run1.finalP50);
    expect(run1.finalP50).toBeLessThanOrEqual(run1.finalP75);
    expect(run1.finalP75).toBeLessThanOrEqual(run1.finalP90);
    expect(run1.goalSuccessRate).toBeGreaterThan(0);
    expect(run1.goalSuccessRate).toBeLessThanOrEqual(1);
    expect(run1.survivalRate).toBe(1);
  });

  it('encodes and decodes URL portfolio allocations cleanly', () => {
    const encoded = encodeAllocation([
      { symbol: 'voo', weight: 60 },
      { symbol: 'schd', weight: 40 },
    ]);
    expect(encoded).toBe('VOO:60,SCHD:40');

    expect(decodeAllocation(encoded)).toEqual([
      { symbol: 'VOO', weight: 60 },
      { symbol: 'SCHD', weight: 40 },
    ]);
  });

  it('handles EN primary and /es bilingual routing and localization cleanly', () => {
    expect(getLocaleFromPath('/')).toBe('en');
    expect(getLocaleFromPath('/tools/backtest')).toBe('en');
    expect(getLocaleFromPath('/es')).toBe('es');
    expect(getLocaleFromPath('/es/tools/backtest')).toBe('es');

    expect(localizePath('/', 'en')).toBe('/');
    expect(localizePath('/', 'es')).toBe('/es/');
    expect(localizePath('/tools/backtest', 'es')).toBe('/es/tools/backtest/');
    expect(localizePath('/es/tools/backtest', 'en')).toBe('/tools/backtest/');

    expect(formatYearMonth('2026-01', 'en')).toBe('Jan 2026');
    expect(formatYearMonth('2026-01', 'es')).toBe('Ene 2026');
    expect(translateCategory('US Equity', 'es')).toBe('Renta Variable EE.UU.');
    expect(translateCategory('US Equity', 'en')).toBe('US Equity');
  });
});
