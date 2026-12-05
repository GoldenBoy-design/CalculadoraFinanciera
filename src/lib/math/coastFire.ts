export interface CoastFireInput {
  currentAge: number;
  retirementAge: number;
  currentInvested: number;
  monthlyContribution: number;
  annualRetirementSpending: number; // En dólares de hoy
  safeWithdrawalRate: number;       // ej. 0.04 para 4%
  annualNominalReturn: number;      // ej. 0.08 para 8%
  annualInflation: number;          // ej. 0.03 para 3%
}

export interface CoastFirePoint {
  age: number;
  yearOffset: number;
  investedReal: number;
  projectedReal: number;
  projectedNominal: number;
  coastOnlyReal: number;
  coastOnlyNominal: number;
  coastTargetReal: number;
  coastTargetNominal: number;
  fireNumberReal: number;
  fireNumberNominal: number;
}

export interface CoastFireResult {
  realAnnualReturn: number;
  fireNumberReal: number;
  fireNumberNominalAtRetirement: number;
  coastNumberTodayReal: number;
  alreadyCoastFire: boolean;
  coastFireGapToday: number;
  coastFireAge: number | null;
  fullFireAge: number | null;
  projectedAtRetirementReal: number;
  projectedAtRetirementNominal: number;
  coastOnlyAtRetirementReal: number;
  sustainableAnnualWithdrawalReal: number;
  series: CoastFirePoint[];
}

export function calculateCoastFire(input: CoastFireInput): CoastFireResult {
  const currentAge = Math.max(18, Math.floor(input.currentAge));
  const retirementAge = Math.max(currentAge + 1, Math.floor(input.retirementAge));
  const yearsToRetirement = retirementAge - currentAge;

  // Ecuación de Fisher para rentabilidad real exacta
  const realAnnualReturn =
    (1 + input.annualNominalReturn) / (1 + input.annualInflation) - 1;

  const swr = Math.max(0.005, input.safeWithdrawalRate);
  const fireNumberReal = input.annualRetirementSpending / swr;
  const inflationToRetirement = Math.pow(1 + input.annualInflation, yearsToRetirement);
  const fireNumberNominalAtRetirement = fireNumberReal * inflationToRetirement;

  const coastNumberTodayReal =
    fireNumberReal / Math.pow(1 + realAnnualReturn, yearsToRetirement);

  const monthlyRealFactor = Math.pow(Math.max(0, 1 + realAnnualReturn), 1 / 12);

  let projectedReal = input.currentInvested;
  let coastOnlyReal = input.currentInvested;
  let investedReal = input.currentInvested;

  let coastFireAge: number | null =
    projectedReal >= coastNumberTodayReal ? currentAge : null;
  let fullFireAge: number | null =
    projectedReal >= fireNumberReal ? currentAge : null;

  const series: CoastFirePoint[] = [
    {
      age: currentAge,
      yearOffset: 0,
      investedReal,
      projectedReal,
      projectedNominal: projectedReal,
      coastOnlyReal,
      coastOnlyNominal: coastOnlyReal,
      coastTargetReal: coastNumberTodayReal,
      coastTargetNominal: coastNumberTodayReal,
      fireNumberReal,
      fireNumberNominal: fireNumberReal,
    },
  ];

  for (let y = 1; y <= yearsToRetirement; y++) {
    for (let m = 1; m <= 12; m++) {
      projectedReal = projectedReal * monthlyRealFactor + input.monthlyContribution;
      coastOnlyReal *= monthlyRealFactor;
      investedReal += input.monthlyContribution;
    }

    const age = currentAge + y;
    const remainingYears = retirementAge - age;
    const inflationFactor = Math.pow(1 + input.annualInflation, y);
    const coastTargetReal =
      fireNumberReal / Math.pow(1 + realAnnualReturn, remainingYears);

    if (coastFireAge === null && projectedReal >= coastTargetReal) {
      coastFireAge = age;
    }
    if (fullFireAge === null && projectedReal >= fireNumberReal) {
      fullFireAge = age;
    }

    series.push({
      age,
      yearOffset: y,
      investedReal,
      projectedReal,
      projectedNominal: projectedReal * inflationFactor,
      coastOnlyReal,
      coastOnlyNominal: coastOnlyReal * inflationFactor,
      coastTargetReal,
      coastTargetNominal: coastTargetReal * inflationFactor,
      fireNumberReal,
      fireNumberNominal: fireNumberReal * inflationFactor,
    });
  }

  const last = series[series.length - 1];

  return {
    realAnnualReturn,
    fireNumberReal,
    fireNumberNominalAtRetirement,
    coastNumberTodayReal,
    alreadyCoastFire: input.currentInvested >= coastNumberTodayReal,
    coastFireGapToday: Math.max(0, coastNumberTodayReal - input.currentInvested),
    coastFireAge,
    fullFireAge,
    projectedAtRetirementReal: last.projectedReal,
    projectedAtRetirementNominal: last.projectedNominal,
    coastOnlyAtRetirementReal: last.coastOnlyReal,
    sustainableAnnualWithdrawalReal: last.projectedReal * swr,
    series,
  };
}
