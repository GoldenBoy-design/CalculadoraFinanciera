import type { TickerSeries } from './math/backtest';

export interface TickerCatalogItem {
  symbol: string;
  name: string;
  type: string;
  category: string;
  start: string;
  end: string;
  months: number;
}

export interface TickerIndexPayload {
  updatedAt: string;
  count: number;
  tickers: TickerCatalogItem[];
}

// Caché en memoria en el cliente: evita volver a hacer fetch al cambiar pesos o rebalanceo
const tickerCache = new Map<string, TickerSeries>();
let indexCache: TickerIndexPayload | null = null;

export async function fetchTickerIndex(): Promise<TickerIndexPayload> {
  if (indexCache) return indexCache;

  const response = await fetch('/data/index.json');
  if (!response.ok) {
    throw new Error(`Failed to load ticker catalog (HTTP ${response.status}).`);
  }

  const payload = (await response.json()) as TickerIndexPayload;
  indexCache = payload;
  return payload;
}

export async function fetchTickerSeries(symbol: string): Promise<TickerSeries> {
  const normalized = symbol.trim().toUpperCase();
  const cached = tickerCache.get(normalized);
  if (cached) return cached;

  const response = await fetch(`/data/tickers/${encodeURIComponent(normalized)}.json`);
  if (!response.ok) {
    throw new Error(`Historical data not found for ${normalized}.`);
  }

  const data = (await response.json()) as TickerSeries;
  tickerCache.set(normalized, data);
  return data;
}

export async function fetchManyTickers(
  symbols: string[],
): Promise<Record<string, TickerSeries>> {
  const unique = Array.from(
    new Set(symbols.map((s) => s.trim().toUpperCase()).filter(Boolean)),
  );
  const results = await Promise.all(unique.map((symbol) => fetchTickerSeries(symbol)));
  const map: Record<string, TickerSeries> = {};
  for (const series of results) {
    map[series.symbol] = series;
  }
  return map;
}

export function getCachedTickerCount(): number {
  return tickerCache.size;
}
