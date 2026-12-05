#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'public', 'data');
const TICKERS_DIR = path.join(DATA_DIR, 'tickers');

/**
 * Catálogo inicial de ETFs clave (renta variable EE.UU., dividendos, bonos,
 * internacionales, sectoriales y cobertura).
 */
export const TICKER_UNIVERSE = [
  { symbol: 'SPY', name: 'SPDR S&P 500 ETF Trust', type: 'ETF', category: 'US Equity' },
  { symbol: 'VOO', name: 'Vanguard S&P 500 ETF', type: 'ETF', category: 'US Equity' },
  { symbol: 'VTI', name: 'Vanguard Total Stock Market ETF', type: 'ETF', category: 'US Equity' },
  { symbol: 'QQQ', name: 'Invesco QQQ Trust (Nasdaq-100)', type: 'ETF', category: 'Growth / Tech' },
  { symbol: 'QQQM', name: 'Invesco NASDAQ 100 ETF', type: 'ETF', category: 'Growth / Tech' },
  { symbol: 'SCHD', name: 'Schwab U.S. Dividend Equity ETF', type: 'ETF', category: 'Dividends' },
  { symbol: 'JEPI', name: 'JPMorgan Equity Premium Income ETF', type: 'ETF', category: 'Income / Covered Call' },
  { symbol: 'VYM', name: 'Vanguard High Dividend Yield ETF', type: 'ETF', category: 'Dividends' },
  { symbol: 'VIG', name: 'Vanguard Dividend Appreciation ETF', type: 'ETF', category: 'Dividends' },
  { symbol: 'VXUS', name: 'Vanguard Total International Stock ETF', type: 'ETF', category: 'International' },
  { symbol: 'BND', name: 'Vanguard Total Bond Market ETF', type: 'ETF', category: 'Bonds' },
  { symbol: 'AGG', name: 'iShares Core U.S. Aggregate Bond ETF', type: 'ETF', category: 'Bonds' },
  { symbol: 'TLT', name: 'iShares 20+ Year Treasury Bond ETF', type: 'ETF', category: 'Long-Term Bonds' },
  { symbol: 'SHY', name: 'iShares 1-3 Year Treasury Bond ETF', type: 'ETF', category: 'Short-Term Bonds' },
  { symbol: 'GLD', name: 'SPDR Gold Shares', type: 'ETF', category: 'Gold / Hedge' },
  { symbol: 'VNQ', name: 'Vanguard Real Estate ETF', type: 'ETF', category: 'REITs / Real Estate' },
  { symbol: 'XLK', name: 'Technology Select Sector SPDR Fund', type: 'ETF', category: 'Sector' },
  { symbol: 'XLV', name: 'Health Care Select Sector SPDR Fund', type: 'ETF', category: 'Sector' },
  { symbol: 'VT', name: 'Vanguard Total World Stock ETF', type: 'ETF', category: 'Global Equity' },
  { symbol: 'VGT', name: 'Vanguard Information Technology ETF', type: 'ETF', category: 'Growth / Tech' },
  { symbol: 'DGRO', name: 'iShares Core Dividend Growth ETF', type: 'ETF', category: 'Dividends' },
  { symbol: 'JEPQ', name: 'JPMorgan Nasdaq Equity Premium Income ETF', type: 'ETF', category: 'Income / Covered Call' },
  { symbol: 'AVUV', name: 'Avantis U.S. Small Cap Value ETF', type: 'ETF', category: 'Small Cap Value' },
  { symbol: 'SGOV', name: 'iShares 0-3 Month Treasury Bond ETF', type: 'ETF', category: 'Cash / T-Bills' },
];

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toYearMonthUtc(unixSeconds) {
  const d = new Date(unixSeconds * 1000);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function nextYearMonth(ym) {
  const [yStr, mStr] = ym.split('-');
  let y = Number(yStr);
  let m = Number(mStr) + 1;
  if (m > 12) {
    m = 1;
    y += 1;
  }
  return `${y}-${String(m).padStart(2, '0')}`;
}

function roundPrice(value) {
  return Math.round(value * 10000) / 10000;
}

/**
 * Consulta cierres mensuales ajustados vía Yahoo Finance v8 Chart API.
 */
async function fetchFromYahoo(symbol) {
  const hosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
  let lastError = null;

  for (const host of hosts) {
    const url = `https://${host}/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1mo&range=max&events=div%2Csplits`;
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
      });
      if (!res.ok) {
        lastError = new Error(`Yahoo HTTP ${res.status} para ${symbol}`);
        continue;
      }

      const json = await res.json();
      const result = json?.chart?.result?.[0];
      if (!result) {
        lastError = new Error(`Respuesta vacía de Yahoo para ${symbol}`);
        continue;
      }

      const timestamps = result.timestamp ?? [];
      const adjClose =
        result.indicators?.adjclose?.[0]?.adjclose ??
        result.indicators?.quote?.[0]?.close ??
        [];

      const monthMap = new Map();
      for (let i = 0; i < timestamps.length; i++) {
        const ts = timestamps[i];
        const price = adjClose[i];
        if (!Number.isFinite(ts) || !Number.isFinite(price) || price <= 0) continue;
        const ym = toYearMonthUtc(ts);
        monthMap.set(ym, roundPrice(price));
      }

      if (monthMap.size < 2) {
        lastError = new Error(`Muy pocos puntos válidos para ${symbol}`);
        continue;
      }

      return monthMap;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError ?? new Error(`Error al consultar Yahoo para ${symbol}`);
}

/**
 * Consulta alternativa usando Tiingo API si se configura MARKET_API_KEY
 * y MARKET_PROVIDER=tiingo (ideal para producción en GitHub Actions).
 */
async function fetchFromTiingo(symbol, apiKey) {
  const url = `https://api.tiingo.com/tiingo/daily/${encodeURIComponent(symbol)}/prices?startDate=1990-01-01&resampleFreq=monthly&token=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Tiingo HTTP ${res.status} para ${symbol}`);
  }
  const rows = await res.json();
  const monthMap = new Map();
  for (const row of rows) {
    const ym = typeof row.date === 'string' ? row.date.slice(0, 7) : null;
    const price = Number(row.adjClose);
    if (!ym || !Number.isFinite(price) || price <= 0) continue;
    monthMap.set(ym, roundPrice(price));
  }
  if (monthMap.size < 2) {
    throw new Error(`Tiingo devolvió pocos registros para ${symbol}`);
  }
  return monthMap;
}

/**
 * Valida que no existan nulls, precios inválidos ni huecos de meses faltantes.
 */
function normalizeAndValidateSeries(symbol, monthMap) {
  const sortedDates = Array.from(monthMap.keys()).sort();
  if (sortedDates.length < 2) {
    throw new Error(`${symbol}: se requieren al menos 2 meses.`);
  }

  const dates = [];
  const adjClose = [];
  const missingMonths = [];

  let cursor = sortedDates[0];
  const lastDate = sortedDates[sortedDates.length - 1];
  let lastKnownPrice = monthMap.get(cursor);

  while (cursor <= lastDate) {
    const price = monthMap.get(cursor);
    if (price !== undefined && Number.isFinite(price) && price > 0) {
      dates.push(cursor);
      adjClose.push(price);
      lastKnownPrice = price;
    } else {
      missingMonths.push(cursor);
      if (Number.isFinite(lastKnownPrice) && lastKnownPrice > 0) {
        dates.push(cursor);
        adjClose.push(lastKnownPrice);
      } else {
        throw new Error(`${symbol}: hueco sin precio previo en ${cursor}`);
      }
    }
    cursor = nextYearMonth(cursor);
  }

  // Validación final estricta: sin null, NaN, <= 0 ni desalineación
  if (dates.length !== adjClose.length) {
    throw new Error(`${symbol}: desalineación entre dates y adjClose.`);
  }
  for (let i = 0; i < adjClose.length; i++) {
    if (adjClose[i] === null || !Number.isFinite(adjClose[i]) || adjClose[i] <= 0) {
      throw new Error(`${symbol}: precio inválido en ${dates[i]}`);
    }
    if (i > 0 && dates[i] !== nextYearMonth(dates[i - 1])) {
      throw new Error(`${symbol}: fecha no consecutiva ${dates[i - 1]} -> ${dates[i]}`);
    }
  }

  return { dates, adjClose, missingMonths };
}

async function main() {
  await fs.mkdir(TICKERS_DIR, { recursive: true });

  const updatedAt = new Date().toISOString().slice(0, 10);
  const apiKey = process.env.MARKET_API_KEY?.trim() || '';
  const provider = (process.env.MARKET_PROVIDER || 'yahoo').toLowerCase();

  const indexTickers = [];
  const failures = [];

  console.log(`Actualizando ${TICKER_UNIVERSE.length} activos (proveedor: ${provider === 'tiingo' && apiKey ? 'tiingo' : 'yahoo'})...`);

  for (const meta of TICKER_UNIVERSE) {
    try {
      const monthMap =
        provider === 'tiingo' && apiKey
          ? await fetchFromTiingo(meta.symbol, apiKey)
          : await fetchFromYahoo(meta.symbol);

      const { dates, adjClose, missingMonths } = normalizeAndValidateSeries(
        meta.symbol,
        monthMap,
      );

      const payload = {
        symbol: meta.symbol,
        updatedAt,
        dates,
        adjClose,
      };

      const filePath = path.join(TICKERS_DIR, `${meta.symbol}.json`);
      await fs.writeFile(filePath, JSON.stringify(payload), 'utf8');

      indexTickers.push({
        symbol: meta.symbol,
        name: meta.name,
        type: meta.type,
        category: meta.category,
        start: dates[0],
        end: dates[dates.length - 1],
        months: dates.length,
      });

      const gapNote = missingMonths.length > 0 ? ` (${missingMonths.length} huecos rellenados)` : '';
      console.log(
        `  ✓ ${meta.symbol.padEnd(5)} ${dates[0]} -> ${dates[dates.length - 1]} (${dates.length} meses)${gapNote}`,
      );
    } catch (err) {
      failures.push({ symbol: meta.symbol, error: err.message });
      console.error(`  ✗ ${meta.symbol}: ${err.message}`);
    }

    await sleep(250);
  }

  if (indexTickers.length === 0) {
    throw new Error('No se pudo descargar ningún ticker. Revisa la conexión o el proveedor.');
  }

  const indexPayload = {
    updatedAt,
    count: indexTickers.length,
    tickers: indexTickers,
  };

  await fs.writeFile(
    path.join(DATA_DIR, 'index.json'),
    JSON.stringify(indexPayload, null, 2) + '\n',
    'utf8',
  );

  console.log(`\nCatálogo guardado en public/data/index.json (${indexTickers.length} activos).`);

  if (failures.length > 0) {
    console.warn(`Advertencia: ${failures.length} activos fallaron:`, failures);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
