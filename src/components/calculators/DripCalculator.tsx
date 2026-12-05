import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Coins,
  PiggyBank,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  calculateDrip,
  summarizeDrip,
  type DripInput,
  type PayoutsPerYear,
} from '../../lib/math/drip';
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

export interface DripCalculatorProps {
  lang?: Locale;
}

interface DripPreset {
  id: string;
  label: Record<Locale, string>;
  description: Record<Locale, string>;
  values: DripInput;
}

const DEFAULT_INPUT: DripInput = {
  initialAmount: 10000,
  monthlyContribution: 500,
  annualYield: 0.04,
  annualPriceGrowth: 0.06,
  dividendTaxRate: 0.15,
  payoutsPerYear: 4,
  reinvest: true,
  years: 20,
};

const PRESETS: DripPreset[] = [
  {
    id: 'schd',
    label: { en: 'Dividend Growth (SCHD)', es: 'Dividend Growth (SCHD)' },
    description: {
      en: 'Moderate yield with steady share appreciation',
      es: 'Yield moderado + crecimiento sólido',
    },
    values: {
      initialAmount: 10000,
      monthlyContribution: 500,
      annualYield: 0.038,
      annualPriceGrowth: 0.065,
      dividendTaxRate: 0.15,
      payoutsPerYear: 4,
      reinvest: true,
      years: 20,
    },
  },
  {
    id: 'jepi',
    label: { en: 'Covered Call (JEPI)', es: 'Covered Call (JEPI)' },
    description: {
      en: 'High monthly income with modest price growth',
      es: 'Alto yield mensual, baja apreciación',
    },
    values: {
      initialAmount: 25000,
      monthlyContribution: 300,
      annualYield: 0.085,
      annualPriceGrowth: 0.015,
      dividendTaxRate: 0.15,
      payoutsPerYear: 12,
      reinvest: true,
      years: 15,
    },
  },
  {
    id: 'nav-erosion',
    label: { en: 'NAV Erosion (-6%/yr)', es: 'Erosión de NAV (-6%/año)' },
    description: {
      en: 'High-yield trap losing share principal over time',
      es: 'Simula yield alto con pérdida de capital',
    },
    values: {
      initialAmount: 20000,
      monthlyContribution: 0,
      annualYield: 0.14,
      annualPriceGrowth: -0.06,
      dividendTaxRate: 0.15,
      payoutsPerYear: 12,
      reinvest: false,
      years: 10,
    },
  },
  {
    id: 'retirement',
    label: { en: 'Live Off Dividends', es: 'Vivir de dividendos' },
    description: {
      en: 'DRIP disabled, collecting dividends in cash',
      es: 'Sin reinversión, cobro en efectivo',
    },
    values: {
      initialAmount: 250000,
      monthlyContribution: 0,
      annualYield: 0.045,
      annualPriceGrowth: 0.035,
      dividendTaxRate: 0.15,
      payoutsPerYear: 4,
      reinvest: false,
      years: 20,
    },
  },
];

const COPY = {
  en: {
    scenarios: 'Scenarios:',
    presetLoaded: 'Scenario loaded:',
    paramsTitle: 'Simulation Parameters',
    baseBadge: '$100 Base',
    initialInvestment: 'Initial investment',
    monthlyContribution: 'Monthly contribution',
    annualYield: 'Annual dividend yield',
    annualPriceGrowth: 'Annual share price growth',
    priceGrowthHint: 'Negative values model NAV erosion (common in extreme-yield funds).',
    taxRate: 'Dividend tax withholding',
    horizon: 'Time horizon',
    yearsUnit: 'yrs',
    payoutFreq: 'Payout frequency',
    monthly: 'Monthly',
    quarterly: 'Quarterly',
    annual: 'Annual',
    reinvestTitle: 'Reinvest dividends (DRIP)',
    reinvestSub: 'Buys new shares at each payout price',
    kpiTotal: 'Final Total Value',
    kpiOnInvested: 'on total contributed',
    kpiInvested: 'Total Contributed',
    kpiGain: 'Net gain',
    kpiAnnualDiv: (y: number) => `Net Dividend (Year ${y})`,
    kpiPerMonth: '/ mo',
    kpiYoc: 'Final Yield on Cost',
    kpiSharePrice: 'Share price',
    base100: 'base $100',
    navAlertTitle: 'NAV erosion active:',
    navAlertBody: (price: string, yrs: number, port: string, divs: string) =>
      `share price declines from $100.00 to $${price} over ${yrs} years. Final portfolio value is ${port} while cumulative net dividends total ${divs}.`,
    dripOnBanner: (diff: string) =>
      `Keeping DRIP enabled adds ${diff} in extra compounded wealth vs. taking cash dividends.`,
    dripOffBanner: (diff: string, yrs: number) =>
      `With DRIP disabled, you forgo ${diff} in extra compounding by year ${yrs}.`,
    chartTitleNav: 'Total Wealth vs. NAV Erosion',
    chartTitleWealth: 'Wealth Growth (Contributions + Price + Dividends)',
    chartTitleIncome: 'Annual Net Passive Dividend Income',
    chartSub: 'Exact monthly share-count math normalized to $100 with zero intermediate rounding.',
    tabWealth: 'Wealth',
    tabIncome: 'Annual Dividend',
    yrPrefix: 'Yr',
    sTotal: 'Total Value (Portfolio + Cash)',
    sPortNav: 'Portfolio Value (NAV Erosion)',
    sInvested: 'Total Contributed',
    sCumDiv: 'Cumulative Net Dividends',
    sCapGrowth: 'Capital Appreciation',
    sDripDiv: 'Reinvested Dividends (DRIP)',
    sCashDiv: 'Cash Dividends',
    sAnnualDiv: 'Annual Net Dividend',
    tableToggle: (n: number) => `Detailed annual breakdown (${n} years)`,
    colYear: 'Year',
    colInvested: 'Contributed',
    colPrice: 'Price',
    colPortfolio: 'Portfolio',
    colCash: 'Cash Divs',
    colTotal: 'Total Value',
    colAnnualDiv: 'Annual Net Div',
    colYoc: 'YoC',
    csvName: 'drip-dividend-calculator',
    csvHeaders: [
      'Year',
      'Total Contributed (USD)',
      'Share Price (Base 100)',
      'Shares',
      'Portfolio Value (USD)',
      'Cash Dividends (USD)',
      'Total Value (USD)',
      'Annual Net Dividend (USD)',
      'Yield on Cost (%)',
    ],
  },
  es: {
    scenarios: 'Escenarios:',
    presetLoaded: 'Escenario cargado:',
    paramsTitle: 'Parámetros de simulación',
    baseBadge: 'Base $100',
    initialInvestment: 'Inversión inicial',
    monthlyContribution: 'Aporte mensual',
    annualYield: 'Dividend Yield anual',
    annualPriceGrowth: 'Crecimiento anual del precio',
    priceGrowthHint: 'Valores negativos modelan erosión de NAV (típico en fondos de yield extremo).',
    taxRate: 'Retención / Impuesto dividendos',
    horizon: 'Horizonte',
    yearsUnit: 'años',
    payoutFreq: 'Frecuencia de pago',
    monthly: 'Mensual',
    quarterly: 'Trimestral',
    annual: 'Anual',
    reinvestTitle: 'Reinvertir dividendos (DRIP)',
    reinvestSub: 'Compra nuevas acciones al precio del mes',
    kpiTotal: 'Valor Total Final',
    kpiOnInvested: 'sobre aportado',
    kpiInvested: 'Capital Aportado',
    kpiGain: 'Ganancia',
    kpiAnnualDiv: (y: number) => `Dividendo Neto (Año ${y})`,
    kpiPerMonth: '/ mes',
    kpiYoc: 'Yield on Cost Final',
    kpiSharePrice: 'Precio',
    base100: 'base $100',
    navAlertTitle: 'Erosión de NAV activa:',
    navAlertBody: (price: string, yrs: number, port: string, divs: string) =>
      `el precio cae de $100.00 a $${price} en ${yrs} años. Portafolio final: ${port}; dividendos netos acumulados: ${divs}.`,
    dripOnBanner: (diff: string) =>
      `Mantener DRIP activado suma ${diff} extra frente a cobrar dividendos en efectivo.`,
    dripOffBanner: (diff: string, yrs: number) =>
      `Sin reinversión (DRIP desactivado) dejas de componer ${diff} adicionales al año ${yrs}.`,
    chartTitleNav: 'Evolución del Patrimonio vs Erosión de NAV',
    chartTitleWealth: 'Crecimiento del Patrimonio (Aportes + Precio + Dividendos)',
    chartTitleIncome: 'Ingreso Pasivo por Dividendos Netos Anuales',
    chartSub: 'Conteo mes a mes en participaciones normalizadas sin redondeo intermedio.',
    tabWealth: 'Patrimonio',
    tabIncome: 'Dividendo anual',
    yrPrefix: 'Año',
    sTotal: 'Valor total (Portafolio + Efectivo)',
    sPortNav: 'Valor portafolio (erosión NAV)',
    sInvested: 'Capital aportado',
    sCumDiv: 'Dividendos netos acumulados',
    sCapGrowth: 'Crecimiento del capital',
    sDripDiv: 'Dividendos reinvertidos (DRIP)',
    sCashDiv: 'Dividendos en efectivo',
    sAnnualDiv: 'Dividendo neto anual',
    tableToggle: (n: number) => `Desglose anual detallado (${n} años)`,
    colYear: 'Año',
    colInvested: 'Aportado',
    colPrice: 'Precio',
    colPortfolio: 'Portafolio',
    colCash: 'Efectivo',
    colTotal: 'Valor Total',
    colAnnualDiv: 'Div. Anual Neto',
    colYoc: 'YoC',
    csvName: 'calculadora-drip',
    csvHeaders: [
      'Año',
      'Capital Aportado (USD)',
      'Precio Acción (Base 100)',
      'Participaciones',
      'Valor Portafolio (USD)',
      'Dividendos en Efectivo (USD)',
      'Valor Total (USD)',
      'Dividendo Neto Anual (USD)',
      'Yield on Cost (%)',
    ],
  },
} as const;

function parsePayoutFreq(val: number): PayoutsPerYear {
  if (val === 1 || val === 4 || val === 12) return val;
  return 4;
}

export function DripCalculator({ lang = 'en' }: DripCalculatorProps) {
  const t = COPY[lang];
  const [input, setInput] = useState<DripInput>(DEFAULT_INPUT);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const [chartTab, setChartTab] = useState<'wealth' | 'income'>('wealth');
  const chartRef = useRef<EChartBoxHandle | null>(null);
  const theme = useTheme();
  const palette = useMemo(() => getChartPalette(theme), [theme]);

  useEffect(() => {
    const params = getSearchParams();
    if (params.toString().length > 0) {
      setInput({
        initialAmount: readNumberParam(params, 'init', DEFAULT_INPUT.initialAmount, 0, 10000000),
        monthlyContribution: readNumberParam(
          params,
          'dca',
          DEFAULT_INPUT.monthlyContribution,
          0,
          100000,
        ),
        annualYield: readNumberParam(params, 'yld', DEFAULT_INPUT.annualYield * 100, 0, 50) / 100,
        annualPriceGrowth:
          readNumberParam(params, 'grw', DEFAULT_INPUT.annualPriceGrowth * 100, -30, 30) / 100,
        dividendTaxRate:
          readNumberParam(params, 'tax', DEFAULT_INPUT.dividendTaxRate * 100, 0, 50) / 100,
        payoutsPerYear: parsePayoutFreq(
          readNumberParam(params, 'freq', DEFAULT_INPUT.payoutsPerYear),
        ),
        reinvest: readBooleanParam(params, 'drip', DEFAULT_INPUT.reinvest),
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
      yld: Number((input.annualYield * 100).toFixed(2)),
      grw: Number((input.annualPriceGrowth * 100).toFixed(2)),
      tax: Number((input.dividendTaxRate * 100).toFixed(2)),
      freq: input.payoutsPerYear,
      drip: input.reinvest,
      yrs: input.years,
    });
  }, [input, hydrated]);

  const series = useMemo(() => calculateDrip(input), [input]);
  const summary = useMemo(() => summarizeDrip(series, input), [series, input]);

  const comparisonDiff = useMemo(() => {
    const alt = calculateDrip({ ...input, reinvest: !input.reinvest });
    const altLast = alt[alt.length - 1];
    const currLast = series[series.length - 1];
    if (!altLast || !currLast) return 0;
    return currLast.totalValue - altLast.totalValue;
  }, [input, series]);

  const hasNavErosion = input.annualPriceGrowth < 0;

  const wealthChartOption = useMemo<ChartOption>(() => {
    const labels = series.map((p) => `${t.yrPrefix} ${p.year}`);

    if (hasNavErosion) {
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
          data: labels,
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
            name: t.sTotal,
            type: 'line',
            smooth: true,
            symbol: 'none',
            itemStyle: { color: palette.indigo },
            lineStyle: { width: 3 },
            areaStyle: {
              color: verticalGradient('rgba(129, 140, 248, 0.28)', 'rgba(129, 140, 248, 0.01)'),
            },
            data: series.map((p) => p.totalValue),
          },
          {
            name: t.sPortNav,
            type: 'line',
            smooth: true,
            symbol: 'none',
            itemStyle: { color: palette.rose },
            lineStyle: { width: 2.5 },
            data: series.map((p) => p.portfolioValue),
          },
          {
            name: t.sInvested,
            type: 'line',
            symbol: 'none',
            itemStyle: { color: palette.slate },
            lineStyle: { width: 1.8, type: 'dashed' },
            data: series.map((p) => p.invested),
          },
          {
            name: t.sCumDiv,
            type: 'line',
            smooth: true,
            symbol: 'none',
            itemStyle: { color: palette.emerald },
            lineStyle: { width: 2.2 },
            data: series.map((p) => p.cumulativeNetDividends),
          },
        ],
      };
    }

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
        boundaryGap: false,
        data: labels,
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
          name: t.sInvested,
          type: 'line',
          stack: 'wealth',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.slate },
          areaStyle: {
            color: verticalGradient('rgba(100, 116, 139, 0.35)', 'rgba(100, 116, 139, 0.06)'),
          },
          lineStyle: { width: 1.5 },
          data: series.map((p) => p.invested),
        },
        {
          name: t.sCapGrowth,
          type: 'line',
          stack: 'wealth',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.indigo },
          areaStyle: {
            color: verticalGradient('rgba(99, 102, 241, 0.42)', 'rgba(99, 102, 241, 0.08)'),
          },
          lineStyle: { width: 2 },
          data: series.map((p) => Math.max(0, p.principalMarketValue - p.invested)),
        },
        {
          name: input.reinvest ? t.sDripDiv : t.sCashDiv,
          type: 'line',
          stack: 'wealth',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.emerald },
          areaStyle: {
            color: verticalGradient('rgba(16, 185, 129, 0.5)', 'rgba(16, 185, 129, 0.08)'),
          },
          lineStyle: { width: 2.5 },
          data: series.map((p) => p.reinvestedDividendsValue + p.cashDividends),
        },
      ],
    };
  }, [series, hasNavErosion, input.reinvest, palette, t]);

  const incomeChartOption = useMemo<ChartOption>(
    () => ({
      tooltip: {
        trigger: 'axis',
        ...buildTooltipStyle(palette),
        axisPointer: { type: 'shadow' },
        valueFormatter: (val) => formatCurrency(Number(val), true),
      },
      grid: { left: 16, right: 16, top: 28, bottom: 20, containLabel: true },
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
          name: t.sAnnualDiv,
          type: 'bar',
          barMaxWidth: 32,
          itemStyle: {
            color: verticalGradient('#34d399', '#059669'),
            borderRadius: [7, 7, 0, 0],
          },
          data: series.map((p) => p.annualNetDividend),
        },
      ],
    }),
    [series, palette, t],
  );

  const handleExportCsv = () => {
    exportToCsv(
      t.csvName,
      [...t.csvHeaders],
      series.map((p) => [
        p.year,
        p.invested.toFixed(2),
        p.sharePrice.toFixed(4),
        p.shares.toFixed(4),
        p.portfolioValue.toFixed(2),
        p.cashDividends.toFixed(2),
        p.totalValue.toFixed(2),
        p.annualNetDividend.toFixed(2),
        (p.yieldOnCost * 100).toFixed(2),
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
                title={preset.description[lang]}
                onClick={() => {
                  setInput(preset.values);
                  setActivePreset(preset.id);
                  toast.success(`${t.presetLoaded} ${preset.label[lang]}`);
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300 [.light_&]:text-emerald-800'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-emerald-500/40 hover:text-[var(--text-primary)]'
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
            setActivePreset(null);
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="finlab-panel lg:col-span-4 space-y-5 rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h2 className="font-mono-num text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
              {t.paramsTitle}
            </h2>
            <span className="rounded-md bg-emerald-500/12 px-2 py-0.5 font-mono-num text-[10px] font-semibold text-emerald-400 [.light_&]:text-emerald-700">
              {t.baseBadge}
            </span>
          </div>

          <SliderInput
            label={t.initialInvestment}
            value={input.initialAmount}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, initialAmount: v }));
            }}
            min={0}
            max={5000000}
            sliderMax={250000}
            step={500}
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
            label={t.annualYield}
            value={Number((input.annualYield * 100).toFixed(2))}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, annualYield: v / 100 }));
            }}
            min={0}
            max={35}
            sliderMax={20}
            step={0.1}
            suffix="%"
          />

          <SliderInput
            label={t.annualPriceGrowth}
            value={Number((input.annualPriceGrowth * 100).toFixed(2))}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, annualPriceGrowth: v / 100 }));
            }}
            min={-25}
            max={25}
            sliderMin={-15}
            sliderMax={15}
            step={0.5}
            suffix="%"
            hint={t.priceGrowthHint}
          />

          <SliderInput
            label={t.taxRate}
            value={Number((input.dividendTaxRate * 100).toFixed(1))}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, dividendTaxRate: v / 100 }));
            }}
            min={0}
            max={45}
            sliderMax={35}
            step={1}
            suffix="%"
          />

          <SliderInput
            label={t.horizon}
            value={input.years}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, years: Math.round(v) }));
            }}
            min={1}
            max={45}
            step={1}
            suffix={t.yearsUnit}
          />

          <div className="space-y-2 pt-1">
            <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
              {t.payoutFreq}
            </span>
            <SegmentedControl
              value={input.payoutsPerYear}
              onChange={(val) => {
                setActivePreset(null);
                setInput((s) => ({ ...s, payoutsPerYear: val }));
              }}
              options={[
                { value: 12, label: t.monthly },
                { value: 4, label: t.quarterly },
                { value: 1, label: t.annual },
              ]}
            />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
            <div>
              <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                {t.reinvestTitle}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">{t.reinvestSub}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={input.reinvest}
              onClick={() => {
                setActivePreset(null);
                setInput((s) => ({ ...s, reinvest: !s.reinvest }));
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                input.reinvest ? 'bg-emerald-500' : 'bg-slate-600/60'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                  input.reinvest ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={t.kpiTotal}
              value={formatCurrency(summary.finalTotalValue)}
              sublabel={`${formatPercent(summary.totalReturnPct, true)} ${t.kpiOnInvested}`}
              tone={summary.totalNetGain >= 0 ? 'accent' : 'negative'}
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <StatCard
              label={t.kpiInvested}
              value={formatCurrency(summary.totalInvested)}
              sublabel={`${t.kpiGain}: ${formatCurrency(summary.totalNetGain)}`}
              icon={<PiggyBank className="h-4 w-4" />}
            />
            <StatCard
              label={t.kpiAnnualDiv(input.years)}
              value={formatCurrency(summary.finalAnnualNetDividend)}
              sublabel={`${formatCurrency(summary.finalMonthlyNetDividend)} ${t.kpiPerMonth}`}
              tone="positive"
              icon={<Coins className="h-4 w-4" />}
            />
            <StatCard
              label={t.kpiYoc}
              value={formatPercent(summary.finalYieldOnCost)}
              sublabel={`${t.kpiSharePrice}: $${summary.finalSharePrice.toFixed(2)} (${t.base100})`}
              tone={hasNavErosion ? 'warning' : 'neutral'}
              icon={<Sparkles className="h-4 w-4" />}
            />
          </div>

          {hasNavErosion ? (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200 [.light_&]:text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400 [.light_&]:text-amber-600" />
              <p>
                <strong>{t.navAlertTitle}</strong>{' '}
                {t.navAlertBody(
                  summary.finalSharePrice.toFixed(2),
                  input.years,
                  formatCurrency(summary.finalPortfolioValue),
                  formatCurrency(summary.cumulativeNetDividends),
                )}
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-200 [.light_&]:text-emerald-900">
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-400 [.light_&]:text-emerald-600" />
              <span>
                {input.reinvest
                  ? t.dripOnBanner(formatCurrency(Math.abs(comparisonDiff)))
                  : t.dripOffBanner(formatCurrency(Math.abs(comparisonDiff)), input.years)}
              </span>
            </div>
          )}

          <div className="finlab-panel rounded-3xl p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  {chartTab === 'wealth'
                    ? hasNavErosion
                      ? t.chartTitleNav
                      : t.chartTitleWealth
                    : t.chartTitleIncome}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">{t.chartSub}</p>
              </div>
              <div className="w-56">
                <SegmentedControl
                  size="sm"
                  value={chartTab}
                  onChange={setChartTab}
                  options={[
                    { value: 'wealth', label: t.tabWealth },
                    { value: 'income', label: t.tabIncome },
                  ]}
                />
              </div>
            </div>

            <EChartBox
              ref={chartRef}
              option={chartTab === 'wealth' ? wealthChartOption : incomeChartOption}
              height={375}
            />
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
                      <th className="px-4 py-3 text-right font-semibold">{t.colPrice}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.colPortfolio}</th>
                      {!input.reinvest && (
                        <th className="px-4 py-3 text-right font-semibold">{t.colCash}</th>
                      )}
                      <th className="px-4 py-3 text-right font-semibold">{t.colTotal}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.colAnnualDiv}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.colYoc}</th>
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
                        <td className="px-4 py-2.5 text-right text-[var(--text-muted)]">
                          ${row.sharePrice.toFixed(2)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-[var(--text-primary)]">
                          {formatCurrency(row.portfolioValue)}
                        </td>
                        {!input.reinvest && (
                          <td className="px-4 py-2.5 text-right text-emerald-400 [.light_&]:text-emerald-700">
                            {formatCurrency(row.cashDividends)}
                          </td>
                        )}
                        <td className="px-4 py-2.5 text-right font-bold text-indigo-300 [.light_&]:text-indigo-700">
                          {formatCurrency(row.totalValue)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-emerald-400 [.light_&]:text-emerald-700">
                          {formatCurrency(row.annualNetDividend)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-[var(--text-secondary)]">
                          {formatPercent(row.yieldOnCost)}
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
