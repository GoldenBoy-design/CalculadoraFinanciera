export type PayoutsPerYear = 1 | 4 | 12;

export interface DripInput {
  initialAmount: number;
  monthlyContribution: number;
  annualYield: number;       // ej. 0.05 para 5%
  annualPriceGrowth: number; // ej. 0.04 o -0.06 (erosión de NAV)
  dividendTaxRate: number;   // ej. 0.15 para 15%
  payoutsPerYear: PayoutsPerYear;
  reinvest: boolean;
  years: number;
}

export interface DripPoint {
  year: number;
  invested: number;
  portfolioValue: number;
  cashDividends: number;
  totalValue: number;
  annualNetDividend: number;
  shares: number;
  sharePrice: number;
  principalMarketValue: number;
  reinvestedDividendsValue: number;
  cumulativeNetDividends: number;
  yieldOnCost: number;
}

export interface DripSummary {
  finalTotalValue: number;
  finalPortfolioValue: number;
  finalCashDividends: number;
  totalInvested: number;
  totalNetGain: number;
  totalReturnPct: number;
  cumulativeNetDividends: number;
  finalAnnualNetDividend: number;
  finalMonthlyNetDividend: number;
  finalYieldOnCost: number;
  finalSharePrice: number;
}

export function calculateDrip(input: DripInput): DripPoint[] {
  const years = Math.max(0, Math.floor(input.years));
  const months = years * 12;
  const payoutEvery = 12 / input.payoutsPerYear;
  const annualGrowthBase = Math.max(0, 1 + input.annualPriceGrowth);
  const monthlyPriceFactor = Math.pow(annualGrowthBase, 1 / 12);

  let price = 100;
  let baseShares = input.initialAmount / price;
  let dripShares = 0;
  let invested = input.initialAmount;
  let cashDividends = 0;
  let cumulativeNetDividends = 0;
  let yearDividendSum = 0;

  const series: DripPoint[] = [];

  for (let m = 1; m <= months; m++) {
    // 1. Aporte mensual
    if (input.monthlyContribution > 0 && price > 0) {
      baseShares += input.monthlyContribution / price;
      invested += input.monthlyContribution;
    }

    // 2. Variación geométrica exacta del precio
    price *= monthlyPriceFactor;

    // 3. Pago de dividendo según frecuencia
    if (m % payoutEvery === 0) {
      const totalShares = baseShares + dripShares;
      const grossDiv = totalShares * price * (input.annualYield / input.payoutsPerYear);
      const netDiv = grossDiv * (1 - input.dividendTaxRate);
      yearDividendSum += netDiv;
      cumulativeNetDividends += netDiv;

      if (input.reinvest && price > 0) {
        dripShares += netDiv / price;
      } else {
        cashDividends += netDiv;
      }
    }

    // 4. Snapshot al cierre de cada año (sin redondeo intermedio)
    if (m % 12 === 0) {
      const shares = baseShares + dripShares;
      const principalMarketValue = baseShares * price;
      const reinvestedDividendsValue = dripShares * price;
      const portfolioValue = shares * price;
      const totalValue = portfolioValue + cashDividends;

      series.push({
        year: m / 12,
        invested,
        portfolioValue,
        cashDividends,
        totalValue,
        annualNetDividend: yearDividendSum,
        shares,
        sharePrice: price,
        principalMarketValue,
        reinvestedDividendsValue,
        cumulativeNetDividends,
        yieldOnCost: invested > 0 ? yearDividendSum / invested : 0,
      });
      yearDividendSum = 0;
    }
  }

  return series;
}

export function summarizeDrip(series: DripPoint[], input: DripInput): DripSummary {
  const last = series[series.length - 1];
  if (!last) {
    return {
      finalTotalValue: input.initialAmount,
      finalPortfolioValue: input.initialAmount,
      finalCashDividends: 0,
      totalInvested: input.initialAmount,
      totalNetGain: 0,
      totalReturnPct: 0,
      cumulativeNetDividends: 0,
      finalAnnualNetDividend: 0,
      finalMonthlyNetDividend: 0,
      finalYieldOnCost: 0,
      finalSharePrice: 100,
    };
  }

  const totalNetGain = last.totalValue - last.invested;
  const totalReturnPct = last.invested > 0 ? totalNetGain / last.invested : 0;

  return {
    finalTotalValue: last.totalValue,
    finalPortfolioValue: last.portfolioValue,
    finalCashDividends: last.cashDividends,
    totalInvested: last.invested,
    totalNetGain,
    totalReturnPct,
    cumulativeNetDividends: last.cumulativeNetDividends,
    finalAnnualNetDividend: last.annualNetDividend,
    finalMonthlyNetDividend: last.annualNetDividend / 12,
    finalYieldOnCost: last.yieldOnCost,
    finalSharePrice: last.sharePrice,
  };
}
