import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ChevronDown, ChevronUp, Percent, Scissors, ShieldCheck, Wallet } from 'lucide-react';
import {
  calculateFeeDrag,
  summarizeFeeDrag,
  type FeeDragInput,
} from '../../lib/math/feeDrag';
import { formatCompactCurrency, formatCurrency, formatPercent } from '../../lib/format';
import { exportToCsv } from '../../lib/export';
import { getSearchParams, readNumberParam, syncUrlParams } from '../../lib/urlState';
import { useTheme } from '../../lib/useTheme';
import { buildTooltipStyle, getChartPalette, verticalGradient } from '../../lib/chartTheme';
import type { Locale } from '../../lib/i18n';
import { SliderInput } from '../ui/SliderInput';
import { EChartBox, type ChartOption, type EChartBoxHandle } from '../ui/EChartBox';
import { StatCard } from '../ui/StatCard';
import { ActionToolbar } from '../ui/ActionToolbar';

export interface FeeDragCalculatorProps {
  lang?: Locale;
}

const DEFAULT_INPUT: FeeDragInput = {
  initialAmount: 25000,
  monthlyContribution: 500,
  annualGrossReturn: 0.08,
  lowExpenseRatio: 0.0003,
  highExpenseRatio: 0.0125,
  years: 30,
};

const PRESETS = [
  {
    id: 'voo-vs-active',
    label: {
      en: 'VOO (0.03%) vs Active Fund (1.25%)',
      es: 'VOO (0.03%) vs Fondo Activo (1.25%)',
    },
    values: DEFAULT_INPUT,
  },
  {
    id: 'index-vs-bank',
    label: {
      en: 'Index ETF (0.07%) vs Advisor (2.0%)',
      es: 'Indexado (0.07%) vs Banca Tradicional (2.0%)',
    },
    values: {
      initialAmount: 50000,
      monthlyContribution: 800,
      annualGrossReturn: 0.08,
      lowExpenseRatio: 0.0007,
      highExpenseRatio: 0.02,
      years: 25,
    },
  },
  {
    id: 'core-vs-thematic',
    label: {
      en: 'Core ETF (0.03%) vs Thematic (0.75%)',
      es: 'ETF Core (0.03%) vs Temático (0.75%)',
    },
    values: {
      initialAmount: 15000,
      monthlyContribution: 400,
      annualGrossReturn: 0.09,
      lowExpenseRatio: 0.0003,
      highExpenseRatio: 0.0075,
      years: 20,
    },
  },
];

const COPY = {
  en: {
    comparisons: 'Comparisons:',
    loaded: 'Comparison loaded:',
    paramsTitle: 'Cost Parameters',
    initialAmount: 'Initial investment',
    monthlyContribution: 'Monthly contribution',
    grossReturn: 'Expected annual gross return',
    lowTer: 'Low-cost ETF expense ratio (TER)',
    lowTerHint: 'e.g., VOO / VTI = 0.03%, SCHD = 0.06%.',
    highTer: 'High-fee fund expense ratio (TER)',
    highTerHint: 'Active mutual funds & wrap accounts often charge 1.0%–2.2%.',
    horizon: 'Time horizon',
    yearsUnit: 'yrs',
    kpiLow: 'Low-Cost ETF',
    kpiHigh: 'High-Fee Fund',
    kpiFees: 'Direct fees',
    kpiSavings: 'Low-Cost Savings',
    kpiOpp: 'Lost compounding',
    kpiLost: 'Wealth Eroded',
    kpiVsLow: (pct: string) => `vs ${pct} on low-cost ETF`,
    callout: (direct: string, opp: string) =>
      `The high-fee fund takes ${direct} in direct fees and costs you another ${opp} in lost compound growth.`,
    chartTitle: 'Compounded Impact of Expense Ratios (TER)',
    chartSub: (ret: string) => `Comparing portfolio values under the same ${ret} gross annual return.`,
    yrPrefix: 'Yr',
    sGross: 'Zero-fee baseline (0.00%)',
    sLow: (ter: string) => `Low-cost ETF (${ter}%)`,
    sHigh: (ter: string) => `High-fee fund (${ter}%)`,
    tableToggle: (n: number) => `Year-by-year fee comparison (${n} years)`,
    colYear: 'Year',
    colInvested: 'Contributed',
    colLow: 'Low-Cost ETF',
    colHigh: 'High-Fee Fund',
    colDiff: 'Difference',
    csvName: 'etf-fee-drag',
    csvHeaders: [
      'Year',
      'Contributed',
      'Zero Fees',
      'Low-Cost ETF',
      'High-Fee Fund',
      'Cumulative Savings',
      'Direct Fees Paid (High-Fee)',
    ],
  },
  es: {
    comparisons: 'Comparativas:',
    loaded: 'Comparativa cargada:',
    paramsTitle: 'Parámetros de costos',
    initialAmount: 'Capital inicial',
    monthlyContribution: 'Aporte mensual',
    grossReturn: 'Retorno bruto anual esperado',
    lowTer: 'TER ETF bajo costo',
    lowTerHint: 'Ej. VOO / VTI = 0.03%, SCHD = 0.06%.',
    highTer: 'TER Fondo caro',
    highTerHint: 'Fondos activos o banca tradicional suelen cobrar 1.0%–2.2%.',
    horizon: 'Horizonte',
    yearsUnit: 'años',
    kpiLow: 'ETF Bajo Costo',
    kpiHigh: 'Fondo Caro',
    kpiFees: 'Comisiones',
    kpiSavings: 'Ahorro con Bajo Costo',
    kpiOpp: 'Oportunidad',
    kpiLost: 'Riqueza Erosionada',
    kpiVsLow: (pct: string) => `vs ${pct} en bajo costo`,
    callout: (direct: string, opp: string) =>
      `En el fondo caro pagas ${direct} en comisiones directas y pierdes otros ${opp} en interés compuesto que ese capital habría generado.`,
    chartTitle: 'Impacto Compuesto de las Comisiones (TER)',
    chartSub: (ret: string) => `Comparativa con la misma rentabilidad bruta anual del ${ret}.`,
    yrPrefix: 'Año',
    sGross: 'Sin comisiones (0.00%)',
    sLow: (ter: string) => `ETF bajo costo (${ter}%)`,
    sHigh: (ter: string) => `Fondo caro (${ter}%)`,
    tableToggle: (n: number) => `Tabla comparativa año a año (${n} años)`,
    colYear: 'Año',
    colInvested: 'Aportado',
    colLow: 'ETF Bajo Costo',
    colHigh: 'Fondo Caro',
    colDiff: 'Diferencia',
    csvName: 'fee-drag-comisiones',
    csvHeaders: [
      'Año',
      'Aportado',
      'Sin Comisiones',
      'ETF Bajo Costo',
      'Fondo Caro',
      'Diferencia Acumulada',
      'Comisiones Directas (Fondo Caro)',
    ],
  },
} as const;

export function FeeDragCalculator({ lang = 'en' }: FeeDragCalculatorProps) {
  const t = COPY[lang];
  const [input, setInput] = useState<FeeDragInput>(DEFAULT_INPUT);
  const [activePreset, setActivePreset] = useState<string | null>('voo-vs-active');
  const [hydrated, setHydrated] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const chartRef = useRef<EChartBoxHandle | null>(null);
  const theme = useTheme();
  const palette = useMemo(() => getChartPalette(theme), [theme]);

  useEffect(() => {
    const params = getSearchParams();
    if (params.toString().length > 0) {
      setActivePreset(null);
      setInput({
        initialAmount: readNumberParam(params, 'init', DEFAULT_INPUT.initialAmount, 0, 10000000),
        monthlyContribution: readNumberParam(
          params,
          'dca',
          DEFAULT_INPUT.monthlyContribution,
          0,
          100000,
        ),
        annualGrossReturn:
          readNumberParam(params, 'ret', DEFAULT_INPUT.annualGrossReturn * 100, 0, 25) / 100,
        lowExpenseRatio:
          readNumberParam(params, 'low', DEFAULT_INPUT.lowExpenseRatio * 100, 0, 5) / 100,
        highExpenseRatio:
          readNumberParam(params, 'high', DEFAULT_INPUT.highExpenseRatio * 100, 0, 5) / 100,
        years: readNumberParam(params, 'yrs', DEFAULT_INPUT.years, 1, 50),
      });
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    syncUrlParams({
      init: input.initialAmount,
      dca: input.monthlyContribution,
      ret: Number((input.annualGrossReturn * 100).toFixed(2)),
      low: Number((input.lowExpenseRatio * 100).toFixed(2)),
      high: Number((input.highExpenseRatio * 100).toFixed(2)),
      yrs: input.years,
    });
  }, [input, hydrated]);

  const series = useMemo(() => calculateFeeDrag(input), [input]);
  const summary = useMemo(() => summarizeFeeDrag(series, input), [series, input]);

  const chartOption = useMemo<ChartOption>(
    () => ({
      tooltip: {
        trigger: 'axis',
        ...buildTooltipStyle(palette),
        valueFormatter: (val) => formatCurrency(Number(val)),
      },
      legend: { top: 0, textStyle: { color: palette.legendText, fontSize: 12 } },
      grid: { left: 16, right: 16, top: 46, bottom: 20, containLabel: true },
      xAxis: {
        type: 'category',
        data: series.map((p) => `${t.yrPrefix} ${p.year}`),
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
          name: t.sGross,
          type: 'line',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.slate },
          lineStyle: { width: 1.5, type: 'dashed' },
          data: series.map((p) => p.grossValue),
        },
        {
          name: t.sLow((input.lowExpenseRatio * 100).toFixed(2)),
          type: 'line',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.emerald },
          lineStyle: { width: 3 },
          areaStyle: {
            color: verticalGradient('rgba(16, 185, 129, 0.28)', 'rgba(16, 185, 129, 0.01)'),
          },
          data: series.map((p) => p.lowFeeValue),
        },
        {
          name: t.sHigh((input.highExpenseRatio * 100).toFixed(2)),
          type: 'line',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.rose },
          lineStyle: { width: 2.5 },
          areaStyle: {
            color: verticalGradient('rgba(244, 63, 94, 0.18)', 'rgba(244, 63, 94, 0.01)'),
          },
          data: series.map((p) => p.highFeeValue),
        },
      ],
    }),
    [series, input.lowExpenseRatio, input.highExpenseRatio, palette, t],
  );

  const handleExportCsv = () => {
    exportToCsv(
      t.csvName,
      [...t.csvHeaders],
      series.map((p) => [
        p.year,
        p.invested.toFixed(2),
        p.grossValue.toFixed(2),
        p.lowFeeValue.toFixed(2),
        p.highFeeValue.toFixed(2),
        p.savingsWithLowFee.toFixed(2),
        p.cumulativeDirectFeesHigh.toFixed(2),
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t.comparisons}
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
                    ? 'border-rose-500/50 bg-rose-500/15 text-rose-300 [.light_&]:text-rose-800'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-rose-500/40 hover:text-[var(--text-primary)]'
                }`}
              >
                {preset.label[lang]}
              </button>
            );
          })}
        </div>
        <ActionToolbar
          lang={lang}
          onExportCsv={handleExportCsv}
          onExportPng={() => chartRef.current?.exportPng(`${t.csvName}.png`)}
          onReset={() => {
            setInput(DEFAULT_INPUT);
            setActivePreset('voo-vs-active');
          }}
        />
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
            max={5000000}
            sliderMax={250000}
            step={1000}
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
            step={50}
            prefix="$"
          />

          <SliderInput
            label={t.grossReturn}
            value={Number((input.annualGrossReturn * 100).toFixed(2))}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, annualGrossReturn: v / 100 }));
            }}
            min={1}
            max={18}
            step={0.25}
            suffix="%"
          />

          <SliderInput
            label={t.lowTer}
            value={Number((input.lowExpenseRatio * 100).toFixed(2))}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, lowExpenseRatio: v / 100 }));
            }}
            min={0}
            max={3}
            sliderMax={1}
            step={0.01}
            suffix="%"
            hint={t.lowTerHint}
          />

          <SliderInput
            label={t.highTer}
            value={Number((input.highExpenseRatio * 100).toFixed(2))}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, highExpenseRatio: v / 100 }));
            }}
            min={0}
            max={4}
            sliderMax={3}
            step={0.05}
            suffix="%"
            hint={t.highTerHint}
          />

          <SliderInput
            label={t.horizon}
            value={input.years}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, years: Math.round(v) }));
            }}
            min={1}
            max={50}
            step={1}
            suffix={t.yearsUnit}
          />
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={t.kpiLow}
              value={formatCurrency(summary.finalLowFeeValue)}
              sublabel={`${t.kpiFees}: ${formatCurrency(summary.directFeesLow)}`}
              tone="positive"
              icon={<ShieldCheck className="h-4 w-4" />}
            />
            <StatCard
              label={t.kpiHigh}
              value={formatCurrency(summary.finalHighFeeValue)}
              sublabel={`${t.kpiFees}: ${formatCurrency(summary.directFeesHigh)}`}
              icon={<Wallet className="h-4 w-4" />}
            />
            <StatCard
              label={t.kpiSavings}
              value={formatCurrency(summary.savingsWithLowFee)}
              sublabel={`${t.kpiOpp}: ${formatCurrency(summary.opportunityCostHigh)}`}
              tone={summary.savingsWithLowFee >= 0 ? 'accent' : 'negative'}
              icon={<Scissors className="h-4 w-4" />}
            />
            <StatCard
              label={t.kpiLost}
              value={formatPercent(summary.percentWealthLostHigh)}
              sublabel={t.kpiVsLow(formatPercent(summary.percentWealthLostLow))}
              tone="negative"
              icon={<Percent className="h-4 w-4" />}
            />
          </div>

          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-200 [.light_&]:text-rose-950">
            {t.callout(
              formatCurrency(summary.directFeesHigh),
              formatCurrency(summary.opportunityCostHigh),
            )}
          </div>

          <div className="finlab-panel rounded-3xl p-5 sm:p-6">
            <div className="mb-3">
              <h3 className="text-base font-bold text-[var(--text-primary)]">{t.chartTitle}</h3>
              <p className="text-xs text-[var(--text-muted)]">
                {t.chartSub(formatPercent(input.annualGrossReturn))}
              </p>
            </div>
            <EChartBox ref={chartRef} option={chartOption} height={365} />
          </div>

          <div className="finlab-panel rounded-3xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTable((v) => !v)}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-[var(--text-primary)] hover:bg-white/[0.03] transition cursor-pointer"
            >
              <span>{t.tableToggle(series.length)}</span>
              {showTable ? (
                <ChevronUp className="h-4 w-4 text-[var(--text-muted)]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
              )}
            </button>
            {showTable && (
              <div className="overflow-x-auto border-t border-[var(--border-subtle)]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[var(--bg-elevated)] font-mono-num text-[11px] uppercase text-[var(--text-muted)]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">{t.colYear}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.colInvested}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.colLow}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.colHigh}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.colDiff}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-mono-num">
                    {series.map((row) => (
                      <tr key={row.year} className="hover:bg-white/[0.03] transition">
                        <td className="px-4 py-2.5 font-semibold text-[var(--text-secondary)]">
                          {row.year}
                        </td>
                        <td className="px-4 py-2.5 text-right text-[var(--text-muted)]">
                          {formatCurrency(row.invested)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-emerald-400 [.light_&]:text-emerald-700">
                          {formatCurrency(row.lowFeeValue)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-[var(--text-primary)]">
                          {formatCurrency(row.highFeeValue)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-rose-400 [.light_&]:text-rose-700">
                          {formatCurrency(row.savingsWithLowFee)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
