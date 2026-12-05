export interface FeeDragInput {
  initialAmount: number;
  monthlyContribution: number;
  annualGrossReturn: number; // ej. 0.08 para 8%
  lowExpenseRatio: number;   // ej. 0.0003 para 0.03% (ETF indexado)
  highExpenseRatio: number;  // ej. 0.0125 para 1.25% (fondo activo)
  years: number;
}

export interface FeeDragPoint {
  year: number;
  invested: number;
  grossValue: number;
  lowFeeValue: number;
  highFeeValue: number;
  cumulativeDirectFeesLow: number;
  cumulativeDirectFeesHigh: number;
  totalDragLow: number;       // grossValue - lowFeeValue
  totalDragHigh: number;      // grossValue - highFeeValue
  savingsWithLowFee: number;  // lowFeeValue - highFeeValue
}

export interface FeeDragSummary {
  totalInvested: number;
  finalGrossValue: number;
  finalLowFeeValue: number;
  finalHighFeeValue: number;
  savingsWithLowFee: number;
  directFeesLow: number;
  directFeesHigh: number;
  opportunityCostHigh: number;
  percentWealthLostHigh: number;
  percentWealthLostLow: number;
}

export function calculateFeeDrag(input: FeeDragInput): FeeDragPoint[] {
  const years = Math.max(0, Math.floor(input.years));
  const months = years * 12;

  const monthlyGrossFactor = Math.pow(Math.max(0, 1 + input.annualGrossReturn), 1 / 12);
  const monthlyFeeRateLow = 1 - Math.pow(Math.max(0, 1 - input.lowExpenseRatio), 1 / 12);
  const monthlyFeeRateHigh = 1 - Math.pow(Math.max(0, 1 - input.highExpenseRatio), 1 / 12);

  let invested = input.initialAmount;
  let grossValue = input.initialAmount;
  let lowFeeValue = input.initialAmount;
  let highFeeValue = input.initialAmount;
  let cumulativeDirectFeesLow = 0;
  let cumulativeDirectFeesHigh = 0;

  const series: FeeDragPoint[] = [];

  for (let m = 1; m <= months; m++) {
    if (input.monthlyContribution > 0) {
      invested += input.monthlyContribution;
      grossValue += input.monthlyContribution;
      lowFeeValue += input.monthlyContribution;
      highFeeValue += input.monthlyContribution;
    }

    grossValue *= monthlyGrossFactor;

    lowFeeValue *= monthlyGrossFactor;
    const feeLow = lowFeeValue * monthlyFeeRateLow;
    lowFeeValue -= feeLow;
    cumulativeDirectFeesLow += feeLow;

    highFeeValue *= monthlyGrossFactor;
    const feeHigh = highFeeValue * monthlyFeeRateHigh;
    highFeeValue -= feeHigh;
    cumulativeDirectFeesHigh += feeHigh;

    if (m % 12 === 0) {
      series.push({
        year: m / 12,
        invested,
        grossValue,
        lowFeeValue,
        highFeeValue,
        cumulativeDirectFeesLow,
        cumulativeDirectFeesHigh,
        totalDragLow: grossValue - lowFeeValue,
        totalDragHigh: grossValue - highFeeValue,
        savingsWithLowFee: lowFeeValue - highFeeValue,
      });
    }
  }

  return series;
}

export function summarizeFeeDrag(series: FeeDragPoint[], input: FeeDragInput): FeeDragSummary {
  const last = series[series.length - 1];
  if (!last) {
    return {
      totalInvested: input.initialAmount,
      finalGrossValue: input.initialAmount,
      finalLowFeeValue: input.initialAmount,
      finalHighFeeValue: input.initialAmount,
      savingsWithLowFee: 0,
      directFeesLow: 0,
      directFeesHigh: 0,
      opportunityCostHigh: 0,
      percentWealthLostHigh: 0,
      percentWealthLostLow: 0,
    };
  }

  return {
    totalInvested: last.invested,
    finalGrossValue: last.grossValue,
    finalLowFeeValue: last.lowFeeValue,
    finalHighFeeValue: last.highFeeValue,
    savingsWithLowFee: last.savingsWithLowFee,
    directFeesLow: last.cumulativeDirectFeesLow,
    directFeesHigh: last.cumulativeDirectFeesHigh,
    opportunityCostHigh: Math.max(0, last.totalDragHigh - last.cumulativeDirectFeesHigh),
    percentWealthLostHigh: last.grossValue > 0 ? last.totalDragHigh / last.grossValue : 0,
    percentWealthLostLow: last.grossValue > 0 ? last.totalDragLow / last.grossValue : 0,
  };
}
