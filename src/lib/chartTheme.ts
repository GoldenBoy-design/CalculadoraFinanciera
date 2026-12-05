import type { FinlabTheme } from './useTheme';

export interface ChartPalette {
  isDark: boolean;
  bgExport: string;
  axisLine: string;
  axisLabel: string;
  splitLine: string;
  legendText: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  crosshair: string;
  emerald: string;
  indigo: string;
  sky: string;
  amber: string;
  rose: string;
  slate: string;
  violet: string;
  zoomBorder: string;
  zoomFiller: string;
  zoomHandle: string;
}

export function getChartPalette(theme: FinlabTheme): ChartPalette {
  const isDark = theme === 'dark';
  return {
    isDark,
    bgExport: isDark ? '#0d131f' : '#ffffff',
    axisLine: isDark ? 'rgba(148, 163, 184, 0.22)' : '#cbd5e1',
    axisLabel: isDark ? '#94a3b8' : '#64748b',
    splitLine: isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.06)',
    legendText: isDark ? '#cbd5e1' : '#334155',
    tooltipBg: isDark ? 'rgba(10, 15, 28, 0.94)' : 'rgba(255, 255, 255, 0.96)',
    tooltipBorder: isDark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(15, 23, 42, 0.12)',
    tooltipText: isDark ? '#f1f5f9' : '#0f172a',
    crosshair: isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(15, 23, 42, 0.25)',
    emerald: isDark ? '#34d399' : '#059669',
    indigo: isDark ? '#818cf8' : '#4f46e5',
    sky: isDark ? '#38bdf8' : '#0284c7',
    amber: isDark ? '#fbbf24' : '#d97706',
    rose: isDark ? '#fb7185' : '#e11d48',
    slate: isDark ? '#64748b' : '#94a3b8',
    violet: isDark ? '#a78bfa' : '#7c3aed',
    zoomBorder: isDark ? 'rgba(148, 163, 184, 0.2)' : '#e2e8f0',
    zoomFiller: isDark ? 'rgba(52, 211, 153, 0.16)' : 'rgba(79, 70, 229, 0.12)',
    zoomHandle: isDark ? '#34d399' : '#4f46e5',
  };
}

export function buildTooltipStyle(palette: ChartPalette) {
  return {
    backgroundColor: palette.tooltipBg,
    borderColor: palette.tooltipBorder,
    borderWidth: 1,
    padding: [10, 14],
    textStyle: {
      color: palette.tooltipText,
      fontSize: 12,
      fontFamily: "'JetBrains Mono', ui-monospace, monospace",
    },
    axisPointer: {
      lineStyle: {
        color: palette.crosshair,
        type: 'dashed' as const,
      },
    },
  };
}

export function verticalGradient(topRgba: string, bottomRgba: string) {
  return {
    type: 'linear' as const,
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: topRgba },
      { offset: 1, color: bottomRgba },
    ],
  };
}
