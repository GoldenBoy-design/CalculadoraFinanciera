import type { AllocationItem } from './math/backtest';

/**
 * Codifica asignaciones de activos a formato compacto de URL.
 * Ejemplo: /tools/backtest?a=VOO:60,SCHD:40&init=10000&dca=500&reb=12
 */
export function encodeAllocation(items: AllocationItem[]): string {
  return items
    .filter((i) => i.symbol.trim().length > 0 && Number.isFinite(i.weight) && i.weight > 0)
    .map((i) => `${i.symbol.trim().toUpperCase()}:${Number(i.weight.toFixed(2))}`)
    .join(',');
}

/**
 * Decodifica una cadena tipo "VOO:60,SCHD:40" a un array de AllocationItem.
 */
export function decodeAllocation(raw: string | null): AllocationItem[] {
  if (!raw) return [];
  const items: AllocationItem[] = [];

  for (const chunk of raw.split(',')) {
    const [symbolRaw, weightRaw] = chunk.split(':');
    const symbol = symbolRaw?.trim().toUpperCase();
    const weight = Number(weightRaw);
    if (symbol && Number.isFinite(weight) && weight > 0) {
      items.push({ symbol, weight });
    }
  }

  return items;
}

export function getSearchParams(): URLSearchParams {
  if (typeof window === 'undefined') return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

export function readNumberParam(
  params: URLSearchParams,
  key: string,
  fallback: number,
  min?: number,
  max?: number,
): number {
  const raw = params.get(key);
  if (raw === null || raw === '') return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  if (min !== undefined && parsed < min) return min;
  if (max !== undefined && parsed > max) return max;
  return parsed;
}

export function readBooleanParam(
  params: URLSearchParams,
  key: string,
  fallback: boolean,
): boolean {
  const raw = params.get(key);
  if (raw === null) return fallback;
  if (raw === '1' || raw === 'true') return true;
  if (raw === '0' || raw === 'false') return false;
  return fallback;
}

export function readStringParam(
  params: URLSearchParams,
  key: string,
  fallback: string,
): string {
  const raw = params.get(key);
  return raw !== null && raw.trim() !== '' ? raw.trim() : fallback;
}

/**
 * Actualiza los parámetros de la URL con replaceState sin recargar ni ensuciar el historial.
 */
export function syncUrlParams(
  values: Record<string, string | number | boolean | null | undefined>,
): void {
  if (typeof window === 'undefined') return;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === undefined || value === '') continue;
    if (typeof value === 'boolean') {
      params.set(key, value ? '1' : '0');
    } else {
      params.set(key, String(value));
    }
  }

  const query = params.toString();
  const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
  window.history.replaceState(null, '', nextUrl);
}
