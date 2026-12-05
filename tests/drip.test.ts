import { describe, expect, it } from 'vitest';
import { calculateDrip, summarizeDrip, type DripInput } from '../src/lib/math/drip';

describe('calculateDrip', () => {
  it('reproduces exact annual compound growth with annual dividend reinvestment (no DCA, no tax)', () => {
    const input: DripInput = {
      initialAmount: 10000,
      monthlyContribution: 0,
      annualYield: 0.05,
      annualPriceGrowth: 0.04,
      dividendTaxRate: 0,
      payoutsPerYear: 1,
      reinvest: true,
      years: 10,
    };

    const result = calculateDrip(input);
    expect(result).toHaveLength(10);

    // Año 1: precio sube a 104, dividendo bruto = 100 * 104 * 0.05 = 520, reinvertido a 104 => +5 acciones (105 acciones)
    // Valor total año 1 = 105 * 104 = 10,920 (exacto: 10000 * 1.04 * 1.05)
    expect(result[0].portfolioValue).toBeCloseTo(10920, 6);
    expect(result[0].annualNetDividend).toBeCloseTo(520, 6);
    expect(result[0].cashDividends).toBe(0);

    // Año 10: 10000 * (1.04 * 1.05)^10 = 10000 * (1.092)^10
    const expectedYear10 = 10000 * Math.pow(1.04 * 1.05, 10);
    expect(result[9].totalValue).toBeCloseTo(expectedYear10, 4);
  });

  it('models NAV erosion accurately with tax and non-reinvested cash dividends', () => {
    const input: DripInput = {
      initialAmount: 10000,
      monthlyContribution: 0,
      annualYield: 0.12,
      annualPriceGrowth: -0.06, // Erosión de NAV del -6% anual
      dividendTaxRate: 0.15,
      payoutsPerYear: 1,
      reinvest: false,
      years: 5,
    };

    const result = calculateDrip(input);
    expect(result).toHaveLength(5);

    // Año 1: precio cae a 94, portfolioValue = 9400, dividendo neto = 9400 * 0.12 * 0.85 = 958.80
    expect(result[0].portfolioValue).toBeCloseTo(9400, 6);
    expect(result[0].annualNetDividend).toBeCloseTo(958.8, 6);
    expect(result[0].cashDividends).toBeCloseTo(958.8, 6);
    expect(result[0].totalValue).toBeCloseTo(10358.8, 6);

    // En año 5 el capital del portafolio se erosionó significativamente por debajo de los $10,000 iniciales
    expect(result[4].portfolioValue).toBeCloseTo(10000 * Math.pow(0.94, 5), 4);
    expect(result[4].portfolioValue).toBeLessThan(input.initialAmount);
    expect(result[4].cashDividends).toBeGreaterThan(0);
    // Total value incluye los dividendos cobrados en efectivo
    expect(result[4].totalValue).toBeCloseTo(
      result[4].portfolioValue + result[4].cashDividends,
      8,
    );
  });

  it('produces higher final wealth with DRIP enabled vs cash dividends and tracks monthly DCA', () => {
    const baseInput: DripInput = {
      initialAmount: 5000,
      monthlyContribution: 500,
      annualYield: 0.06,
      annualPriceGrowth: 0.05,
      dividendTaxRate: 0.15,
      payoutsPerYear: 4,
      reinvest: true,
      years: 15,
    };

    const withDrip = calculateDrip(baseInput);
    const withoutDrip = calculateDrip({ ...baseInput, reinvest: false });

    const sumWith = summarizeDrip(withDrip, baseInput);
    const sumWithout = summarizeDrip(withoutDrip, { ...baseInput, reinvest: false });

    // Aporte total exacto: 5000 + 500 * 12 * 15 = 95,000
    expect(sumWith.totalInvested).toBe(95000);
    expect(sumWithout.totalInvested).toBe(95000);

    // Reinvertir dividendos debe superar en patrimonio final y en dividendo anual del último año
    expect(sumWith.finalTotalValue).toBeGreaterThan(sumWithout.finalTotalValue);
    expect(sumWith.finalAnnualNetDividend).toBeGreaterThan(sumWithout.finalAnnualNetDividend);

    // Identidad exacta: principalMarketValue + reinvestedDividendsValue === portfolioValue
    for (const pt of withDrip) {
      expect(pt.principalMarketValue + pt.reinvestedDividendsValue).toBeCloseTo(
        pt.portfolioValue,
        8,
      );
    }
  });
});
