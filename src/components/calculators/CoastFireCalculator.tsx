import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Target,
} from 'lucide-react';
import { calculateCoastFire, type CoastFireInput } from '../../lib/math/coastFire';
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

export interface CoastFireCalculatorProps {
  lang?: Locale;
}

const DEFAULT_INPUT: CoastFireInput = {
  currentAge: 30,
  retirementAge: 65,
  currentInvested: 80000,
  monthlyContribution: 1000,
  annualRetirementSpending: 48000,
  safeWithdrawalRate: 0.04,
  annualNominalReturn: 0.08,
  annualInflation: 0.03,
};

const PRESETS = [
  {
    id: 'classic',
    label: { en: 'Standard (30 → 65)', es: 'Estándar (30 → 65)' },
    values: DEFAULT_INPUT,
  },
  {
    id: 'early',
    label: { en: 'Early Retirement (32 → 55)', es: 'Retiro Temprano (32 → 55)' },
    values: {
      currentAge: 32,
      retirementAge: 55,
      currentInvested: 140000,
      monthlyContribution: 1800,
      annualRetirementSpending: 54000,
      safeWithdrawalRate: 0.0375,
      annualNominalReturn: 0.08,
      annualInflation: 0.03,
    },
  },
  {
    id: 'late-push',
    label: { en: 'Catch-Up Push (42 → 65)', es: 'Aceleración (42 → 65)' },
    values: {
      currentAge: 42,
      retirementAge: 65,
      currentInvested: 180000,
      monthlyContribution: 2200,
      annualRetirementSpending: 60000,
      safeWithdrawalRate: 0.04,
      annualNominalReturn: 0.075,
      annualInflation: 0.03,
    },
  },
];

const COPY = {
  en: {
    profiles: 'Profiles:',
    loaded: 'Profile loaded:',
    paramsTitle: 'Your Retirement Plan',
    currentAge: 'Current age',
    retirementAge: 'Target retirement age',
    currentInvested: 'Current invested assets',
    monthlyContribution: "Monthly contribution (today's $)",
    annualSpending: 'Target annual retirement spending',
    spendingHint: "Expressed in today's purchasing power.",
    swr: 'Safe withdrawal rate (SWR)',
    nominalReturn: 'Expected nominal return',
    inflation: 'Expected annual inflation',
    inflationHint: (r: string) => `Exact Fisher real return: ${r}.`,
    yearsUnit: 'yrs',
    ageSuffix: 'y',
    kpiCoastToday: 'Coast FIRE Today',
    kpiReached: 'Already Coast FIRE!',
    kpiGap: (gap: string) => `${gap} remaining`,
    kpiCoastAge: 'Coast FIRE Age',
    notReached: 'Not reached',
    ageVal: (a: number) => `Age ${a}`,
    coastInYears: (y: number) => `Stop saving in ${y} yrs`,
    coastTip: 'Raise savings or extend horizon',
    kpiFireNum: "Full FIRE Number (Today's $)",
    kpiNomAt: (a: number, v: string) => `Nominal at ${a}: ${v}`,
    kpiWithdraw: (a: number) => `Sustainable Withdrawal (${a})`,
    kpiPerMoReal: '/ mo real',
    bannerTitle: "You've already reached Coast FIRE!",
    bannerBody: (inv: string, coastEnd: string, retAge: number) =>
      `Even without saving another dollar, your ${inv} is projected to compound to ${coastEnd} (in today's dollars) by age ${retAge}.`,
    chartTitle: 'Path to Coast FIRE & Retirement',
    chartSubNom: 'Future nominal dollars (including inflation).',
    chartSubReal: "Today's real dollars (inflation-adjusted).",
    tabReal: 'Real Dollars',
    tabNominal: 'Nominal',
    sWithContrib: 'With current contributions',
    sCoastOnly: 'Coast only (stop saving today)',
    sCoastThreshold: 'Coast FIRE threshold',
    sFireGoal: 'Full FIRE target',
    tableToggle: (n: number) => `Age-by-age projection (${n} rows)`,
    colAge: 'Age',
    colWithContrib: 'With Contributions',
    colCoastOnly: 'Coast Only',
    colThreshold: 'Coast Threshold',
    colFire: 'FIRE Target',
    csvName: 'coast-fire-projection',
    csvHeaders: [
      'Age',
      'Contributed (Real)',
      'Projected with Contributions (Real)',
      'Coast Only (Real)',
      'Coast FIRE Threshold (Real)',
      'FIRE Target (Real)',
      'Projected Nominal',
    ],
  },
  es: {
    profiles: 'Perfiles:',
    loaded: 'Perfil cargado:',
    paramsTitle: 'Tu plan de retiro',
    currentAge: 'Edad actual',
    retirementAge: 'Edad objetivo de retiro',
    currentInvested: 'Patrimonio invertido hoy',
    monthlyContribution: 'Aporte mensual (dólares de hoy)',
    annualSpending: 'Gasto anual deseado en retiro',
    spendingHint: 'Expresado en poder adquisitivo actual.',
    swr: 'Tasa segura de retiro (SWR)',
    nominalReturn: 'Retorno nominal esperado',
    inflation: 'Inflación anual estimada',
    inflationHint: (r: string) => `Rentabilidad real exacta (Fisher): ${r}.`,
    yearsUnit: 'años',
    ageSuffix: 'a',
    kpiCoastToday: 'Número Coast FIRE Hoy',
    kpiReached: '¡Ya alcanzaste Coast FIRE!',
    kpiGap: (gap: string) => `Faltan ${gap}`,
    kpiCoastAge: 'Edad Coast FIRE',
    notReached: 'No alcanzado',
    ageVal: (a: number) => `${a} años`,
    coastInYears: (y: number) => `En ${y} años puedes dejar de ahorrar`,
    coastTip: 'Sube el aporte o extiende el plazo',
    kpiFireNum: 'Meta FIRE (Hoy)',
    kpiNomAt: (a: number, v: string) => `Nominal (${a}a): ${v}`,
    kpiWithdraw: (a: number) => `Retiro Sostenible (${a})`,
    kpiPerMoReal: '/ mes reales',
    bannerTitle: '¡Ya estás en Coast FIRE!',
    bannerBody: (inv: string, coastEnd: string, retAge: number) =>
      `Incluso sin aportar un dólar más, tus ${inv} crecerían hasta ${coastEnd} en dólares reales a los ${retAge} años.`,
    chartTitle: 'Trayectoria hacia Coast FIRE y Retiro',
    chartSubNom: 'Valores nominales futuros (incluyendo inflación).',
    chartSubReal: 'Valores reales de hoy (ajustados por poder adquisitivo).',
    tabReal: 'Dólares Reales',
    tabNominal: 'Nominales',
    sWithContrib: 'Con aportes actuales',
    sCoastOnly: 'Solo Coast (sin aportes nuevos)',
    sCoastThreshold: 'Umbral Coast FIRE',
    sFireGoal: 'Meta FIRE completa',
    tableToggle: (n: number) => `Proyección por edad (${n} registros)`,
    colAge: 'Edad',
    colWithContrib: 'Con aportes',
    colCoastOnly: 'Solo Coast',
    colThreshold: 'Umbral Coast',
    colFire: 'Meta FIRE',
    csvName: 'coast-fire-proyeccion',
    csvHeaders: [
      'Edad',
      'Aportado (Real)',
      'Proyectado con Aportes (Real)',
      'Solo Coast (Real)',
      'Umbral Coast FIRE (Real)',
      'Meta FIRE (Real)',
      'Proyectado Nominal',
    ],
  },
} as const;

export function CoastFireCalculator({ lang = 'en' }: CoastFireCalculatorProps) {
  const t = COPY[lang];
  const [input, setInput] = useState<CoastFireInput>(DEFAULT_INPUT);
  const [activePreset, setActivePreset] = useState<string | null>('classic');
  const [showNominal, setShowNominal] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const chartRef = useRef<EChartBoxHandle | null>(null);
  const theme = useTheme();
  const palette = useMemo(() => getChartPalette(theme), [theme]);

  useEffect(() => {
    const params = getSearchParams();
    if (params.toString().length > 0) {
      setActivePreset(null);
      const currentAge = readNumberParam(params, 'age', DEFAULT_INPUT.currentAge, 18, 75);
      const retirementAge = readNumberParam(
        params,
        'retAge',
        DEFAULT_INPUT.retirementAge,
        currentAge + 1,
        85,
      );
      setInput({
        currentAge,
        retirementAge,
        currentInvested: readNumberParam(params, 'inv', DEFAULT_INPUT.currentInvested, 0, 10000000),
        monthlyContribution: readNumberParam(
          params,
          'dca',
          DEFAULT_INPUT.monthlyContribution,
          0,
          50000,
        ),
        annualRetirementSpending: readNumberParam(
          params,
          'spend',
          DEFAULT_INPUT.annualRetirementSpending,
          6000,
          500000,
        ),
        safeWithdrawalRate:
          readNumberParam(params, 'swr', DEFAULT_INPUT.safeWithdrawalRate * 100, 2, 7) / 100,
        annualNominalReturn:
          readNumberParam(params, 'ret', DEFAULT_INPUT.annualNominalReturn * 100, 1, 15) / 100,
        annualInflation:
          readNumberParam(params, 'inf', DEFAULT_INPUT.annualInflation * 100, 0, 10) / 100,
      });
      setShowNominal(readBooleanParam(params, 'nom', false));
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    syncUrlParams({
      age: input.currentAge,
      retAge: input.retirementAge,
      inv: input.currentInvested,
      dca: input.monthlyContribution,
      spend: input.annualRetirementSpending,
      swr: Number((input.safeWithdrawalRate * 100).toFixed(2)),
      ret: Number((input.annualNominalReturn * 100).toFixed(2)),
      inf: Number((input.annualInflation * 100).toFixed(2)),
      nom: showNominal,
    });
  }, [input, showNominal, hydrated]);

  const result = useMemo(() => calculateCoastFire(input), [input]);

  const chartOption = useMemo<ChartOption>(() => {
    const ages = result.series.map((p) => `${p.age}${t.ageSuffix}`);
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
        data: ages,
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
          name: t.sWithContrib,
          type: 'line',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.indigo },
          lineStyle: { width: 3 },
          areaStyle: {
            color: verticalGradient('rgba(99, 102, 241, 0.28)', 'rgba(99, 102, 241, 0.01)'),
          },
          data: result.series.map((p) => (showNominal ? p.projectedNominal : p.projectedReal)),
        },
        {
          name: t.sCoastOnly,
          type: 'line',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.sky },
          lineStyle: { width: 2.2, type: 'dashed' },
          data: result.series.map((p) => (showNominal ? p.coastOnlyNominal : p.coastOnlyReal)),
        },
        {
          name: t.sCoastThreshold,
          type: 'line',
          smooth: true,
          symbol: 'none',
          itemStyle: { color: palette.amber },
          lineStyle: { width: 2.2, type: 'dotted' },
          data: result.series.map((p) => (showNominal ? p.coastTargetNominal : p.coastTargetReal)),
        },
        {
          name: t.sFireGoal,
          type: 'line',
          smooth: false,
          symbol: 'none',
          itemStyle: { color: palette.emerald },
          lineStyle: { width: 2, type: 'dashed' },
          data: result.series.map((p) => (showNominal ? p.fireNumberNominal : p.fireNumberReal)),
        },
      ],
    };
  }, [result, showNominal, palette, t]);

  const handleExportCsv = () => {
    exportToCsv(
      t.csvName,
      [...t.csvHeaders],
      result.series.map((p) => [
        p.age,
        p.investedReal.toFixed(2),
        p.projectedReal.toFixed(2),
        p.coastOnlyReal.toFixed(2),
        p.coastTargetReal.toFixed(2),
        p.fireNumberReal.toFixed(2),
        p.projectedNominal.toFixed(2),
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t.profiles}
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
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300 [.light_&]:text-amber-800'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-amber-500/40 hover:text-[var(--text-primary)]'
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
            setActivePreset('classic');
            setShowNominal(false);
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="finlab-panel lg:col-span-4 space-y-5 rounded-3xl p-5 sm:p-6">
          <h2 className="border-b border-[var(--border-subtle)] pb-3 font-mono-num text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
            {t.paramsTitle}
          </h2>

          <SliderInput
            label={t.currentAge}
            value={input.currentAge}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({
                ...s,
                currentAge: Math.round(v),
                retirementAge: Math.max(Math.round(v) + 1, s.retirementAge),
              }));
            }}
            min={18}
            max={70}
            step={1}
            suffix={t.yearsUnit}
          />

          <SliderInput
            label={t.retirementAge}
            value={input.retirementAge}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({
                ...s,
                retirementAge: Math.max(s.currentAge + 1, Math.round(v)),
              }));
            }}
            min={input.currentAge + 1}
            max={80}
            step={1}
            suffix={t.yearsUnit}
          />

          <SliderInput
            label={t.currentInvested}
            value={input.currentInvested}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, currentInvested: v }));
            }}
            min={0}
            max={5000000}
            sliderMax={500000}
            step={2500}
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
            max={30000}
            sliderMax={5000}
            step={100}
            prefix="$"
          />

          <SliderInput
            label={t.annualSpending}
            value={input.annualRetirementSpending}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, annualRetirementSpending: v }));
            }}
            min={12000}
            max={300000}
            sliderMax={150000}
            step={1000}
            prefix="$"
            hint={t.spendingHint}
          />

          <SliderInput
            label={t.swr}
            value={Number((input.safeWithdrawalRate * 100).toFixed(2))}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, safeWithdrawalRate: v / 100 }));
            }}
            min={2.5}
            max={6}
            step={0.25}
            suffix="%"
          />

          <SliderInput
            label={t.nominalReturn}
            value={Number((input.annualNominalReturn * 100).toFixed(2))}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, annualNominalReturn: v / 100 }));
            }}
            min={2}
            max={14}
            step={0.25}
            suffix="%"
          />

          <SliderInput
            label={t.inflation}
            value={Number((input.annualInflation * 100).toFixed(2))}
            onChange={(v) => {
              setActivePreset(null);
              setInput((s) => ({ ...s, annualInflation: v / 100 }));
            }}
            min={0}
            max={8}
            step={0.25}
            suffix="%"
            hint={t.inflationHint(formatPercent(result.realAnnualReturn))}
          />
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={t.kpiCoastToday}
              value={formatCurrency(result.coastNumberTodayReal)}
              sublabel={
                result.alreadyCoastFire
                  ? t.kpiReached
                  : t.kpiGap(formatCurrency(result.coastFireGapToday))
              }
              tone={result.alreadyCoastFire ? 'positive' : 'accent'}
              icon={<Compass className="h-4 w-4" />}
            />
            <StatCard
              label={t.kpiCoastAge}
              value={result.coastFireAge !== null ? t.ageVal(result.coastFireAge) : t.notReached}
              sublabel={
                result.coastFireAge !== null
                  ? t.coastInYears(result.coastFireAge - input.currentAge)
                  : t.coastTip
              }
              tone={result.coastFireAge !== null ? 'positive' : 'warning'}
              icon={<CalendarCheck className="h-4 w-4" />}
            />
            <StatCard
              label={t.kpiFireNum}
              value={formatCurrency(result.fireNumberReal)}
              sublabel={t.kpiNomAt(
                input.retirementAge,
                formatCompactCurrency(result.fireNumberNominalAtRetirement),
              )}
              icon={<Target className="h-4 w-4" />}
            />
            <StatCard
              label={t.kpiWithdraw(input.retirementAge)}
              value={formatCurrency(result.sustainableAnnualWithdrawalReal)}
              sublabel={`${formatCurrency(result.sustainableAnnualWithdrawalReal / 12)} ${t.kpiPerMoReal}`}
              tone="positive"
              icon={<Flame className="h-4 w-4" />}
            />
          </div>

          {result.alreadyCoastFire && (
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-200 [.light_&]:text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400 [.light_&]:text-emerald-600" />
              <p>
                <strong>{t.bannerTitle}</strong>{' '}
                {t.bannerBody(
                  formatCurrency(input.currentInvested),
                  formatCurrency(result.coastOnlyAtRetirementReal),
                  input.retirementAge,
                )}
              </p>
            </div>
          )}

          <div className="finlab-panel rounded-3xl p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">{t.chartTitle}</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {showNominal ? t.chartSubNom : t.chartSubReal}
                </p>
              </div>
              <div className="w-56">
                <SegmentedControl
                  size="sm"
                  value={showNominal ? 'nominal' : 'real'}
                  onChange={(v) => setShowNominal(v === 'nominal')}
                  options={[
                    { value: 'real', label: t.tabReal },
                    { value: 'nominal', label: t.tabNominal },
                  ]}
                />
              </div>
            </div>
            <EChartBox ref={chartRef} option={chartOption} height={375} />
          </div>

          <div className="finlab-panel rounded-3xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTable((v) => !v)}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-[var(--text-primary)] hover:bg-white/[0.03] transition cursor-pointer"
            >
              <span>{t.tableToggle(result.series.length)}</span>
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
                      <th className="px-4 py-3 font-semibold">{t.colAge}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.colWithContrib}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.colCoastOnly}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.colThreshold}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.colFire}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-mono-num">
                    {result.series.map((row) => {
                      const reached = row.projectedReal >= row.coastTargetReal;
                      return (
                        <tr
                          key={row.age}
                          className={
                            row.age === result.coastFireAge
                              ? 'bg-emerald-500/12 font-semibold'
                              : 'hover:bg-white/[0.03] transition'
                          }
                        >
                          <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                            {row.age}
                            {row.age === result.coastFireAge && (
                              <span className="ml-2 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400 [.light_&]:text-emerald-700">
                                Coast
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right font-bold text-indigo-300 [.light_&]:text-indigo-700">
                            {formatCurrency(showNominal ? row.projectedNominal : row.projectedReal)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-sky-400 [.light_&]:text-sky-700">
                            {formatCurrency(showNominal ? row.coastOnlyNominal : row.coastOnlyReal)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-amber-400 [.light_&]:text-amber-700">
                            {formatCurrency(
                              showNominal ? row.coastTargetNominal : row.coastTargetReal,
                            )}
                          </td>
                          <td
                            className={`px-4 py-2.5 text-right ${
                              reached
                                ? 'text-emerald-400 [.light_&]:text-emerald-700'
                                : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {formatCurrency(
                              showNominal ? row.fireNumberNominal : row.fireNumberReal,
                            )}
                          </td>
                        </tr>
                      );
                    })}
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
