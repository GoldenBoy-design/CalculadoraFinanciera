import fs from 'node:fs';
import path from 'node:path';
import {
  runBacktestWithBenchmark,
  type BacktestComparisonResult,
  type TickerSeries,
} from './math/backtest';
import {
  calculateCrisisStressTests,
  type CrisisStressResult,
} from './math/analysis';
import { runLumpSumVsDca, type LumpSumVsDcaResult } from './math/lumpSumVsDca';
import { ETF_PROFILES, type EtfProfile } from './etfProfiles';
import type { TickerCatalogItem, TickerIndexPayload } from './tickerClient';

export interface PeerSnapshot {
  symbol: string;
  name: string;
  expenseRatio: string;
  cagr: number;
  maxDrawdown: number;
  sharpeRatio: number;
  startYear: string;
}

export interface EtfReportData {
  meta: TickerCatalogItem;
  profile: EtfProfile;
  updatedAt: string;
  comparison: BacktestComparisonResult;
  crises: CrisisStressResult[];
  lumpSum12m: LumpSumVsDcaResult | null;
  peers: PeerSnapshot[];
  bestYear: { year: string; returnPct: number } | null;
  worstYear: { year: string; returnPct: number } | null;
  svgCurve: {
    etfPath: string;
    etfAreaPath: string;
    spyPath: string;
    endX: number;
    endY: number;
  };
}

let cachedIndex: TickerIndexPayload | null = null;
const cachedSeries = new Map<string, TickerSeries>();

export function loadEtfIndexServer(): TickerIndexPayload {
  if (cachedIndex) return cachedIndex;
  const indexPath = path.resolve(process.cwd(), 'public/data/index.json');
  cachedIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as TickerIndexPayload;
  return cachedIndex;
}

export function loadTickerSeriesServer(symbol: string): TickerSeries {
  const sym = symbol.toUpperCase();
  const existing = cachedSeries.get(sym);
  if (existing) return existing;
  const filePath = path.resolve(process.cwd(), 'public/data/tickers', `${sym}.json`);
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as TickerSeries;
  cachedSeries.set(sym, parsed);
  return parsed;
}

function getPeerSnapshot(symbol: string): PeerSnapshot | null {
  const index = loadEtfIndexServer();
  const meta = index.tickers.find((t) => t.symbol === symbol);
  if (!meta) return null;

  const series = loadTickerSeriesServer(symbol);
  const bt = runBacktestWithBenchmark(
    {
      allocations: [{ symbol, weight: 100 }],
      initialAmount: 10000,
      monthlyContribution: 0,
      rebalanceMonths: 0,
      annualRiskFreeRate: 0.04,
    },
    { [symbol]: series },
    null,
  );

  return {
    symbol,
    name: meta.name,
    expenseRatio: ETF_PROFILES[symbol]?.expenseRatio ?? '—',
    cagr: bt.portfolio.metrics.cagr,
    maxDrawdown: bt.portfolio.metrics.maxDrawdown,
    sharpeRatio: bt.portfolio.metrics.sharpeRatio,
    startYear: meta.start.slice(0, 4),
  };
}

export function buildEtfReport(symbol: string): EtfReportData {
  const index = loadEtfIndexServer();
  const upper = symbol.toUpperCase();
  const meta = index.tickers.find((t) => t.symbol === upper);
  if (!meta) {
    throw new Error(`Unknown ETF symbol: ${symbol}`);
  }

  const profile = ETF_PROFILES[upper] ?? {
    issuer: 'ETF Provider',
    expenseRatio: '—',
    indexTracked: meta.name,
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['SPY', 'VOO', 'VTI'] as [string, string, string],
    thesisEn: `${meta.symbol} (${meta.name}) provides liquid ETF exposure in the ${meta.category} category.`,
    thesisEs: `${meta.symbol} (${meta.name}) ofrece exposición líquida en la categoría ${meta.category}.`,
    roleEn: 'Portfolio building block.',
    roleEs: 'Componente diversificador de cartera.',
    risksEn: 'Subject to market volatility and drawdowns.',
    risksEs: 'Sujeto a volatilidad y caídas de mercado.',
  };

  const series = loadTickerSeriesServer(upper);
  const spy = loadTickerSeriesServer('SPY');
  const tickerMap: Record<string, TickerSeries> = {
    [upper]: series,
    SPY: spy,
  };

  const comparison = runBacktestWithBenchmark(
    {
      allocations: [{ symbol: upper, weight: 100 }],
      initialAmount: 10000,
      monthlyContribution: 0,
      rebalanceMonths: 0,
      annualRiskFreeRate: 0.04,
    },
    tickerMap,
    upper === 'SPY' ? null : 'SPY',
  );

  const crises = calculateCrisisStressTests(
    comparison.portfolio.series,
    comparison.benchmark?.series,
  );

  let lumpSum12m: LumpSumVsDcaResult | null = null;
  if (series.dates.length > 13) {
    lumpSum12m = runLumpSumVsDca(series, {
      totalAmount: 100000,
      dcaMonths: 12,
      holdingMonths: 12,
      cashAnnualYield: 0.04,
    });
  }

  const peers: PeerSnapshot[] = profile.peers
    .map((p) => getPeerSnapshot(p))
    .filter((item): item is PeerSnapshot => item !== null);

  const annual = comparison.portfolio.metrics.annualReturns;
  let bestYear: { year: string; returnPct: number } | null = null;
  let worstYear: { year: string; returnPct: number } | null = null;
  for (const row of annual) {
    if (!bestYear || row.returnPct > bestYear.returnPct) bestYear = row;
    if (!worstYear || row.returnPct < worstYear.returnPct) worstYear = row;
  }

  const pts = comparison.portfolio.series;
  const benchPts = comparison.benchmark?.series ?? [];
  const w = 680;
  const h = 210;
  const padX = 10;
  const padY = 14;

  const allVals = [...pts.map((p) => p.value), ...benchPts.map((p) => p.value)];
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const spanVal = Math.max(1, maxVal - minVal);

  const toCoords = (arr: { value: number }[]) =>
    arr.map((p, idx) => ({
      x: padX + (idx / Math.max(1, arr.length - 1)) * (w - padX * 2),
      y: h - padY - ((p.value - minVal) / spanVal) * (h - padY * 2),
    }));

  const pCoords = toCoords(pts);
  const bCoords = toCoords(benchPts);

  const toPath = (coords: { x: number; y: number }[]) =>
    coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(' ');

  const etfPath = toPath(pCoords);
  const firstPt = pCoords[0] ?? { x: padX, y: h - padY };
  const lastPt = pCoords[pCoords.length - 1] ?? { x: w - padX, y: padY };
  const etfAreaPath = `${etfPath} L${lastPt.x.toFixed(1)},${h} L${firstPt.x.toFixed(1)},${h} Z`;

  return {
    meta,
    profile,
    updatedAt: index.updatedAt,
    comparison,
    crises,
    lumpSum12m,
    peers,
    bestYear,
    worstYear,
    svgCurve: {
      etfPath,
      etfAreaPath,
      spyPath: toPath(bCoords),
      endX: lastPt.x,
      endY: lastPt.y,
    },
  };
}

export function buildAllEtfReports(): EtfReportData[] {
  const index = loadEtfIndexServer();
  return index.tickers
    .map((t) => buildEtfReport(t.symbol))
    .sort((a, b) => b.comparison.portfolio.metrics.cagr - a.comparison.portfolio.metrics.cagr);
}
