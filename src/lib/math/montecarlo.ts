export interface MonteCarloInput {
  initialAmount: number;
  monthlyContribution: number;
  monthlyWithdrawal: number;
  annualExpectedReturn: number; // ej. 0.08
  annualVolatility: number;     // ej. 0.16
  annualInflation: number;      // ej. 0.025 (para deflactar resultados si se desea valor real)
  years: number;
  simulations: number;          // ej. 2000 - 10000
  targetGoal: number;           // Meta para calcular probabilidad de éxito
  adjustForInflation: boolean;
  seed?: number;
}

export interface MonteCarloYearPoint {
  year: number;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  mean: number;
}

export interface HistogramBucket {
  min: number;
  max: number;
  count: number;
}

export interface MonteCarloResult {
  simulations: number;
  years: number;
  series: MonteCarloYearPoint[];
  finalP10: number;
  finalP25: number;
  finalP50: number;
  finalP75: number;
  finalP90: number;
  finalMean: number;
  goalSuccessRate: number; // 0..1
  survivalRate: number;    // 0..1 (% de trayectorias > 0 al final)
  histogram: HistogramBucket[];
}

/**
 * PRNG determinista Mulberry32 (rápido y reproducible en tests y Web Workers).
 */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function percentile(sorted: Float64Array, p: number): number {
  const n = sorted.length;
  if (n === 0) return 0;
  const idx = p * (n - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  const frac = idx - lo;
  return sorted[lo] + (sorted[hi] - sorted[lo]) * frac;
}

export function runMonteCarlo(input: MonteCarloInput): MonteCarloResult {
  const years = Math.max(1, Math.min(60, Math.floor(input.years)));
  const simulations = Math.max(100, Math.min(20000, Math.floor(input.simulations)));
  const dt = 1 / 12;

  const mu = input.annualExpectedReturn;
  const sigma = Math.max(0, input.annualVolatility);
  const drift = (mu - 0.5 * sigma * sigma) * dt;
  const volStep = sigma * Math.sqrt(dt);

  const seed = input.seed ?? Math.floor(Date.now() % 2147483647);
  const rand = createRng(seed);

  // Almacenar valores por año en TypedArrays planos para eficiencia en memoria
  const yearlySnapshots: Float64Array[] = Array.from(
    { length: years + 1 },
    () => new Float64Array(simulations),
  );

  // Box-Muller con pareja en caché
  let hasSpare = false;
  let spare = 0;
  const nextNormal = (): number => {
    if (hasSpare) {
      hasSpare = false;
      return spare;
    }
    let u = 0;
    let v = 0;
    while (u <= 1e-12) u = rand();
    v = rand();
    const mag = Math.sqrt(-2 * Math.log(u));
    const angle = 2 * Math.PI * v;
    spare = mag * Math.sin(angle);
    hasSpare = true;
    return mag * Math.cos(angle);
  };

  const monthlyInflationFactor = Math.pow(1 + input.annualInflation, 1 / 12);

  for (let s = 0; s < simulations; s++) {
    let balance = Math.max(0, input.initialAmount);
    yearlySnapshots[0][s] = balance;

    let inflationMult = 1;
    for (let y = 1; y <= years; y++) {
      for (let m = 1; m <= 12; m++) {
        inflationMult *= monthlyInflationFactor;
        const z = nextNormal();
        const monthlyFactor = Math.exp(drift + volStep * z);

        // Si se ajusta por inflación, aportes y retiros escalan en nominal y al final se deflactan
        const contribution = input.adjustForInflation
          ? input.monthlyContribution * inflationMult
          : input.monthlyContribution;
        const withdrawal = input.adjustForInflation
          ? input.monthlyWithdrawal * inflationMult
          : input.monthlyWithdrawal;

        balance = balance * monthlyFactor + contribution - withdrawal;
        if (balance < 0) balance = 0;
      }

      yearlySnapshots[y][s] = input.adjustForInflation
        ? balance / inflationMult
        : balance;
    }
  }

  const series: MonteCarloYearPoint[] = [];

  for (let y = 0; y <= years; y++) {
    const arr = yearlySnapshots[y];
    arr.sort();

    let sum = 0;
    for (let i = 0; i < simulations; i++) sum += arr[i];

    series.push({
      year: y,
      p10: percentile(arr, 0.1),
      p25: percentile(arr, 0.25),
      p50: percentile(arr, 0.5),
      p75: percentile(arr, 0.75),
      p90: percentile(arr, 0.9),
      mean: sum / simulations,
    });
  }

  const finalSorted = yearlySnapshots[years];
  let reachedGoal = 0;
  let survived = 0;

  for (let i = 0; i < simulations; i++) {
    const val = finalSorted[i];
    if (val >= input.targetGoal) reachedGoal++;
    if (val > 0) survived++;
  }

  // Histograma recortado al percentil 98 para evitar que outliers extremos aplanen las barras
  const minVal = finalSorted[0] ?? 0;
  const maxVal = Math.max(minVal + 1, percentile(finalSorted, 0.98));
  const bucketCount = 16;
  const bucketWidth = (maxVal - minVal) / bucketCount;
  const histogram: HistogramBucket[] = Array.from({ length: bucketCount }, (_, i) => ({
    min: minVal + i * bucketWidth,
    max: minVal + (i + 1) * bucketWidth,
    count: 0,
  }));

  for (let i = 0; i < simulations; i++) {
    const val = finalSorted[i];
    const rawIdx = Math.floor((val - minVal) / bucketWidth);
    const idx = Math.max(0, Math.min(bucketCount - 1, rawIdx));
    histogram[idx].count++;
  }

  const finalPoint = series[series.length - 1];

  return {
    simulations,
    years,
    series,
    finalP10: finalPoint.p10,
    finalP25: finalPoint.p25,
    finalP50: finalPoint.p50,
    finalP75: finalPoint.p75,
    finalP90: finalPoint.p90,
    finalMean: finalPoint.mean,
    goalSuccessRate: reachedGoal / simulations,
    survivalRate: survived / simulations,
    histogram,
  };
}
