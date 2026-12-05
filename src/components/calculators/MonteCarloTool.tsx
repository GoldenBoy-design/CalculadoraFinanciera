import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  Cpu,
  Dices,
  Loader2,
  ShieldCheck,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  runMonteCarlo,
  type MonteCarloInput,
  type MonteCarloResult,
} from '../../lib/math/montecarlo';
import type {
  MonteCarloWorkerRequest,
  MonteCarloWorkerResponse,
} from '../../workers/montecarlo.worker';
import { formatCompactCurrency, formatCurrency, formatPercent } from '../../lib/format';
import { exportToCsv } from '../../lib/export';
import {
  getSearchParams,
  readBooleanParam,
  readNumberParam,
  syncUrlParams,
} from '../../lib/urlState';
import { useTheme } from '../../lib/useTheme';
import { buildTooltipStyle, getChartPalette, verticalGradient } from '../../lib/chartTheme';
import type { Locale } from '../../lib/i18n';
import { SliderInput } from '../ui/SliderInput';
import { EChartBox, type ChartOption, type EChartBoxHandle } from '../ui/EChartBox';
import { StatCard } from '../ui/StatCard';
import { ActionToolbar } from '../ui/ActionToolbar';
import { SegmentedControl } from '../ui/SegmentedControl';

export interface MonteCarloToolProps {
  lang?: Locale;
}

const DEFAULT_INPUT: MonteCarloInput = {
  initialAmount: 50000,
  monthlyContribution: 800,
  monthlyWithdrawal: 0,
  annualExpectedReturn: 0.085,
  annualVolatility: 0.16,
  annualInflation: 0.025,
  years: 25,
  simulations: 3000,
  targetGoal: 750000,
  adjustForInflation: true,
  seed: 2026,
};

const PRESETS = [
  {
    id: 'growth',
    label: { en: '100% Equity Growth', es: 'Acumulación 100% RV' },
    values: DEFAULT_INPUT,
  },
  {
    id: 'balanced',
    label: { en: 'Balanced 60/40', es: 'Balanceado 60/40' },
    values: {
      initialAmount: 80000,
      monthlyContribution: 600,
      monthlyWithdrawal: 0,
      annualExpectedReturn: 0.072,
      annualVolatility: 0.105,
      annualInflation: 0.025,
      years: 20,
      simulations: 3000,
      targetGoal: 450000,
      adjustForInflation: true,
      seed: 2026,
    },
  },
  {
    id: 'retirement-4pct',
    label: { en: '4% Rule Retirement', es: 'Retiro (Regla 4%)' },
    values: {
      initialAmount: 1000000,
      monthlyContribution: 0,
      monthlyWithdrawal: 3333,
      annualExpectedReturn: 0.07,
      annualVolatility: 0.12,
      annualInflation: 0.025,
      years: 30,
      simulations: 5000,
      targetGoal: 500000,
      adjustForInflation: true,
      seed: 2026,
    },
  },
];

const COPY = {
  en: {
    scenarios: 'Scenarios:',
    loaded: 'Scenario loaded:',
    newSeedBtn: 'New seed',
    newSeedToast: (seed: number) => `New stochastic seed: #${seed}`,
    paramsTitle: 'Stochastic Parameters',
    initialAmount: 'Initial capital',
    monthlyContribution: 'Monthly contribution',
    monthlyWithdrawal: 'Monthly withdrawal',
    withdrawalHint: 'Stress-test retirement drawdowns (e.g., 4% safe withdrawal rule).',
    expectedReturn: 'Expected annual return (μ)',
    volatility: 'Annual volatility (σ)',
    volHint: 'Historical S&P 500 ~15–16%, classic 60/40 portfolio ~10–11%.',
    inflation: 'Annual inflation',
    horizon: 'Time horizon',
    yearsUnit: 'yrs',
    targetGoal: 'Target wealth goal',
    pathsLabel: 'Simulated paths',
    adjustTitle: 'Adjust for inflation',
    adjustSub: "Output in today's real purchasing power",
    runningMsg: (n: string) => `Simulating ${n} paths...`,
    doneMsg: (n: string, ms: string) => `${n} paths completed in ${ms} ms`,
    workerBadge: 'Web Worker active · Zero UI lag',
    localBadge: 'Local execution',
    kpiMedian: 'Median (P50)',
    kpiMean: 'Mean',
    kpiP10: 'Downside (P10)',
    kpiGoal: 'Goal Probability',
    kpiTarget: 'Target',
    kpiSurvival: 'Survival (> $0)',
    kpiP90: 'Upside P90',
    fanTitle: 'Percentile Fan Chart (Geometric Brownian Motion)',
    fanSubReal: "Results deflated to today's purchasing power.",
    fanSubNom: 'Nominal dollars without inflation adjustment.',
    yrPrefix: 'Yr',
    sP90: 'P90 (Optimistic)',
    sP50: 'Median (P50)',
    sP10: 'P10 (Downside)',
    sGoal: 'Target goal',
    histTitle: (y: number) => `Final Wealth Distribution (Year ${y})`,
    histSub: (n: string) => `Histogram across ${n} simulated paths (clipped at P98 for readability).`,
    histTooltipLabel: 'Paths',
    histSeries: 'Frequency',
    csvName: 'montecarlo-simulation',
    csvHeaders: ['Year', 'P10', 'P25', 'Median (P50)', 'P75', 'P90', 'Mean'],
  },
  es: {
    scenarios: 'Escenarios:',
    loaded: 'Escenario cargado:',
    newSeedBtn: 'Nueva semilla',
    newSeedToast: (seed: number) => `Nueva semilla estocástica: #${seed}`,
    paramsTitle: 'Parámetros estocásticos',
    initialAmount: 'Capital inicial',
    monthlyContribution: 'Aporte mensual',
    monthlyWithdrawal: 'Retiro mensual',
    withdrawalHint: 'Simula pruebas de estrés en fase de retiro (ej. regla del 4%).',
    expectedReturn: 'Retorno esperado anual (μ)',
    volatility: 'Volatilidad anual (σ)',
    volHint: 'S&P 500 histórico ~15–16%, cartera 60/40 ~10–11%.',
    inflation: 'Inflación anual',
    horizon: 'Horizonte',
    yearsUnit: 'años',
    targetGoal: 'Meta objetivo',
    pathsLabel: 'Trayectorias a simular',
    adjustTitle: 'Ajustar por inflación',
    adjustSub: 'Poder adquisitivo real de hoy',
    runningMsg: (n: string) => `Simulando ${n} trayectorias...`,
    doneMsg: (n: string, ms: string) => `${n} trayectorias en ${ms} ms`,
    workerBadge: 'Web Worker activo · UI sin bloqueos',
    localBadge: 'Ejecución local',
    kpiMedian: 'Mediana (P50)',
    kpiMean: 'Media',
    kpiP10: 'Pesimista (P10)',
    kpiGoal: 'Probabilidad de Meta',
    kpiTarget: 'Meta',
    kpiSurvival: 'Supervivencia (> $0)',
    kpiP90: 'P90',
    fanTitle: 'Abanico de Percentiles (Movimiento Browniano Geométrico)',
    fanSubReal: 'Resultados deflactados a poder adquisitivo actual.',
    fanSubNom: 'Resultados nominales sin ajuste por inflación.',
    yrPrefix: 'Año',
    sP90: 'P90 (Optimista)',
    sP50: 'Mediana (P50)',
    sP10: 'P10 (Pesimista)',
    sGoal: 'Meta objetivo',
    histTitle: (y: number) => `Distribución del Patrimonio Final (Año ${y})`,
    histSub: (n: string) => `Histograma de los ${n} escenarios simulados (recortado al P98 para mejor escala).`,
    histTooltipLabel: 'Escenarios',
    histSeries: 'Frecuencia',
    csvName: 'simulacion-montecarlo',
    csvHeaders: ['Año', 'P10', 'P25', 'Mediana (P50)', 'P75', 'P90', 'Media'],
  },
} as const;

export function MonteCarloTool({ lang = 'en' }: MonteCarloToolProps) {
  const t = COPY[lang];
  const [input, setInput] = useState<MonteCarloInput>(DEFAULT_INPUT);
  const [activePreset, setActivePreset] = useState<string | null>('growth');
  const [hydrated, setHydrated] = useState(false);
  const [result, setResult] = useState<MonteCarloResult | null>(null);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [running, setRunning] = useState<boolean>(true);
  const [usedWorker, setUsedWorker] = useState<boolean>(true);

  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(0);
  const fanChartRef = useRef<EChartBoxHandle | null>(null);
  const theme = useTheme();
  const palette = useMemo(() => getChartPalette(theme), [theme]);

  useEffect(() => {
    const params = getSearchParams();
    if (params.toString().length > 0) {
      setActivePreset(null);
      setInput({
        initialAmount: readNumberParam(params, 'init', DEFAULT_INPUT.initialAmount, 0, 20000000),
        monthlyContribution: readNumberParam(
          params,
          'dca',
          DEFAULT_INPUT.monthlyContribution,
          0,
          100000,
        ),
        monthlyWithdrawal: readNumberParam(
          params,
          'wdr',
          DEFAULT_INPUT.monthlyWithdrawal,
          0,
          100000,
        ),
        annualExpectedReturn:
          readNumberParam(params, 'ret', DEFAULT_INPUT.annualExpectedReturn * 100, 0, 25) / 100,
        annualVolatility:
          readNumberParam(params, 'vol', DEFAULT_INPUT.annualVolatility * 100, 1, 50) / 100,
        annualInflation:
          readNumberParam(params, 'inf', DEFAULT_INPUT.annualInflation * 100, 0, 10) / 100,
        years: readNumberParam(params, 'yrs', DEFAULT_INPUT.years, 1, 50),
        simulations: readNumberParam(params, 'sims', DEFAULT_INPUT.simulations, 500, 10000),
        targetGoal: readNumberParam(params, 'goal', DEFAULT_INPUT.targetGoal, 0, 50000000),
        adjustForInflation: readBooleanParam(params, 'real', DEFAULT_INPUT.adjustForInflation),
        seed: readNumberParam(params, 'seed', DEFAULT_INPUT.seed ?? 2026, 1, 999999),
      });
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    syncUrlParams({
      init: input.initialAmount,
      dca: input.monthlyContribution,
      wdr: input.monthlyWithdrawal,
      ret: Number((input.annualExpectedReturn * 100).toFixed(2)),
      vol: Number((input.annualVolatility * 100).toFixed(2)),
      inf: Number((input.annualInflation * 100).toFixed(2)),
      yrs: input.years,
      sims: input.simulations,
      goal: input.targetGoal,
      real: input.adjustForInflation,
      seed: input.seed,
    });
  }, [input, hydrated]);

  useEffect(() => {
    if (typeof Worker === 'undefined') {
      setUsedWorker(false);
      return;
    }

    try {
      const worker = new Worker(
        new URL('../../workers/montecarlo.worker.ts', import.meta.url),
        { type: 'module' },
      );

      worker.onmessage = (event: MessageEvent<MonteCarloWorkerResponse>) => {
        if (event.data.id !== reqIdRef.current) return;
        setResult(event.data.result);
        setElapsedMs(event.data.elapsedMs);
        setRunning(false);
      };

      worker.onerror = () => {
        setUsedWorker(false);
        setRunning(false);
      };

      workerRef.current = worker;
      setUsedWorker(true);

      return () => {
        worker.terminate();
        workerRef.current = null;
      };
    } catch {
      setUsedWorker(false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const nextId = ++reqIdRef.current;
    setRunning(true);

    if (workerRef.current && usedWorker) {
      const msg: MonteCarloWorkerRequest = { id: nextId, input };
      workerRef.current.postMessage(msg);
    } else {
      const start = performance.now();
      const computed = runMonteCarlo(input);
      setResult(computed);
      setElapsedMs(performance.now() - start);
      setRunning(false);
    }
  }, [input, hydrated, usedWorker]);

  const fanChartOption = useMemo<ChartOption>(() => {
    if (!result) return {};
    const years = result.series.map((p) => `${t.yrPrefix} ${p.year}`);

    return {
      tooltip: {
        trigger: 'axis',
        ...buildTooltipStyle(palette),
        valueFormatter: (val) => formatCurrency(Number(val)),
      },
      legend: { top: 0, textStyle: { color: palette.legendText, fontSize: 12 } },
      grid: { left: 16, right: 16, top: 46, bottom: 20, containLabel: true },
      xAxis: {
        type: 'category',
        data: years,
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.axisLabel, fontSize: 11, fontFamily: 'JetBrains Mono' },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: palette.axisLabel,
          fontSize: 11,
          fontFamily: 'JetBrains Mono',
          formatter: (v: number) => formatCompactCurrency(v),
        },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: [
        {
          name: t.sP90,
          type: 'line',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.emerald },
          lineStyle: { width: 1.6, type: 'dashed' },
          data: result.series.map((p) => p.p90),
        },
        {
          name: 'P75',
          type: 'line',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.violet },
          lineStyle: { width: 1.6 },
          areaStyle: {
            color: verticalGradient('rgba(167, 139, 250, 0.22)', 'rgba(167, 139, 250, 0.01)'),
          },
          data: result.series.map((p) => p.p75),
        },
        {
          name: t.sP50,
          type: 'line',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.indigo },
          lineStyle: { width: 3 },
          data: result.series.map((p) => p.p50),
        },
        {
          name: 'P25',
          type: 'line',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.amber },
          lineStyle: { width: 1.6 },
          data: result.series.map((p) => p.p25),
        },
        {
          name: t.sP10,
          type: 'line',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.rose },
          lineStyle: { width: 2, type: 'dashed' },
          data: result.series.map((p) => p.p10),
        },
        ...(input.targetGoal > 0
          ? [
              {
                name: t.sGoal,
                type: 'line' as const,
                symbol: 'none',
                itemStyle: { color: palette.sky },
                lineStyle: { width: 1.5, type: 'dotted' as const },
                data: years.map(() => input.targetGoal),
              },
            ]
          : []),
      ],
    };
  }, [result, input.targetGoal, palette, t]);

  const histogramOption = useMemo<ChartOption>(() => {
    if (!result) return {};
    return {
      tooltip: {
        trigger: 'axis',
        ...buildTooltipStyle(palette),
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? params : [params];
          const first = arr[0] as { dataIndex?: number } | undefined;
          const bucket =
            first?.dataIndex !== undefined ? result.histogram[first.dataIndex] : null;
          if (!bucket) return '';
          const pct = ((bucket.count / result.simulations) * 100).toFixed(1);
          return `<strong>${formatCompactCurrency(bucket.min)} – ${formatCompactCurrency(bucket.max)}</strong><br/>${t.histTooltipLabel}: ${bucket.count} (${pct}%)`;
        },
      },
      grid: { left: 16, right: 16, top: 20, bottom: 28, containLabel: true },
      xAxis: {
        type: 'category',
        data: result.histogram.map((b) => formatCompactCurrency((b.min + b.max) / 2)),
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: {
          color: palette.axisLabel,
          fontSize: 10,
          rotate: 25,
          fontFamily: 'JetBrains Mono',
        },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: palette.axisLabel, fontSize: 11, fontFamily: 'JetBrains Mono' },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: [
        {
          name: t.histSeries,
          type: 'bar',
          itemStyle: {
            color: verticalGradient('#818cf8', '#4f46e5'),
            borderRadius: [5, 5, 0, 0],
          },
          data: result.histogram.map((b) => b.count),
        },
      ],
    };
  }, [result, palette, t]);

  const handleExportCsv = () => {
    if (!result) return;
    exportToCsv(
      t.csvName,
      [...t.csvHeaders],
      result.series.map((p) => [
        p.year,
        p.p10.toFixed(2),
        p.p25.toFixed(2),
        p.p50.toFixed(2),
        p.p75.toFixed(2),
        p.p90.toFixed(2),
        p.mean.toFixed(2),
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t.scenarios}
          </span>
          {PRESETS.map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setInput(preset.values);
                  setActivePreset(preset.id);
                  toast.success(`${t.loaded} ${preset.label[lang]}`);
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? 'border-violet-500/60 bg-violet-500/18 text-violet-300 [.light_&]:text-violet-800'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-violet-500/40 hover:text-[var(--text-primary)]'
                }`}
              >
                {preset.label[lang]}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const nextSeed = Math.floor(Math.random() * 900000) + 1000;
              setInput((s) => ({ ...s, seed: nextSeed }));
              toast(t.newSeedToast(nextSeed));
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/15 px-3 py-1.5 text-xs font-bold text-violet-300 [.light_&]:text-violet-800 hover:bg-violet-500/25 transition cursor-pointer"
          >
            <Dices className="h-3.5 w-3.5" />
            {t.newSeedBtn}
          </button>
          <ActionToolbar
            lang={lang}
            onExportCsv={result ? handleExportCsv : undefined}
            onExportPng={
              result ? () => fanChartRef.current?.exportPng(`${t.csvName}-percentiles.png`) : undefined
            }
            onReset={() => {
              setInput(DEFAULT_INPUT);
              setActivePreset('growth');
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="finlab-panel lg:col-span-4 space-y-5 rounded-3xl p-5 sm:p-6">
          <h2 className="border-b border-[var(--border-subtle)] pb-3 font-mono-num text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
            {t.paramsTitle}
          </h2>

          <SliderInput
            label={t.initialAmount}
            value={input.initialAmount}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, initialAmount: v }));
            }}
            min={0}
            max={10000000}
            sliderMax={1500000}
            step={5000}
            prefix="$"
          />

          <SliderInput
            label={t.monthlyContribution}
            value={input.monthlyContribution}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, monthlyContribution: v }));
            }}
            min={0}
            max={50000}
            sliderMax={5000}
            step={100}
            prefix="$"
          />

          <SliderInput
            label={t.monthlyWithdrawal}
            value={input.monthlyWithdrawal}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, monthlyWithdrawal: v }));
            }}
            min={0}
            max={50000}
            sliderMax={10000}
            step={100}
            prefix="$"
            hint={t.withdrawalHint}
          />

          <SliderInput
            label={t.expectedReturn}
            value={Number((input.annualExpectedReturn * 100).toFixed(2))}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, annualExpectedReturn: v / 100 }));
            }}
            min={1}
            max={18}
            step={0.25}
            suffix="%"
          />

          <SliderInput
            label={t.volatility}
            value={Number((input.annualVolatility * 100).toFixed(2))}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, annualVolatility: v / 100 }));
            }}
            min={2}
            max={35}
            step={0.5}
            suffix="%"
            hint={t.volHint}
          />

          <SliderInput
            label={t.inflation}
            value={Number((input.annualInflation * 100).toFixed(2))}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, annualInflation: v / 100 }));
            }}
            min={0}
            max={8}
            step={0.25}
            suffix="%"
          />

          <SliderInput
            label={t.horizon}
            value={input.years}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, years: Math.round(v) }));
            }}
            min={5}
            max={45}
            step={1}
            suffix={t.yearsUnit}
          />

          <SliderInput
            label={t.targetGoal}
            value={input.targetGoal}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, targetGoal: v }));
            }}
            min={0}
            max={10000000}
            sliderMax={2000000}
            step={25000}
            prefix="$"
          />

          <div className="space-y-2">
            <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
              {t.pathsLabel}
            </span>
            <SegmentedControl
              value={input.simulations}
              onChange={(n) => setInput((s) => ({ ...s, simulations: n }))}
              options={[
                { value: 2000, label: '2,000' },
                { value: 5000, label: '5,000' },
                { value: 10000, label: '10,000' },
              ]}
            />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
            <div>
              <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                {t.adjustTitle}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">{t.adjustSub}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={input.adjustForInflation}
              onClick={() =>
                setInput((s) => ({ ...s, adjustForInflation: !s.adjustForInflation }))
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                input.adjustForInflation ? 'bg-emerald-500' : 'bg-slate-600/60'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                  input.adjustForInflation ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <div className="finlab-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs text-[var(--text-secondary)]">
            <div className="flex items-center gap-2 font-mono-num">
              {running ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-400" />
              ) : (
                <Cpu className="h-3.5 w-3.5 text-emerald-400" />
              )}
              <span>
                {running
                  ? t.runningMsg(input.simulations.toLocaleString('en-US'))
                  : t.doneMsg(input.simulations.toLocaleString('en-US'), elapsedMs.toFixed(0))}
              </span>
            </div>
            <span className="font-mono-num text-[11px] font-semibold text-violet-300 [.light_&]:text-violet-700">
              {usedWorker ? t.workerBadge : t.localBadge}
            </span>
          </div>

          {result && (
            <>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label={t.kpiMedian}
                  value={formatCurrency(result.finalP50)}
                  sublabel={`${t.kpiMean}: ${formatCurrency(result.finalMean)}`}
                  tone="accent"
                  icon={<TrendingUp className="h-4 w-4" />}
                />
                <StatCard
                  label={t.kpiP10}
                  value={formatCurrency(result.finalP10)}
                  sublabel={`P25: ${formatCurrency(result.finalP25)}`}
                  tone="warning"
                  icon={<TrendingDown className="h-4 w-4" />}
                />
                <StatCard
                  label={t.kpiGoal}
                  value={formatPercent(result.goalSuccessRate)}
                  sublabel={`${t.kpiTarget}: ${formatCompactCurrency(input.targetGoal)}`}
                  tone={result.goalSuccessRate >= 0.7 ? 'positive' : 'negative'}
                  icon={<Target className="h-4 w-4" />}
                />
                <StatCard
                  label={t.kpiSurvival}
                  value={formatPercent(result.survivalRate)}
                  sublabel={`${t.kpiP90}: ${formatCompactCurrency(result.finalP90)}`}
                  tone={result.survivalRate >= 0.9 ? 'positive' : 'warning'}
                  icon={<ShieldCheck className="h-4 w-4" />}
                />
              </div>

              <div className="finlab-panel rounded-3xl p-5 sm:p-6">
                <div className="mb-3">
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{t.fanTitle}</h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {input.adjustForInflation ? t.fanSubReal : t.fanSubNom}
                  </p>
                </div>
                <EChartBox ref={fanChartRef} option={fanChartOption} height={375} />
              </div>

              <div className="finlab-panel rounded-3xl p-5 sm:p-6">
                <div className="mb-3">
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {t.histTitle(input.years)}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {t.histSub(result.simulations.toLocaleString('en-US'))}
                  </p>
                </div>
                <EChartBox option={histogramOption} height={240} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
