import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  AlertCircle,
  Award,
  BarChart3,
  Loader2,
  Scale,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { runLumpSumVsDca } from '../../lib/math/lumpSumVsDca';
import type { TickerSeries } from '../../lib/math/backtest';
import {
  fetchTickerIndex,
  fetchTickerSeries,
  type TickerCatalogItem,
} from '../../lib/tickerClient';
import { formatCurrency, formatPercent, formatYearMonth } from '../../lib/format';
import { exportToCsv } from '../../lib/export';
import {
  getSearchParams,
  readNumberParam,
  readStringParam,
  syncUrlParams,
} from '../../lib/urlState';
import { useTheme } from '../../lib/useTheme';
import { buildTooltipStyle, getChartPalette } from '../../lib/chartTheme';
import type { Locale } from '../../lib/i18n';
import { SliderInput } from '../ui/SliderInput';
import { EChartBox, type ChartOption, type EChartBoxHandle } from '../ui/EChartBox';
import { StatCard } from '../ui/StatCard';
import { ActionToolbar } from '../ui/ActionToolbar';
import { SegmentedControl } from '../ui/SegmentedControl';

export interface LumpSumVsDcaToolProps {
  lang?: Locale;
  initialCatalog?: TickerCatalogItem[];
  initialSeries?: TickerSeries | null;
}

const PRESETS = [
  {
    id: 'spy-12m',
    label: { en: 'SPY · 12-Month DCA', es: 'SPY · DCA 12 meses' },
    symbol: 'SPY',
    totalAmount: 100000,
    dcaMonths: 12,
    holdingMonths: 12,
    cashYieldPct: 4,
  },
  {
    id: 'qqq-12m',
    label: { en: 'QQQ · 12-Month DCA', es: 'QQQ · DCA 12 meses' },
    symbol: 'QQQ',
    totalAmount: 100000,
    dcaMonths: 12,
    holdingMonths: 24,
    cashYieldPct: 4,
  },
  {
    id: 'vti-24m',
    label: { en: 'VTI · 24-Month DCA', es: 'VTI · DCA 24 meses' },
    symbol: 'VTI',
    totalAmount: 100000,
    dcaMonths: 24,
    holdingMonths: 36,
    cashYieldPct: 4,
  },
  {
    id: 'schd-12m',
    label: { en: 'SCHD · 12-Month DCA', es: 'SCHD · DCA 12 meses' },
    symbol: 'SCHD',
    totalAmount: 50000,
    dcaMonths: 12,
    holdingMonths: 12,
    cashYieldPct: 4,
  },
];

const COPY = {
  en: {
    presetsLabel: 'Studies:',
    loadedToast: 'Study loaded:',
    paramsTitle: 'Study Parameters',
    etfLabel: 'ETF to analyze',
    capitalLabel: 'Windfall / Lump Sum capital',
    dcaPeriodLabel: 'DCA deployment period',
    monthsUnit: 'mo',
    horizonLabel: 'Evaluation horizon',
    horizonHint: 'End wealth is compared after this many months from each historical start date.',
    cashYieldLabel: 'Idle cash yield (T-Bills / HYSA)',
    cashYieldHint: 'Realistic APY earned by uninvested DCA cash while waiting to deploy.',
    loading: 'Loading historical ETF series...',
    kpiWinRate: 'Lump Sum Win Rate',
    kpiWinsOf: (wins: number, total: number) => `${wins} of ${total} entry months`,
    kpiAvgEdge: 'Avg Lump Sum Edge',
    kpiMedianEdge: (v: string) => `Median: ${v}`,
    kpiAvgPct: 'Avg Relative Edge',
    kpiMedianPct: (v: string) => `Median: ${v}`,
    kpiDcaWins: 'DCA Win Rate',
    kpiDcaCount: (wins: number) => `${wins} bear-entry windows`,
    summaryBanner: (
      sym: string,
      total: number,
      lsPct: string,
      dcaMo: number,
      avgUsd: string,
    ) =>
      `Across ${total} historical starting months on ${sym}, Lump Sum beat ${dcaMo}-month DCA ${lsPct} of the time with an average edge of ${avgUsd}.`,
    chartTitle: 'Lump Sum vs. DCA Advantage by Historical Entry Month',
    chartSub:
      'Emerald bars = Lump Sum outperformed; Indigo bars = DCA outperformed (typically entering before crashes).',
    sDiff: 'Lump Sum − DCA ($)',
    bestLsTitle: 'Biggest Lump Sum Win',
    bestDcaTitle: 'Biggest DCA Protection (Worst Crash Entry)',
    lsLabel: 'Lump Sum',
    dcaLabel: 'DCA',
    csvName: 'lump-sum-vs-dca',
    csvHeaders: [
      'Entry Month',
      'End Month',
      'Lump Sum Final (USD)',
      'DCA Final (USD)',
      'Difference (USD)',
      'Difference (%)',
      'Winner',
    ],
  },
  es: {
    presetsLabel: 'Estudios:',
    loadedToast: 'Estudio cargado:',
    paramsTitle: 'Parámetros del estudio',
    etfLabel: 'ETF a analizar',
    capitalLabel: 'Capital disponible (Lump Sum)',
    dcaPeriodLabel: 'Plazo de despliegue DCA',
    monthsUnit: 'meses',
    horizonLabel: 'Horizonte de evaluación',
    horizonHint: 'El saldo final se compara tras estos meses desde cada mes histórico de entrada.',
    cashYieldLabel: 'Rendimiento efectivo en espera (T-Bills)',
    cashYieldHint: 'Tasa anual que genera el efectivo pendiente de invertir en DCA.',
    loading: 'Cargando serie histórica del ETF...',
    kpiWinRate: 'Tasa de Éxito Lump Sum',
    kpiWinsOf: (wins: number, total: number) => `${wins} de ${total} meses de entrada`,
    kpiAvgEdge: 'Ventaja Media Lump Sum',
    kpiMedianEdge: (v: string) => `Mediana: ${v}`,
    kpiAvgPct: 'Ventaja Relativa Media',
    kpiMedianPct: (v: string) => `Mediana: ${v}`,
    kpiDcaWins: 'Tasa de Éxito DCA',
    kpiDcaCount: (wins: number) => `${wins} entradas antes de caídas`,
    summaryBanner: (
      sym: string,
      total: number,
      lsPct: string,
      dcaMo: number,
      avgUsd: string,
    ) =>
      `En ${total} meses históricos de inicio en ${sym}, invertir de golpe (Lump Sum) superó a un DCA de ${dcaMo} meses el ${lsPct} de las veces con una ventaja media de ${avgUsd}.`,
    chartTitle: 'Ventaja de Lump Sum vs. DCA según el Mes Histórico de Entrada',
    chartSub:
      'Barras esmeralda = ganó Lump Sum; barras índigo = ganó DCA (entrando antes de mercados bajistas).',
    sDiff: 'Lump Sum − DCA ($)',
    bestLsTitle: 'Mayor Victoria de Lump Sum',
    bestDcaTitle: 'Mayor Protección del DCA (Entrada en Crisis)',
    lsLabel: 'Lump Sum',
    dcaLabel: 'DCA',
    csvName: 'lump-sum-vs-dca',
    csvHeaders: [
      'Mes Inicio',
      'Mes Fin',
      'Final Lump Sum (USD)',
      'Final DCA (USD)',
      'Diferencia (USD)',
      'Diferencia (%)',
      'Ganador',
    ],
  },
} as const;

export function LumpSumVsDcaTool({
  lang = 'en',
  initialCatalog = [],
  initialSeries = null,
}: LumpSumVsDcaToolProps) {
  const t = COPY[lang];
  const [catalog, setCatalog] = useState<TickerCatalogItem[]>(initialCatalog);
  const [symbol, setSymbol] = useState(initialSeries?.symbol ?? 'SPY');
  const [totalAmount, setTotalAmount] = useState(100000);
  const [dcaMonths, setDcaMonths] = useState(12);
  const [holdingMonths, setHoldingMonths] = useState(12);
  const [cashYieldPct, setCashYieldPct] = useState(4);
  const [activePreset, setActivePreset] = useState<string | null>('spy-12m');

  const [series, setSeries] = useState<TickerSeries | null>(initialSeries);
  const [loading, setLoading] = useState(initialSeries === null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const chartRef = useRef<EChartBoxHandle | null>(null);
  const theme = useTheme();
  const palette = useMemo(() => getChartPalette(theme), [theme]);

  useEffect(() => {
    const params = getSearchParams();
    if (params.toString().length > 0) {
      setActivePreset(null);
      setSymbol(readStringParam(params, 'sym', 'SPY').toUpperCase());
      setTotalAmount(readNumberParam(params, 'amt', 100000, 1000, 10000000));
      const dca = readNumberParam(params, 'dcaMo', 12, 3, 36);
      setDcaMonths(dca);
      setHoldingMonths(Math.max(dca, readNumberParam(params, 'hold', 12, dca, 60)));
      setCashYieldPct(readNumberParam(params, 'cash', 4, 0, 10));
    }
    setHydrated(true);

    fetchTickerIndex()
      .then((idx) => setCatalog(idx.tickers))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    syncUrlParams({
      sym: symbol,
      amt: totalAmount,
      dcaMo: dcaMonths,
      hold: holdingMonths,
      cash: cashYieldPct,
    });
  }, [symbol, totalAmount, dcaMonths, holdingMonths, cashYieldPct, hydrated]);

  useEffect(() => {
    if (series && series.symbol === symbol) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);

    fetchTickerSeries(symbol)
      .then((data) => {
        if (!cancelled) setSeries(data);
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err instanceof Error ? err.message : 'Error loading ticker.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [symbol]);

  const { result, calcError } = useMemo(() => {
    if (!series) return { result: null, calcError: null };
    try {
      return {
        result: runLumpSumVsDca(series, {
          totalAmount,
          dcaMonths,
          holdingMonths: Math.max(dcaMonths, holdingMonths),
          cashAnnualYield: cashYieldPct / 100,
        }),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Calculation error.',
      };
    }
  }, [series, totalAmount, dcaMonths, holdingMonths, cashYieldPct]);

  const chartOption = useMemo<ChartOption>(() => {
    if (!result) return {};
    return {
      tooltip: {
        trigger: 'axis',
        ...buildTooltipStyle(palette),
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? params : [params];
          const first = arr[0] as { dataIndex?: number } | undefined;
          const w = first?.dataIndex !== undefined ? result.windows[first.dataIndex] : null;
          if (!w) return '';
          return [
            `<strong>${formatYearMonth(w.startDate, lang)} → ${formatYearMonth(w.endDate, lang)}</strong>`,
            `${t.lsLabel}: ${formatCurrency(w.lumpSumFinal)}`,
            `${t.dcaLabel}: ${formatCurrency(w.dcaFinal)}`,
            `Δ: <strong>${w.diffUsd >= 0 ? '+' : ''}${formatCurrency(w.diffUsd)} (${formatPercent(w.diffPct, true)})</strong>`,
          ].join('<br/>');
        },
      },
      grid: { left: 16, right: 16, top: 24, bottom: 54, containLabel: true },
      dataZoom: [
        { type: 'inside', start: 0, end: 100 },
        {
          type: 'slider',
          height: 22,
          bottom: 8,
          borderColor: palette.zoomBorder,
          fillerColor: palette.zoomFiller,
          handleStyle: { color: palette.zoomHandle },
          textStyle: { color: palette.axisLabel, fontFamily: 'JetBrains Mono', fontSize: 10 },
        },
      ],
      xAxis: {
        type: 'category',
        data: result.windows.map((w) => w.startDate),
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.axisLabel, fontSize: 11, fontFamily: 'JetBrains Mono' },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: palette.axisLabel,
          fontSize: 11,
          fontFamily: 'JetBrains Mono',
          formatter: (v: number) => `${v >= 0 ? '+' : ''}${formatCurrency(v)}`,
        },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: [
        {
          name: t.sDiff,
          type: 'bar',
          data: result.windows.map((w) => ({
            value: Number(w.diffUsd.toFixed(2)),
            itemStyle: {
              color: w.lumpSumWon ? palette.emerald : palette.indigo,
              borderRadius: w.lumpSumWon ? [3, 3, 0, 0] : [0, 0, 3, 3],
            },
          })),
        },
      ],
    };
  }, [result, palette, lang, t]);

  const handleExportCsv = () => {
    if (!result) return;
    exportToCsv(
      `${t.csvName}-${symbol.toLowerCase()}`,
      [...t.csvHeaders],
      result.windows.map((w) => [
        w.startDate,
        w.endDate,
        w.lumpSumFinal.toFixed(2),
        w.dcaFinal.toFixed(2),
        w.diffUsd.toFixed(2),
        (w.diffPct * 100).toFixed(2),
        w.lumpSumWon ? 'Lump Sum' : 'DCA',
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t.presetsLabel}
          </span>
          {PRESETS.map((preset) => {
            const active = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setSymbol(preset.symbol);
                  setTotalAmount(preset.totalAmount);
                  setDcaMonths(preset.dcaMonths);
                  setHoldingMonths(preset.holdingMonths);
                  setCashYieldPct(preset.cashYieldPct);
                  setActivePreset(preset.id);
                  toast.success(`${t.loadedToast} ${preset.label[lang]}`);
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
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
          onExportCsv={result ? handleExportCsv : undefined}
          onExportPng={
            result
              ? () => chartRef.current?.exportPng(`lump-sum-vs-dca-${symbol.toLowerCase()}.png`)
              : undefined
          }
          onReset={() => {
            setSymbol('SPY');
            setTotalAmount(100000);
            setDcaMonths(12);
            setHoldingMonths(12);
            setCashYieldPct(4);
            setActivePreset('spy-12m');
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="finlab-panel lg:col-span-4 space-y-5 rounded-3xl p-5 sm:p-6">
          <h2 className="border-b border-[var(--border-subtle)] pb-3 font-mono-num text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
            {t.paramsTitle}
          </h2>

          <div className="space-y-1.5">
            <label
              htmlFor="lsd-etf-select"
              className="text-[13px] font-semibold text-[var(--text-secondary)]"
            >
              {t.etfLabel}
            </label>
            <select
              id="lsd-etf-select"
              value={symbol}
              onChange={(e) => {
                setActivePreset(null);
                setSymbol(e.target.value);
              }}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2.5 text-sm font-semibold text-[var(--text-primary)] outline-none focus:border-emerald-500/70"
            >
              {(catalog.length > 0
                ? catalog
                : [
                    { symbol: 'SPY', name: 'SPDR S&P 500 ETF Trust', start: '1993-02', months: 407 },
                    { symbol: 'VOO', name: 'Vanguard S&P 500 ETF', start: '2010-10', months: 195 },
                    { symbol: 'QQQ', name: 'Invesco QQQ Trust', start: '1999-04', months: 333 },
                    { symbol: 'VTI', name: 'Vanguard Total Stock Market ETF', start: '2001-07', months: 306 },
                  ]
              ).map((item) => (
                <option key={item.symbol} value={item.symbol}>
                  {item.symbol} — {item.name} ({item.start.slice(0, 4)}+)
                </option>
              ))}
            </select>
          </div>

          <SliderInput
            label={t.capitalLabel}
            value={totalAmount}
            onChange={(v) => {
              setActivePreset(null);
              setTotalAmount(v);
            }}
            min={1000}
            max={5000000}
            sliderMax={500000}
            step={5000}
            prefix="$"
          />

          <div className="space-y-2">
            <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
              {t.dcaPeriodLabel}
            </span>
            <SegmentedControl
              value={dcaMonths}
              onChange={(m) => {
                setActivePreset(null);
                setDcaMonths(m);
                if (holdingMonths < m) setHoldingMonths(m);
              }}
              options={[
                { value: 6, label: `6 ${t.monthsUnit}` },
                { value: 12, label: `12 ${t.monthsUnit}` },
                { value: 24, label: `24 ${t.monthsUnit}` },
                { value: 36, label: `36 ${t.monthsUnit}` },
              ]}
            />
          </div>

          <SliderInput
            label={t.horizonLabel}
            value={holdingMonths}
            onChange={(v) => {
              setActivePreset(null);
              setHoldingMonths(Math.max(dcaMonths, Math.round(v)));
            }}
            min={dcaMonths}
            max={60}
            step={6}
            suffix={t.monthsUnit}
            hint={t.horizonHint}
          />

          <SliderInput
            label={t.cashYieldLabel}
            value={cashYieldPct}
            onChange={(v) => {
              setActivePreset(null);
              setCashYieldPct(v);
            }}
            min={0}
            max={8}
            step={0.25}
            suffix="%"
            hint={t.cashYieldHint}
          />
        </aside>

        <div className="lg:col-span-8 space-y-5">
          {(errorMsg || calcError) && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-sm text-rose-300 [.light_&]:text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg || calcError}</span>
            </div>
          )}

          {loading && !result && (
            <div className="finlab-panel flex h-72 items-center justify-center rounded-3xl">
              <div className="flex items-center gap-2.5 text-sm text-[var(--text-muted)]">
                <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
                {t.loading}
              </div>
            </div>
          )}

          {result && (
            <>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label={t.kpiWinRate}
                  value={formatPercent(result.lumpSumWinRate)}
                  sublabel={t.kpiWinsOf(result.lumpSumWins, result.windowsEvaluated)}
                  tone={result.lumpSumWinRate >= 0.5 ? 'positive' : 'warning'}
                  icon={<Award className="h-4 w-4" />}
                />
                <StatCard
                  label={t.kpiAvgEdge}
                  value={`${result.avgOutperformanceUsd >= 0 ? '+' : ''}${formatCurrency(result.avgOutperformanceUsd)}`}
                  sublabel={t.kpiMedianEdge(
                    `${result.medianOutperformanceUsd >= 0 ? '+' : ''}${formatCurrency(result.medianOutperformanceUsd)}`,
                  )}
                  tone={result.avgOutperformanceUsd >= 0 ? 'accent' : 'negative'}
                  icon={<TrendingUp className="h-4 w-4" />}
                />
                <StatCard
                  label={t.kpiAvgPct}
                  value={formatPercent(result.avgOutperformancePct, true)}
                  sublabel={t.kpiMedianPct(formatPercent(result.medianOutperformancePct, true))}
                  icon={<BarChart3 className="h-4 w-4" />}
                />
                <StatCard
                  label={t.kpiDcaWins}
                  value={formatPercent(1 - result.lumpSumWinRate)}
                  sublabel={t.kpiDcaCount(result.dcaWins)}
                  tone="neutral"
                  icon={<Scale className="h-4 w-4" />}
                />
              </div>

              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-200 [.light_&]:text-emerald-900">
                {t.summaryBanner(
                  result.symbol,
                  result.windowsEvaluated,
                  formatPercent(result.lumpSumWinRate),
                  dcaMonths,
                  `${result.avgOutperformanceUsd >= 0 ? '+' : ''}${formatCurrency(result.avgOutperformanceUsd)}`,
                )}
              </div>

              <div className="finlab-panel rounded-3xl p-5 sm:p-6">
                <div className="mb-3">
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{t.chartTitle}</h3>
                  <p className="text-xs text-[var(--text-muted)]">{t.chartSub}</p>
                </div>
                <EChartBox ref={chartRef} option={chartOption} height={370} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="finlab-panel rounded-2xl p-5 space-y-2 border-emerald-500/25">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 [.light_&]:text-emerald-700">
                      {t.bestLsTitle}
                    </span>
                    <span className="font-mono-num text-xs text-[var(--text-muted)]">
                      {formatYearMonth(result.bestLumpSumWindow.startDate, lang)} →{' '}
                      {formatYearMonth(result.bestLumpSumWindow.endDate, lang)}
                    </span>
                  </div>
                  <div className="font-mono-num text-xl font-bold text-emerald-400 [.light_&]:text-emerald-700">
                    +{formatCurrency(result.bestLumpSumWindow.diffUsd)} (
                    {formatPercent(result.bestLumpSumWindow.diffPct, true)})
                  </div>
                  <p className="font-mono-num text-xs text-[var(--text-muted)]">
                    {t.lsLabel}: {formatCurrency(result.bestLumpSumWindow.lumpSumFinal)} ·{' '}
                    {t.dcaLabel}: {formatCurrency(result.bestLumpSumWindow.dcaFinal)}
                  </p>
                </div>

                <div className="finlab-panel rounded-2xl p-5 space-y-2 border-indigo-500/25">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-300 [.light_&]:text-indigo-700">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {t.bestDcaTitle}
                    </span>
                    <span className="font-mono-num text-xs text-[var(--text-muted)]">
                      {formatYearMonth(result.bestDcaWindow.startDate, lang)} →{' '}
                      {formatYearMonth(result.bestDcaWindow.endDate, lang)}
                    </span>
                  </div>
                  <div className="font-mono-num text-xl font-bold text-indigo-300 [.light_&]:text-indigo-700">
                    {formatCurrency(result.bestDcaWindow.diffUsd)} (
                    {formatPercent(result.bestDcaWindow.diffPct, true)})
                  </div>
                  <p className="font-mono-num text-xs text-[var(--text-muted)]">
                    {t.lsLabel}: {formatCurrency(result.bestDcaWindow.lumpSumFinal)} · {t.dcaLabel}:{' '}
                    {formatCurrency(result.bestDcaWindow.dcaFinal)}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
