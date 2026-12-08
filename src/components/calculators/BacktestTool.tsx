import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Grid3X3,
  Loader2,
  Plus,
  Scale,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  runBacktestWithBenchmark,
  type AllocationItem,
  type RebalanceFrequency,
  type TickerSeries,
} from '../../lib/math/backtest';
import {
  calculateCorrelationMatrix,
  calculateCrisisStressTests,
} from '../../lib/math/analysis';
import {
  fetchManyTickers,
  fetchTickerIndex,
  type TickerCatalogItem,
} from '../../lib/tickerClient';
import {
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
  formatRatio,
  formatYearMonth,
} from '../../lib/format';
import { exportToCsv } from '../../lib/export';
import {
  decodeAllocation,
  encodeAllocation,
  getSearchParams,
  readNumberParam,
  readStringParam,
  syncUrlParams,
} from '../../lib/urlState';
import { useTheme } from '../../lib/useTheme';
import { buildTooltipStyle, getChartPalette, verticalGradient } from '../../lib/chartTheme';
import { localizePath, translateCategory, type Locale } from '../../lib/i18n';
import { SliderInput } from '../ui/SliderInput';
import { EChartBox, type ChartOption, type EChartBoxHandle } from '../ui/EChartBox';
import { StatCard } from '../ui/StatCard';
import { ActionToolbar } from '../ui/ActionToolbar';
import { SegmentedControl } from '../ui/SegmentedControl';

export interface BacktestToolProps {
  lang?: Locale;
  initialCatalog?: TickerCatalogItem[];
  initialUpdatedAt?: string;
  initialTickerMap?: Record<string, TickerSeries>;
}

interface BacktestPreset {
  id: string;
  label: Record<Locale, string>;
  allocations: AllocationItem[];
  benchmark: string;
  rebalance: RebalanceFrequency;
}

const DEFAULT_ALLOCATIONS: AllocationItem[] = [
  { symbol: 'VOO', weight: 60 },
  { symbol: 'SCHD', weight: 40 },
];

const ASSET_COLORS = [
  '#10b981',
  '#6366f1',
  '#38bdf8',
  '#f59e0b',
  '#f43f5e',
  '#a78bfa',
  '#14b8a6',
  '#fb923c',
];

const PRESETS: BacktestPreset[] = [
  {
    id: 'voo-schd',
    label: { en: 'VOO 60 / SCHD 40', es: 'VOO 60 / SCHD 40' },
    allocations: [
      { symbol: 'VOO', weight: 60 },
      { symbol: 'SCHD', weight: 40 },
    ],
    benchmark: 'SPY',
    rebalance: 12,
  },
  {
    id: '60-40',
    label: { en: 'Classic 60/40', es: '60/40 Clásico' },
    allocations: [
      { symbol: 'VOO', weight: 60 },
      { symbol: 'BND', weight: 40 },
    ],
    benchmark: 'SPY',
    rebalance: 12,
  },
  {
    id: 'bogleheads',
    label: { en: 'Bogleheads 3-Fund', es: 'Three-Fund Bogleheads' },
    allocations: [
      { symbol: 'VTI', weight: 60 },
      { symbol: 'VXUS', weight: 20 },
      { symbol: 'BND', weight: 20 },
    ],
    benchmark: 'SPY',
    rebalance: 12,
  },
  {
    id: 'all-weather',
    label: { en: 'All-Weather Lite', es: 'All-Weather Lite' },
    allocations: [
      { symbol: 'VTI', weight: 30 },
      { symbol: 'TLT', weight: 40 },
      { symbol: 'SHY', weight: 15 },
      { symbol: 'GLD', weight: 15 },
    ],
    benchmark: 'SPY',
    rebalance: 12,
  },
  {
    id: 'tech-income',
    label: { en: 'Tech + Income', es: 'Tech + Dividendos' },
    allocations: [
      { symbol: 'QQQ', weight: 50 },
      { symbol: 'SCHD', weight: 30 },
      { symbol: 'JEPI', weight: 20 },
    ],
    benchmark: 'SPY',
    rebalance: 3,
  },
];

const COPY = {
  en: {
    portfolios: 'Portfolios:',
    presetLoaded: 'Portfolio loaded:',
    allocTitle: 'Asset Allocation',
    searchPlaceholder: 'Add ETF (VOO, SCHD, QQQ, TLT, GLD...)',
    availableEtfs: (n: number) => `${n} ETFs available`,
    close: 'Close',
    noMatches: 'No matches or already in your portfolio.',
    addedToast: (sym: string) => `${sym} added to portfolio`,
    equalWeights: 'Equal weights',
    equalToast: 'Weights distributed equally',
    normalizeBtn: 'Normalize to 100%',
    normalizeToast: 'Weights normalized to 100%',
    rulesTitle: 'Simulation Rules',
    initialInvestment: 'Initial investment',
    monthlyDca: 'Monthly contribution (DCA)',
    rebalancing: 'Rebalancing',
    rebNever: 'Never',
    rebQuarterly: 'Quarterly',
    rebAnnual: 'Annual',
    benchmark: 'Benchmark',
    benchBonds: 'BND (Total Bond)',
    benchNone: 'No benchmark',
    riskFreeRate: 'Risk-free rate (%)',
    timeWindow: 'Time window',
    startMonthAria: 'Start month',
    endMonthAria: 'End month',
    adjNote: (date: string) => `Dividend- & split-adjusted closes (adjClose). Dataset: ${date}.`,
    errNeedAsset: 'Add at least one ETF to your portfolio.',
    errNeedWeight: 'Assign a weight greater than 0%.',
    loadingData: 'Loading historical columnar JSON series...',
    evaluatedRange: 'Evaluated range:',
    monthsUnit: 'mo',
    yearsUnit: 'y',
    localCache: 'Instant local cache',
    sendToMc: 'Stress-test in Monte Carlo',
    crisisTitle: 'Historical Crisis Stress Tests',
    crisisSub: 'Real TWR return during major market crashes and bull regimes covered by your date range.',
    colRegime: 'Market Regime',
    colPeriod: 'Period',
    colPortRet: 'Portfolio',
    colBenchRet: (sym: string) => `Benchmark (${sym})`,
    colAlpha: 'Spread',
    colRegimeDd: 'Intra-Crisis DD',
    corrTitle: 'Asset Correlation Matrix (Monthly Returns)',
    corrSub: (m: number) =>
      `Pairwise Pearson correlation over ${m} common months. Lower values (< 0.40) mean stronger diversification.`,
    kpiFinal: 'Final Value',
    kpiInvested: 'Contributed',
    kpiCagr: 'CAGR (TWR)',
    kpiTwrTotal: 'Total TWR',
    kpiMaxDd: 'Max Drawdown',
    kpiWorstMo: 'Worst month',
    kpiSharpe: 'Sharpe Ratio',
    kpiVol: 'Volatility',
    growthTitle: 'Historical Portfolio Growth',
    growthSub: 'Drag the bottom slider or scroll to zoom into any historical window.',
    modeUsd: 'USD Value',
    modeTwr: '$10k Base (TWR)',
    logScale: 'Log Scale',
    sPortfolio: 'Your Portfolio',
    sBenchmark: (sym: string) => `Benchmark (${sym})`,
    sInvested: 'Total Contributed',
    ddTitle: 'Historical Drawdowns (TWR Underwater)',
    ddSub: 'Peak-to-trough decline measured on TWR so monthly DCA never masks real drawdowns.',
    ddPngToast: 'Drawdown chart exported as PNG',
    annualTitle: 'Calendar Year Returns',
    annualSub: 'Compounded annual TWR return comparing your allocation vs. benchmark.',
    metricsTitle: 'Performance & Risk Comparison',
    colMetric: 'Metric',
    colPortfolio: 'Your Portfolio',
    colBenchmark: (sym: string) => `Benchmark (${sym})`,
    mFinal: 'Final Value',
    mInvested: 'Total Contributed',
    mProfit: 'Net Profit',
    mCagr: 'CAGR (Annualized TWR)',
    mTwr: 'Cumulative Return (TWR)',
    mVol: 'Annualized Volatility',
    mDd: 'Max Drawdown (TWR)',
    mSharpe: (rf: number) => `Sharpe Ratio (Rf = ${rf}%)`,
    mSortino: 'Sortino Ratio',
    mCalmar: 'Calmar Ratio (CAGR / |Max DD|)',
    mBestMo: 'Best Month',
    mWorstMo: 'Worst Month',
    mPosMo: 'Positive Months',
    csvName: 'portfolio-backtest',
    csvBaseHeaders: [
      'Date',
      'Portfolio Value (USD)',
      'Total Contributed (USD)',
      'TWR Index',
      'Monthly Return (%)',
      'Drawdown (%)',
    ],
    csvBenchHeaders: (sym: string) => [
      `${sym} Value (USD)`,
      `${sym} TWR`,
      `${sym} Drawdown (%)`,
    ],
  },
  es: {
    portfolios: 'Carteras:',
    presetLoaded: 'Cartera cargada:',
    allocTitle: 'Asignación de activos',
    searchPlaceholder: 'Añadir ETF (VOO, SCHD, QQQ, TLT, GLD...)',
    availableEtfs: (n: number) => `${n} ETFs disponibles`,
    close: 'Cerrar',
    noMatches: 'Sin coincidencias o ya incluidos.',
    addedToast: (sym: string) => `${sym} añadido a tu cartera`,
    equalWeights: 'Repartir igual',
    equalToast: 'Pesos repartidos equitativamente',
    normalizeBtn: 'Normalizar a 100%',
    normalizeToast: 'Pesos normalizados al 100%',
    rulesTitle: 'Reglas de simulación',
    initialInvestment: 'Inversión inicial',
    monthlyDca: 'Aporte mensual (DCA)',
    rebalancing: 'Rebalanceo',
    rebNever: 'Nunca',
    rebQuarterly: 'Trimestral',
    rebAnnual: 'Anual',
    benchmark: 'Benchmark',
    benchBonds: 'BND (Bonos)',
    benchNone: 'Sin benchmark',
    riskFreeRate: 'Tasa libre riesgo (%)',
    timeWindow: 'Ventana temporal',
    startMonthAria: 'Mes inicial',
    endMonthAria: 'Mes final',
    adjNote: (date: string) => `Precios ajustados (splits + dividendos). Dataset: ${date}.`,
    errNeedAsset: 'Agrega al menos un ETF al portafolio.',
    errNeedWeight: 'Asigna un peso mayor a 0%.',
    loadingData: 'Cargando series históricas en JSON columnar...',
    evaluatedRange: 'Rango evaluado:',
    monthsUnit: 'meses',
    yearsUnit: 'a',
    localCache: 'Caché local instantánea',
    sendToMc: 'Proyectar en Monte Carlo',
    crisisTitle: 'Pruebas de Estrés en Crisis Históricas',
    crisisSub: 'Retorno TWR real durante grandes caídas y ciclos alcistas cubiertos por tu rango de fechas.',
    colRegime: 'Episodio de Mercado',
    colPeriod: 'Periodo',
    colPortRet: 'Portafolio',
    colBenchRet: (sym: string) => `Benchmark (${sym})`,
    colAlpha: 'Diferencia',
    colRegimeDd: 'DD en Crisis',
    corrTitle: 'Matriz de Correlación entre Activos (Mensual)',
    corrSub: (m: number) =>
      `Correlación de Pearson en ${m} meses comunes. Valores bajos (< 0.40) indican mejor diversificación real.`,
    kpiFinal: 'Valor Final',
    kpiInvested: 'Aportado',
    kpiCagr: 'CAGR (TWR)',
    kpiTwrTotal: 'TWR Total',
    kpiMaxDd: 'Max Drawdown',
    kpiWorstMo: 'Peor mes',
    kpiSharpe: 'Sharpe Ratio',
    kpiVol: 'Volatilidad',
    growthTitle: 'Crecimiento Histórico del Portafolio',
    growthSub: 'Usa la barra inferior o el scroll del ratón para hacer zoom temporal.',
    modeUsd: 'Valor USD',
    modeTwr: 'Base $10k (TWR)',
    logScale: 'Escala Log',
    sPortfolio: 'Tu Portafolio',
    sBenchmark: (sym: string) => `Benchmark (${sym})`,
    sInvested: 'Capital aportado',
    ddTitle: 'Drawdowns Históricos (Underwater TWR)',
    ddSub: 'Caída porcentual desde el máximo previo sin distorsión de aportes mensuales.',
    ddPngToast: 'Gráfico de Drawdown exportado en PNG',
    annualTitle: 'Retornos por Año Calendario',
    annualSub: 'Retorno anual compuesto (TWR) de tu portafolio frente al benchmark.',
    metricsTitle: 'Resumen Comparativo de Métricas',
    colMetric: 'Métrica',
    colPortfolio: 'Tu Portafolio',
    colBenchmark: (sym: string) => `Benchmark (${sym})`,
    mFinal: 'Valor Final',
    mInvested: 'Capital Total Aportado',
    mProfit: 'Ganancia Neta',
    mCagr: 'CAGR (Anualizado TWR)',
    mTwr: 'Retorno Acumulado (TWR)',
    mVol: 'Volatilidad Anualizada',
    mDd: 'Máximo Drawdown (TWR)',
    mSharpe: (rf: number) => `Sharpe Ratio (Rf = ${rf}%)`,
    mSortino: 'Sortino Ratio',
    mCalmar: 'Calmar Ratio (CAGR / |Max DD|)',
    mBestMo: 'Mejor Mes',
    mWorstMo: 'Peor Mes',
    mPosMo: 'Meses Positivos',
    csvName: 'backtest-portafolio',
    csvBaseHeaders: [
      'Fecha',
      'Valor Portafolio (USD)',
      'Capital Aportado (USD)',
      'Indice TWR',
      'Retorno Mensual (%)',
      'Drawdown (%)',
    ],
    csvBenchHeaders: (sym: string) => [
      `Valor ${sym} (USD)`,
      `TWR ${sym}`,
      `Drawdown ${sym} (%)`,
    ],
  },
} as const;

function parseRebalance(val: number): RebalanceFrequency {
  if (val === 0 || val === 3 || val === 12) return val;
  return 12;
}

export function BacktestTool({
  lang = 'en',
  initialCatalog = [],
  initialUpdatedAt = '',
  initialTickerMap = {},
}: BacktestToolProps) {
  const t = COPY[lang];
  const [catalog, setCatalog] = useState<TickerCatalogItem[]>(initialCatalog);
  const [catalogUpdatedAt, setCatalogUpdatedAt] = useState<string>(initialUpdatedAt);
  const [tickerMap, setTickerMap] = useState<Record<string, TickerSeries>>(initialTickerMap);
  const [loadingIndex, setLoadingIndex] = useState(initialCatalog.length === 0);
  const [loadingTickers, setLoadingTickers] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [allocations, setAllocations] = useState<AllocationItem[]>(DEFAULT_ALLOCATIONS);
  const [activePreset, setActivePreset] = useState<string | null>('voo-schd');
  const [initialAmount, setInitialAmount] = useState(10000);
  const [monthlyContribution, setMonthlyContribution] = useState(500);
  const [rebalanceMonths, setRebalanceMonths] = useState<RebalanceFrequency>(12);
  const [benchmarkSymbol, setBenchmarkSymbol] = useState<string>('SPY');
  const [riskFreeRatePct, setRiskFreeRatePct] = useState<number>(4);
  const [startDateFilter, setStartDateFilter] = useState<string>('');
  const [endDateFilter, setEndDateFilter] = useState<string>('');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [logScale, setLogScale] = useState(false);
  const [curveMode, setCurveMode] = useState<'usd' | 'twr'>('usd');
  const [hydrated, setHydrated] = useState(false);

  const growthChartRef = useRef<EChartBoxHandle | null>(null);
  const drawdownChartRef = useRef<EChartBoxHandle | null>(null);
  const theme = useTheme();
  const palette = useMemo(() => getChartPalette(theme), [theme]);

  useEffect(() => {
    const params = getSearchParams();
    if (params.toString().length > 0) {
      setActivePreset(null);
      const parsedAlloc = decodeAllocation(params.get('a'));
      if (parsedAlloc.length > 0) setAllocations(parsedAlloc);
      setInitialAmount(readNumberParam(params, 'init', 10000, 0, 10000000));
      setMonthlyContribution(readNumberParam(params, 'dca', 500, 0, 100000));
      setRebalanceMonths(parseRebalance(readNumberParam(params, 'reb', 12)));
      setBenchmarkSymbol(readStringParam(params, 'bench', 'SPY'));
      setRiskFreeRatePct(readNumberParam(params, 'rf', 4, 0, 15));
      setStartDateFilter(readStringParam(params, 'from', ''));
      setEndDateFilter(readStringParam(params, 'to', ''));
    }
    setHydrated(true);

    fetchTickerIndex()
      .then((data) => {
        setCatalog(data.tickers);
        setCatalogUpdatedAt(data.updatedAt);
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Error loading ticker catalog.');
      })
      .finally(() => setLoadingIndex(false));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    syncUrlParams({
      a: encodeAllocation(allocations),
      init: initialAmount,
      dca: monthlyContribution,
      reb: rebalanceMonths,
      bench: benchmarkSymbol === 'NONE' ? 'NONE' : benchmarkSymbol,
      rf: riskFreeRatePct,
      from: startDateFilter || undefined,
      to: endDateFilter || undefined,
    });
  }, [
    allocations,
    initialAmount,
    monthlyContribution,
    rebalanceMonths,
    benchmarkSymbol,
    riskFreeRatePct,
    startDateFilter,
    endDateFilter,
    hydrated,
  ]);

  const requiredSymbols = useMemo(() => {
    const set = new Set<string>();
    for (const item of allocations) {
      if (item.symbol) set.add(item.symbol.toUpperCase());
    }
    if (benchmarkSymbol && benchmarkSymbol !== 'NONE') {
      set.add(benchmarkSymbol.toUpperCase());
    }
    return Array.from(set).sort();
  }, [allocations, benchmarkSymbol]);

  const symbolsKey = requiredSymbols.join(',');

  useEffect(() => {
    const missing = requiredSymbols.filter((sym) => !tickerMap[sym]);
    if (missing.length === 0) return;

    let cancelled = false;
    setLoadingTickers(true);
    setErrorMsg(null);

    fetchManyTickers(missing)
      .then((fetched) => {
        if (!cancelled) {
          setTickerMap((prev) => ({ ...prev, ...fetched }));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Error fetching series.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingTickers(false);
      });

    return () => {
      cancelled = true;
    };
  }, [symbolsKey]);

  const totalWeight = useMemo(
    () => allocations.reduce((acc, item) => acc + (Number.isFinite(item.weight) ? item.weight : 0), 0),
    [allocations],
  );
  const weightSumValid = Math.abs(totalWeight - 100) < 0.05;

  const availableRange = useMemo(() => {
    let minStart = '';
    let maxEnd = '9999-99';
    let count = 0;

    for (const sym of requiredSymbols) {
      const series = tickerMap[sym];
      if (!series || series.dates.length === 0) continue;
      count++;
      if (series.dates[0] > minStart) minStart = series.dates[0];
      const last = series.dates[series.dates.length - 1];
      if (last < maxEnd) maxEnd = last;
    }

    return count === requiredSymbols.length && count > 0 ? { minStart, maxEnd } : null;
  }, [requiredSymbols, tickerMap]);

  const { result, calcError } = useMemo(() => {
    if (allocations.length === 0) {
      return { result: null, calcError: t.errNeedAsset };
    }
    if (totalWeight <= 0) {
      return { result: null, calcError: t.errNeedWeight };
    }
    for (const sym of requiredSymbols) {
      if (!tickerMap[sym]) {
        return { result: null, calcError: null };
      }
    }

    try {
      const comparison = runBacktestWithBenchmark(
        {
          allocations,
          initialAmount,
          monthlyContribution,
          rebalanceMonths,
          annualRiskFreeRate: riskFreeRatePct / 100,
          startDate: startDateFilter || undefined,
          endDate: endDateFilter || undefined,
        },
        tickerMap,
        benchmarkSymbol === 'NONE' ? null : benchmarkSymbol,
      );
      return { result: comparison, calcError: null };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Backtest calculation error.',
      };
    }
  }, [
    allocations,
    totalWeight,
    requiredSymbols,
    tickerMap,
    initialAmount,
    monthlyContribution,
    rebalanceMonths,
    riskFreeRatePct,
    startDateFilter,
    endDateFilter,
    benchmarkSymbol,
    t.errNeedAsset,
    t.errNeedWeight,
  ]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const selected = new Set(allocations.map((a) => a.symbol));
    return catalog.filter((item) => {
      if (selected.has(item.symbol)) return false;
      if (!q) return true;
      const localizedCat = translateCategory(item.category, lang).toLowerCase();
      return (
        item.symbol.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        localizedCat.includes(q)
      );
    });
  }, [catalog, searchQuery, allocations, lang]);

  const addAsset = (symbol: string) => {
    setActivePreset(null);
    setAllocations((prev) => {
      if (prev.some((a) => a.symbol === symbol)) return prev;
      const remaining = Math.max(0, Math.round((100 - totalWeight) * 10) / 10);
      return [...prev, { symbol, weight: remaining > 0 ? remaining : 10 }];
    });
    setSearchQuery('');
    setSearchOpen(false);
    toast.success(t.addedToast(symbol));
  };

  const updateWeight = (symbol: string, nextWeight: number) => {
    setActivePreset(null);
    setAllocations((prev) =>
      prev.map((a) => (a.symbol === symbol ? { ...a, weight: Math.max(0, nextWeight) } : a)),
    );
  };

  const removeAsset = (symbol: string) => {
    setActivePreset(null);
    setAllocations((prev) => prev.filter((a) => a.symbol !== symbol));
  };

  const normalizeWeightsTo100 = () => {
    if (totalWeight <= 0) return;
    setAllocations((prev) => {
      const scaled = prev.map((a) => ({
        ...a,
        weight: Math.round((a.weight / totalWeight) * 1000) / 10,
      }));
      const sum = scaled.reduce((acc, i) => acc + i.weight, 0);
      if (scaled.length > 0) {
        scaled[0].weight = Math.round((scaled[0].weight + (100 - sum)) * 10) / 10;
      }
      return scaled;
    });
    toast.success(t.normalizeToast);
  };

  const equalWeights = () => {
    if (allocations.length === 0) return;
    setActivePreset(null);
    const each = Math.floor(1000 / allocations.length) / 10;
    setAllocations((prev) =>
      prev.map((a, idx) => ({
        ...a,
        weight:
          idx === 0 ? Math.round((100 - each * (prev.length - 1)) * 10) / 10 : each,
      })),
    );
    toast(t.equalToast);
  };

  const growthChartOption = useMemo<ChartOption>(() => {
    if (!result) return {};
    const { portfolio, benchmark, benchmarkSymbol: benchSym } = result;
    const dates = portfolio.series.map((p) => p.date);
    const useTwr = curveMode === 'twr';

    const seriesList: NonNullable<ChartOption['series']> = [
      {
        name: t.sPortfolio,
        type: 'line',
        smooth: false,
        symbol: 'none',
        itemStyle: { color: palette.emerald },
        lineStyle: { width: 2.8 },
        areaStyle: logScale
          ? undefined
          : {
              color: verticalGradient('rgba(16, 185, 129, 0.3)', 'rgba(16, 185, 129, 0.01)'),
            },
        data: portfolio.series.map((p) => (useTwr ? p.twrIndex * 10000 : p.value)),
      },
    ];

    if (benchmark && benchSym) {
      seriesList.push({
        name: t.sBenchmark(benchSym),
        type: 'line',
        smooth: false,
        symbol: 'none',
        itemStyle: { color: palette.indigo },
        lineStyle: { width: 2.2 },
        data: benchmark.series.map((p) => (useTwr ? p.twrIndex * 10000 : p.value)),
      });
    }

    if (!useTwr) {
      seriesList.push({
        name: t.sInvested,
        type: 'line',
        smooth: false,
        symbol: 'none',
        itemStyle: { color: palette.slate },
        lineStyle: { width: 1.5, type: 'dashed' },
        data: portfolio.series.map((p) => p.invested),
      });
    }

    return {
      tooltip: {
        trigger: 'axis',
        ...buildTooltipStyle(palette),
        valueFormatter: (val) => formatCurrency(Number(val)),
      },
      legend: { top: 0, textStyle: { color: palette.legendText, fontSize: 12 } },
      grid: { left: 16, right: 16, top: 44, bottom: 56, containLabel: true },
      dataZoom: [
        { type: 'inside', start: 0, end: 100 },
        {
          type: 'slider',
          height: 24,
          bottom: 8,
          borderColor: palette.zoomBorder,
          fillerColor: palette.zoomFiller,
          handleStyle: { color: palette.zoomHandle },
          textStyle: { color: palette.axisLabel, fontFamily: 'JetBrains Mono', fontSize: 10 },
        },
      ],
      xAxis: {
        type: 'category',
        data: dates,
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.axisLabel, fontSize: 11, fontFamily: 'JetBrains Mono' },
      },
      yAxis: {
        type: logScale ? 'log' : 'value',
        scale: true,
        axisLabel: {
          color: palette.axisLabel,
          fontSize: 11,
          fontFamily: 'JetBrains Mono',
          formatter: (v: number) => formatCompactCurrency(v),
        },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: seriesList,
    };
  }, [result, logScale, curveMode, palette, t]);

  const drawdownChartOption = useMemo<ChartOption>(() => {
    if (!result) return {};
    const { portfolio, benchmark, benchmarkSymbol: benchSym } = result;
    const dates = portfolio.series.map((p) => p.date);

    const seriesList: NonNullable<ChartOption['series']> = [
      {
        name: t.sPortfolio,
        type: 'line',
        symbol: 'none',
        itemStyle: { color: palette.rose },
        lineStyle: { width: 2.2 },
        areaStyle: {
          color: verticalGradient('rgba(244, 63, 94, 0.05)', 'rgba(244, 63, 94, 0.3)'),
        },
        data: portfolio.series.map((p) => Number((p.drawdown * 100).toFixed(2))),
      },
    ];

    if (benchmark && benchSym) {
      seriesList.push({
        name: t.sBenchmark(benchSym),
        type: 'line',
        symbol: 'none',
        itemStyle: { color: palette.slate },
        lineStyle: { width: 1.6, type: 'dashed' },
        data: benchmark.series.map((p) => Number((p.drawdown * 100).toFixed(2))),
      });
    }

    return {
      tooltip: {
        trigger: 'axis',
        ...buildTooltipStyle(palette),
        valueFormatter: (val) => `${Number(val).toFixed(2)}%`,
      },
      legend: { top: 0, textStyle: { color: palette.legendText, fontSize: 12 } },
      grid: { left: 16, right: 16, top: 38, bottom: 20, containLabel: true },
      xAxis: {
        type: 'category',
        data: dates,
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.axisLabel, fontSize: 11, fontFamily: 'JetBrains Mono' },
      },
      yAxis: {
        type: 'value',
        max: 0,
        axisLabel: {
          color: palette.axisLabel,
          fontSize: 11,
          fontFamily: 'JetBrains Mono',
          formatter: (v: number) => `${v}%`,
        },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: seriesList,
    };
  }, [result, palette, t]);

  const annualReturnsOption = useMemo<ChartOption>(() => {
    if (!result) return {};
    const portAnnual = result.portfolio.metrics.annualReturns;
    const benchAnnual = result.benchmark?.metrics.annualReturns ?? [];
    const years = portAnnual.map((a) => a.year);

    const seriesList: NonNullable<ChartOption['series']> = [
      {
        name: t.sPortfolio,
        type: 'bar',
        barMaxWidth: 22,
        itemStyle: { color: palette.emerald, borderRadius: [5, 5, 0, 0] },
        data: portAnnual.map((a) => Number((a.returnPct * 100).toFixed(2))),
      },
    ];

    if (result.benchmark && result.benchmarkSymbol) {
      const benchByYear = new Map(benchAnnual.map((b) => [b.year, b.returnPct]));
      seriesList.push({
        name: t.sBenchmark(result.benchmarkSymbol),
        type: 'bar',
        barMaxWidth: 22,
        itemStyle: { color: palette.indigo, borderRadius: [5, 5, 0, 0] },
        data: years.map((yr) => Number(((benchByYear.get(yr) ?? 0) * 100).toFixed(2))),
      });
    }

    return {
      tooltip: {
        trigger: 'axis',
        ...buildTooltipStyle(palette),
        axisPointer: { type: 'shadow' },
        valueFormatter: (val) => `${Number(val) > 0 ? '+' : ''}${Number(val).toFixed(2)}%`,
      },
      legend: { top: 0, textStyle: { color: palette.legendText, fontSize: 12 } },
      grid: { left: 16, right: 16, top: 38, bottom: 20, containLabel: true },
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
          formatter: (v: number) => `${v}%`,
        },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: seriesList,
    };
  }, [result, palette, t]);

  const handleExportCsv = () => {
    if (!result) return;
    const { portfolio, benchmark, benchmarkSymbol: benchSym } = result;
    const headers = [
      ...t.csvBaseHeaders,
      ...(benchmark && benchSym ? t.csvBenchHeaders(benchSym) : []),
    ];

    const rows = portfolio.series.map((p, i) => {
      const b = benchmark?.series[i];
      return [
        p.date,
        p.value.toFixed(2),
        p.invested.toFixed(2),
        p.twrIndex.toFixed(6),
        (p.monthlyReturn * 100).toFixed(3),
        (p.drawdown * 100).toFixed(2),
        ...(b
          ? [b.value.toFixed(2), b.twrIndex.toFixed(6), (b.drawdown * 100).toFixed(2)]
          : []),
      ];
    });

    exportToCsv(t.csvName, headers, rows);
  };

  const portMetrics = result?.portfolio.metrics;
  const benchMetrics = result?.benchmark?.metrics;

  const crisisResults = useMemo(() => {
    if (!result) return [];
    return calculateCrisisStressTests(result.portfolio.series, result.benchmark?.series);
  }, [result]);

  const correlationMatrix = useMemo(() => {
    if (!result) return null;
    const syms = result.portfolio.normalizedWeights.map((w) => w.symbol);
    if (result.benchmarkSymbol && !syms.includes(result.benchmarkSymbol)) {
      syms.push(result.benchmarkSymbol);
    }
    return calculateCorrelationMatrix(
      syms,
      tickerMap,
      result.portfolio.startDate,
      result.portfolio.endDate,
    );
  }, [result, tickerMap]);

  const monteCarloBridgeUrl = useMemo(() => {
    if (!portMetrics) return null;
    const base = localizePath('/tools/montecarlo', lang);
    const retPct = Math.max(1, Math.min(18, Number((portMetrics.cagr * 100).toFixed(2))));
    const volPct = Math.max(
      2,
      Math.min(35, Number((portMetrics.annualizedVolatility * 100).toFixed(2))),
    );
    const params = new URLSearchParams({
      init: String(initialAmount),
      dca: String(monthlyContribution),
      ret: String(retPct),
      vol: String(volPct),
      yrs: '25',
      sims: '5000',
    });
    return `${base}?${params.toString()}`;
  }, [portMetrics, initialAmount, monthlyContribution, lang]);

  function getCorrCellStyle(val: number, isDiag: boolean): string {
    if (isDiag) return 'bg-[var(--bg-elevated)] text-[var(--text-muted)]';
    if (val <= 0.15) return 'bg-emerald-500/22 text-emerald-300 [.light_&]:text-emerald-800';
    if (val <= 0.45) return 'bg-teal-500/15 text-teal-300 [.light_&]:text-teal-800';
    if (val <= 0.75) return 'bg-amber-500/14 text-amber-300 [.light_&]:text-amber-800';
    return 'bg-rose-500/18 text-rose-300 [.light_&]:text-rose-800';
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t.portfolios}
          </span>
          {PRESETS.map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setAllocations(preset.allocations);
                  setBenchmarkSymbol(preset.benchmark);
                  setRebalanceMonths(preset.rebalance);
                  setStartDateFilter('');
                  setEndDateFilter('');
                  setActivePreset(preset.id);
                  toast.success(`${t.presetLoaded} ${preset.label[lang]}`);
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? 'border-indigo-500/60 bg-indigo-500/18 text-indigo-300 [.light_&]:text-indigo-800'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-indigo-500/40 hover:text-[var(--text-primary)]'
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
            result ? () => growthChartRef.current?.exportPng(`${t.csvName}-growth.png`) : undefined
          }
          onReset={() => {
            setAllocations(DEFAULT_ALLOCATIONS);
            setActivePreset('voo-schd');
            setInitialAmount(10000);
            setMonthlyContribution(500);
            setRebalanceMonths(12);
            setBenchmarkSymbol('SPY');
            setRiskFreeRatePct(4);
            setStartDateFilter('');
            setEndDateFilter('');
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-4 space-y-5">
          <div className="finlab-panel rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-mono-num text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                {t.allocTitle}
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono-num text-[11px] font-bold ${
                  weightSumValid
                    ? 'bg-emerald-500/15 text-emerald-400 [.light_&]:text-emerald-700 border border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 [.light_&]:text-amber-800 border border-amber-500/30'
                }`}
              >
                {totalWeight.toFixed(1)}%
              </span>
            </div>

            {totalWeight > 0 && (
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-input)] ring-1 ring-[var(--border-subtle)]">
                {allocations.map((item, idx) => {
                  const pct = (item.weight / totalWeight) * 100;
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={item.symbol}
                      title={`${item.symbol}: ${pct.toFixed(1)}%`}
                      style={{
                        width: `${pct}%`,
                        backgroundColor: ASSET_COLORS[idx % ASSET_COLORS.length],
                      }}
                      className="h-full transition-all duration-300"
                    />
                  );
                })}
              </div>
            )}

            <div className="relative">
              <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 focus-within:border-emerald-500/70 focus-within:ring-2 focus-within:ring-emerald-500/20 transition">
                <Search className="mr-2 h-4 w-4 text-[var(--text-muted)]" />
                <input
                  type="text"
                  placeholder={t.searchPlaceholder}
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  className="w-full bg-transparent text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                />
              </div>

              {searchOpen && (
                <div className="absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface-solid)] p-1.5 shadow-2xl">
                  <div className="flex items-center justify-between px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                    <span>{t.availableEtfs(filteredCatalog.length)}</span>
                    <button
                      type="button"
                      onClick={() => setSearchOpen(false)}
                      className="text-emerald-400 [.light_&]:text-emerald-700 hover:underline cursor-pointer"
                    >
                      {t.close}
                    </button>
                  </div>
                  {filteredCatalog.length === 0 ? (
                    <p className="px-3 py-3 text-xs text-[var(--text-muted)]">{t.noMatches}</p>
                  ) : (
                    filteredCatalog.map((item) => (
                      <button
                        key={item.symbol}
                        type="button"
                        onClick={() => addAsset(item.symbol)}
                        className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left hover:bg-emerald-500/10 transition cursor-pointer"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num font-bold text-xs text-emerald-400 [.light_&]:text-emerald-700">
                              {item.symbol}
                            </span>
                            <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                              {translateCategory(item.category, lang)}
                            </span>
                          </div>
                          <p className="truncate text-xs text-[var(--text-secondary)]">
                            {item.name}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                            {item.start.slice(0, 4)}–{item.end.slice(0, 4)}
                          </span>
                          <Plus className="h-3.5 w-3.5 text-emerald-400" />
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              {allocations.map((item, idx) => {
                const meta = catalog.find((c) => c.symbol === item.symbol);
                const dotColor = ASSET_COLORS[idx % ASSET_COLORS.length];
                return (
                  <div
                    key={item.symbol}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: dotColor }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                            {item.symbol}
                          </span>
                          {meta && (
                            <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                              {meta.start.slice(0, 4)}+
                            </span>
                          )}
                        </div>
                        {meta && (
                          <p className="truncate text-[11px] text-[var(--text-muted)]">
                            {meta.name}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1">
                        <input
                          type="number"
                          aria-label={`${item.symbol} weight`}
                          min={0}
                          max={100}
                          step={5}
                          value={item.weight}
                          onChange={(e) => updateWeight(item.symbol, Number(e.target.value))}
                          className="w-12 bg-transparent text-right font-mono-num text-sm font-bold text-[var(--text-primary)] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />
                        <span className="ml-0.5 font-mono-num text-xs text-[var(--text-muted)]">
                          %
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${item.symbol}`}
                        onClick={() => removeAsset(item.symbol)}
                        disabled={allocations.length <= 1}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-500/15 hover:text-rose-400 disabled:opacity-30 transition cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={equalWeights}
                className="text-xs font-semibold text-[var(--text-muted)] hover:text-emerald-400 transition cursor-pointer"
              >
                {t.equalWeights}
              </button>
              {!weightSumValid && (
                <button
                  type="button"
                  onClick={normalizeWeightsTo100}
                  className="inline-flex items-center gap-1 rounded-xl bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-300 [.light_&]:text-amber-800 hover:bg-amber-500/30 transition cursor-pointer"
                >
                  <Scale className="h-3.5 w-3.5" />
                  {t.normalizeBtn}
                </button>
              )}
            </div>
          </div>

          <div className="finlab-panel rounded-3xl p-5 sm:p-6 space-y-5">
            <h2 className="border-b border-[var(--border-subtle)] pb-3 font-mono-num text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
              {t.rulesTitle}
            </h2>

            <SliderInput
              label={t.initialInvestment}
              value={initialAmount}
              onChange={setInitialAmount}
              min={100}
              max={5000000}
              sliderMax={250000}
              step={500}
              prefix="$"
            />

            <SliderInput
              label={t.monthlyDca}
              value={monthlyContribution}
              onChange={setMonthlyContribution}
              min={0}
              max={50000}
              sliderMax={5000}
              step={50}
              prefix="$"
            />

            <div className="space-y-2">
              <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
                {t.rebalancing}
              </span>
              <SegmentedControl
                value={rebalanceMonths}
                onChange={setRebalanceMonths}
                options={[
                  { value: 0, label: t.rebNever },
                  { value: 3, label: t.rebQuarterly },
                  { value: 12, label: t.rebAnnual },
                ]}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="benchmark-select"
                  className="text-xs font-semibold text-[var(--text-muted)]"
                >
                  {t.benchmark}
                </label>
                <select
                  id="benchmark-select"
                  value={benchmarkSymbol}
                  onChange={(e) => setBenchmarkSymbol(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-xs sm:text-sm font-semibold text-[var(--text-primary)] outline-none focus:border-emerald-500/70"
                >
                  <option value="SPY">SPY (S&amp;P 500)</option>
                  <option value="VOO">VOO (S&amp;P 500)</option>
                  <option value="VTI">VTI (Total US)</option>
                  <option value="QQQ">QQQ (Nasdaq-100)</option>
                  <option value="BND">{t.benchBonds}</option>
                  <option value="NONE">{t.benchNone}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="rf-input" className="text-xs font-semibold text-[var(--text-muted)]">
                  {t.riskFreeRate}
                </label>
                <input
                  id="rf-input"
                  type="number"
                  min={0}
                  max={12}
                  step={0.25}
                  value={riskFreeRatePct}
                  onChange={(e) => setRiskFreeRatePct(Number(e.target.value) || 0)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 font-mono-num text-sm font-bold text-[var(--text-primary)] outline-none focus:border-emerald-500/70"
                />
              </div>
            </div>

            {availableRange && (
              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span>{t.timeWindow}</span>
                  <span className="font-mono-num">
                    {availableRange.minStart} → {availableRange.maxEnd}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="month"
                    aria-label={t.startMonthAria}
                    min={availableRange.minStart}
                    max={endDateFilter || availableRange.maxEnd}
                    value={startDateFilter || availableRange.minStart}
                    onChange={(e) => setStartDateFilter(e.target.value)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 font-mono-num text-xs font-medium text-[var(--text-primary)] outline-none focus:border-emerald-500/70"
                  />
                  <input
                    type="month"
                    aria-label={t.endMonthAria}
                    min={startDateFilter || availableRange.minStart}
                    max={availableRange.maxEnd}
                    value={endDateFilter || availableRange.maxEnd}
                    onChange={(e) => setEndDateFilter(e.target.value)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 font-mono-num text-xs font-medium text-[var(--text-primary)] outline-none focus:border-emerald-500/70"
                  />
                </div>
              </div>
            )}

            {catalogUpdatedAt && (
              <p className="text-[11px] text-[var(--text-muted)]">
                {t.adjNote(catalogUpdatedAt)}
              </p>
            )}
          </div>
        </aside>

        <div className="lg:col-span-8 space-y-5">
          {(errorMsg || calcError) && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-sm text-rose-300 [.light_&]:text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg || calcError}</span>
            </div>
          )}

          {(loadingIndex || loadingTickers) && !result && (
            <div className="finlab-panel flex h-72 items-center justify-center rounded-3xl">
              <div className="flex items-center gap-2.5 text-sm text-[var(--text-muted)]">
                <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
                {t.loadingData}
              </div>
            </div>
          )}

          {result && portMetrics && (
            <>
              <div className="finlab-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs text-[var(--text-secondary)]">
                <span>
                  {t.evaluatedRange}{' '}
                  <strong className="font-mono-num text-[var(--text-primary)]">
                    {formatYearMonth(result.portfolio.startDate, lang)} –{' '}
                    {formatYearMonth(result.portfolio.endDate, lang)}
                  </strong>{' '}
                  <span className="font-mono-num text-[var(--text-muted)]">
                    ({portMetrics.months} {t.monthsUnit} · {(portMetrics.months / 12).toFixed(1)}
                    {t.yearsUnit})
                  </span>
                </span>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-mono-num text-[11px] font-semibold text-emerald-400 [.light_&]:text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {t.localCache}
                  </span>
                  {monteCarloBridgeUrl && (
                    <a
                      href={monteCarloBridgeUrl}
                      className="inline-flex items-center gap-1 rounded-lg border border-violet-500/40 bg-violet-500/15 px-2.5 py-1 text-[11px] font-bold text-violet-300 [.light_&]:text-violet-800 hover:bg-violet-500/25 transition"
                    >
                      <Sparkles className="h-3 w-3" />
                      {t.sendToMc}
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label={t.kpiFinal}
                  value={formatCurrency(portMetrics.finalValue)}
                  sublabel={`${t.kpiInvested}: ${formatCurrency(portMetrics.totalInvested)}`}
                  tone="accent"
                  icon={<TrendingUp className="h-4 w-4" />}
                />
                <StatCard
                  label={t.kpiCagr}
                  value={formatPercent(portMetrics.cagr, true)}
                  sublabel={
                    benchMetrics && result.benchmarkSymbol
                      ? `${result.benchmarkSymbol}: ${formatPercent(benchMetrics.cagr, true)}`
                      : `${t.kpiTwrTotal}: ${formatPercent(portMetrics.totalTwrReturn, true)}`
                  }
                  tone={portMetrics.cagr >= 0 ? 'positive' : 'negative'}
                  icon={<BarChart3 className="h-4 w-4" />}
                />
                <StatCard
                  label={t.kpiMaxDd}
                  value={formatPercent(portMetrics.maxDrawdown)}
                  sublabel={
                    benchMetrics && result.benchmarkSymbol
                      ? `${result.benchmarkSymbol}: ${formatPercent(benchMetrics.maxDrawdown)}`
                      : `${t.kpiWorstMo}: ${formatPercent(portMetrics.worstMonth)}`
                  }
                  tone="negative"
                  icon={<ShieldAlert className="h-4 w-4" />}
                />
                <StatCard
                  label={t.kpiSharpe}
                  value={formatRatio(portMetrics.sharpeRatio)}
                  sublabel={`${t.kpiVol}: ${formatPercent(portMetrics.annualizedVolatility)}`}
                  tone={portMetrics.sharpeRatio >= 1 ? 'positive' : 'neutral'}
                  icon={<Activity className="h-4 w-4" />}
                />
              </div>

              <div className="finlab-panel rounded-3xl p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {t.growthTitle}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">{t.growthSub}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="w-56">
                      <SegmentedControl
                        size="sm"
                        value={curveMode}
                        onChange={setCurveMode}
                        options={[
                          { value: 'usd', label: t.modeUsd },
                          { value: 'twr', label: t.modeTwr },
                        ]}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setLogScale((v) => !v)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        logScale
                          ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 [.light_&]:text-emerald-800'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-pill)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {t.logScale}
                    </button>
                  </div>
                </div>

                <EChartBox ref={growthChartRef} option={growthChartOption} height={390} />
              </div>

              <div className="finlab-panel rounded-3xl p-5 sm:p-6">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">{t.ddTitle}</h3>
                    <p className="text-xs text-[var(--text-muted)]">{t.ddSub}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      drawdownChartRef.current?.exportPng(`${t.csvName}-drawdowns.png`);
                      toast.success(t.ddPngToast);
                    }}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    PNG
                  </button>
                </div>
                <EChartBox ref={drawdownChartRef} option={drawdownChartOption} height={240} />
              </div>

              <div className="finlab-panel rounded-3xl p-5 sm:p-6">
                <h3 className="mb-1 text-base font-bold text-[var(--text-primary)]">
                  {t.annualTitle}
                </h3>
                <p className="mb-3 text-xs text-[var(--text-muted)]">{t.annualSub}</p>
                <EChartBox option={annualReturnsOption} height={250} />
              </div>

              <div className="finlab-panel rounded-3xl overflow-hidden">
                <div className="border-b border-[var(--border-subtle)] px-5 py-4">
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">{t.metricsTitle}</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[var(--bg-elevated)] font-mono-num text-[11px] uppercase text-[var(--text-muted)]">
                      <tr>
                        <th className="px-5 py-3 font-semibold">{t.colMetric}</th>
                        <th className="px-5 py-3 text-right font-semibold text-emerald-400 [.light_&]:text-emerald-700">
                          {t.colPortfolio}
                        </th>
                        {benchMetrics && result.benchmarkSymbol && (
                          <th className="px-5 py-3 text-right font-semibold text-indigo-300 [.light_&]:text-indigo-700">
                            {t.colBenchmark(result.benchmarkSymbol)}
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)] font-mono-num">
                      {[
                        {
                          label: t.mFinal,
                          p: formatCurrency(portMetrics.finalValue),
                          b: benchMetrics ? formatCurrency(benchMetrics.finalValue) : null,
                          win: benchMetrics
                            ? portMetrics.finalValue > benchMetrics.finalValue
                            : false,
                        },
                        {
                          label: t.mInvested,
                          p: formatCurrency(portMetrics.totalInvested),
                          b: benchMetrics ? formatCurrency(benchMetrics.totalInvested) : null,
                          win: false,
                        },
                        {
                          label: t.mProfit,
                          p: formatCurrency(portMetrics.totalProfit),
                          b: benchMetrics ? formatCurrency(benchMetrics.totalProfit) : null,
                          win: benchMetrics
                            ? portMetrics.totalProfit > benchMetrics.totalProfit
                            : false,
                        },
                        {
                          label: t.mCagr,
                          p: formatPercent(portMetrics.cagr, true),
                          b: benchMetrics ? formatPercent(benchMetrics.cagr, true) : null,
                          win: benchMetrics ? portMetrics.cagr > benchMetrics.cagr : false,
                        },
                        {
                          label: t.mTwr,
                          p: formatPercent(portMetrics.totalTwrReturn, true),
                          b: benchMetrics
                            ? formatPercent(benchMetrics.totalTwrReturn, true)
                            : null,
                          win: benchMetrics
                            ? portMetrics.totalTwrReturn > benchMetrics.totalTwrReturn
                            : false,
                        },
                        {
                          label: t.mVol,
                          p: formatPercent(portMetrics.annualizedVolatility),
                          b: benchMetrics
                            ? formatPercent(benchMetrics.annualizedVolatility)
                            : null,
                          win: benchMetrics
                            ? portMetrics.annualizedVolatility < benchMetrics.annualizedVolatility
                            : false,
                        },
                        {
                          label: t.mDd,
                          p: formatPercent(portMetrics.maxDrawdown),
                          b: benchMetrics ? formatPercent(benchMetrics.maxDrawdown) : null,
                          win: benchMetrics
                            ? portMetrics.maxDrawdown > benchMetrics.maxDrawdown
                            : false,
                        },
                        {
                          label: t.mSharpe(riskFreeRatePct),
                          p: formatRatio(portMetrics.sharpeRatio),
                          b: benchMetrics ? formatRatio(benchMetrics.sharpeRatio) : null,
                          win: benchMetrics
                            ? portMetrics.sharpeRatio > benchMetrics.sharpeRatio
                            : false,
                        },
                        {
                          label: t.mSortino,
                          p: formatRatio(portMetrics.sortinoRatio),
                          b: benchMetrics ? formatRatio(benchMetrics.sortinoRatio) : null,
                          win: benchMetrics
                            ? portMetrics.sortinoRatio > benchMetrics.sortinoRatio
                            : false,
                        },
                        {
                          label: t.mCalmar,
                          p: formatRatio(portMetrics.calmarRatio),
                          b: benchMetrics ? formatRatio(benchMetrics.calmarRatio) : null,
                          win: benchMetrics
                            ? portMetrics.calmarRatio > benchMetrics.calmarRatio
                            : false,
                        },
                        {
                          label: t.mBestMo,
                          p: formatPercent(portMetrics.bestMonth, true),
                          b: benchMetrics ? formatPercent(benchMetrics.bestMonth, true) : null,
                          win: false,
                        },
                        {
                          label: t.mWorstMo,
                          p: formatPercent(portMetrics.worstMonth),
                          b: benchMetrics ? formatPercent(benchMetrics.worstMonth) : null,
                          win: benchMetrics
                            ? portMetrics.worstMonth > benchMetrics.worstMonth
                            : false,
                        },
                        {
                          label: t.mPosMo,
                          p: formatPercent(portMetrics.positiveMonthsPct),
                          b: benchMetrics ? formatPercent(benchMetrics.positiveMonthsPct) : null,
                          win: false,
                        },
                      ].map((row) => (
                        <tr key={row.label} className="hover:bg-white/[0.03] transition">
                          <td className="px-5 py-2.5 font-sans font-medium text-[var(--text-secondary)]">
                            {row.label}
                          </td>
                          <td
                            className={`px-5 py-2.5 text-right font-bold ${
                              row.win
                                ? 'text-emerald-400 [.light_&]:text-emerald-700'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {row.p}
                          </td>
                          {benchMetrics && result.benchmarkSymbol && (
                            <td className="px-5 py-2.5 text-right text-[var(--text-muted)]">
                              {row.b}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pruebas de estrés en crisis históricas reales */}
              {crisisResults.length > 0 && (
                <div className="finlab-panel rounded-3xl overflow-hidden">
                  <div className="border-b border-[var(--border-subtle)] px-5 py-4">
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {t.crisisTitle}
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">{t.crisisSub}</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-[var(--bg-elevated)] font-mono-num text-[11px] uppercase text-[var(--text-muted)]">
                        <tr>
                          <th className="px-5 py-3 font-semibold">{t.colRegime}</th>
                          <th className="px-4 py-3 font-semibold">{t.colPeriod}</th>
                          <th className="px-4 py-3 text-right font-semibold">{t.colPortRet}</th>
                          {result.benchmarkSymbol && (
                            <>
                              <th className="px-4 py-3 text-right font-semibold">
                                {t.colBenchRet(result.benchmarkSymbol)}
                              </th>
                              <th className="px-4 py-3 text-right font-semibold">{t.colAlpha}</th>
                            </>
                          )}
                          <th className="px-5 py-3 text-right font-semibold">{t.colRegimeDd}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)] font-mono-num">
                        {crisisResults.map((c) => (
                          <tr key={c.id} className="hover:bg-white/[0.03] transition">
                            <td className="px-5 py-2.5 font-sans font-semibold text-[var(--text-primary)]">
                              {lang === 'es' ? c.labelEs : c.labelEn}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-[var(--text-muted)]">
                              {c.start} → {c.end}
                            </td>
                            <td
                              className={`px-4 py-2.5 text-right font-bold ${
                                c.portfolioReturn >= 0
                                  ? 'text-emerald-400 [.light_&]:text-emerald-700'
                                  : 'text-rose-400 [.light_&]:text-rose-700'
                              }`}
                            >
                              {formatPercent(c.portfolioReturn, true)}
                            </td>
                            {result.benchmarkSymbol && (
                              <>
                                <td className="px-4 py-2.5 text-right text-[var(--text-muted)]">
                                  {c.benchmarkReturn !== null
                                    ? formatPercent(c.benchmarkReturn, true)
                                    : '—'}
                                </td>
                                <td
                                  className={`px-4 py-2.5 text-right font-semibold ${
                                    (c.outperformance ?? 0) >= 0
                                      ? 'text-emerald-400 [.light_&]:text-emerald-700'
                                      : 'text-rose-400 [.light_&]:text-rose-700'
                                  }`}
                                >
                                  {c.outperformance !== null
                                    ? formatPercent(c.outperformance, true)
                                    : '—'}
                                </td>
                              </>
                            )}
                            <td className="px-5 py-2.5 text-right text-rose-400 [.light_&]:text-rose-700">
                              {formatPercent(c.portfolioMaxDd)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Matriz de correlación entre activos */}
              {correlationMatrix && (
                <div className="finlab-panel rounded-3xl overflow-hidden">
                  <div className="border-b border-[var(--border-subtle)] px-5 py-4 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                        <Grid3X3 className="h-4 w-4 text-emerald-400" />
                        {t.corrTitle}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        {t.corrSub(correlationMatrix.monthsUsed)}
                      </p>
                    </div>
                  </div>
                  <div className="overflow-x-auto p-4">
                    <table className="w-full border-separate border-spacing-1 text-center font-mono-num text-xs">
                      <thead>
                        <tr>
                          <th className="p-2 text-left text-[11px] text-[var(--text-muted)]">ETF</th>
                          {correlationMatrix.symbols.map((sym) => (
                            <th
                              key={sym}
                              className="p-2 font-bold text-[var(--text-primary)]"
                            >
                              {sym}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {correlationMatrix.symbols.map((rowSym, i) => (
                          <tr key={rowSym}>
                            <td className="p-2 text-left font-bold text-[var(--text-primary)]">
                              {rowSym}
                            </td>
                            {correlationMatrix.matrix[i].map((val, j) => (
                              <td
                                key={`${rowSym}-${correlationMatrix.symbols[j]}`}
                                className={`rounded-lg px-2.5 py-2 font-semibold ${getCorrCellStyle(
                                  val,
                                  i === j,
                                )}`}
                              >
                                {val.toFixed(2)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
