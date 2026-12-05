import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as echarts from 'echarts/core';
import type { ECharts, ComposeOption } from 'echarts/core';
import { BarChart, LineChart, type BarSeriesOption, type LineSeriesOption } from 'echarts/charts';
import {
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  type DataZoomComponentOption,
  type GridComponentOption,
  type LegendComponentOption,
  type TooltipComponentOption,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { downloadDataUrl } from '../../lib/export';
import { getDocumentTheme } from '../../lib/useTheme';
import { getChartPalette } from '../../lib/chartTheme';

echarts.use([
  LineChart,
  BarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  CanvasRenderer,
]);

export type ChartOption = ComposeOption<
  | LineSeriesOption
  | BarSeriesOption
  | GridComponentOption
  | TooltipComponentOption
  | LegendComponentOption
  | DataZoomComponentOption
>;

export interface EChartBoxHandle {
  exportPng: (filename: string) => void;
  getInstance: () => ECharts | null;
}

export interface EChartBoxProps {
  option: ChartOption;
  height?: number;
  className?: string;
  notMerge?: boolean;
}

export const EChartBox = forwardRef<EChartBoxHandle, EChartBoxProps>(
  function EChartBox({ option, height = 360, className = '', notMerge = true }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const chartRef = useRef<ECharts | null>(null);

    useImperativeHandle(ref, () => ({
      exportPng(filename: string) {
        const instance = chartRef.current;
        if (!instance) return;
        const palette = getChartPalette(getDocumentTheme());
        const dataUrl = instance.getDataURL({
          type: 'png',
          pixelRatio: 2,
          backgroundColor: palette.bgExport,
        });
        downloadDataUrl(filename, dataUrl);
      },
      getInstance() {
        return chartRef.current;
      },
    }));

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;

      const instance = echarts.init(el, undefined, { renderer: 'canvas' });
      chartRef.current = instance;

      const observer = new ResizeObserver(() => {
        instance.resize();
      });
      observer.observe(el);

      return () => {
        observer.disconnect();
        instance.dispose();
        chartRef.current = null;
      };
    }, []);

    useEffect(() => {
      const instance = chartRef.current;
      if (!instance) return;
      instance.setOption(
        {
          animationDuration: 380,
          animationEasing: 'cubicOut',
          ...option,
        },
        { notMerge, lazyUpdate: true },
      );
    }, [option, notMerge]);

    return (
      <div
        ref={containerRef}
        style={{ height }}
        className={`w-full select-none ${className}`}
      />
    );
  },
);
