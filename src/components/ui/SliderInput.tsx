import { useEffect, useId, useState, type CSSProperties } from 'react';

export interface SliderInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  prefix?: string;
  suffix?: string;
  hint?: string;
  sliderMin?: number;
  sliderMax?: number;
}

export function SliderInput({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  prefix,
  suffix,
  hint,
  sliderMin,
  sliderMax,
}: SliderInputProps) {
  const id = useId();
  const [draft, setDraft] = useState<string>(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const effectiveSliderMin = sliderMin ?? min;
  const effectiveSliderMax = sliderMax ?? max;
  const clampedSliderValue = Math.min(
    effectiveSliderMax,
    Math.max(effectiveSliderMin, value),
  );

  const pct =
    effectiveSliderMax > effectiveSliderMin
      ? ((clampedSliderValue - effectiveSliderMin) /
          (effectiveSliderMax - effectiveSliderMin)) *
        100
      : 0;

  const handleNumberChange = (raw: string) => {
    setDraft(raw);
    const trimmed = raw.trim();
    if (trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.') {
      return;
    }
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed)) {
      const clamped = Math.min(max, Math.max(min, parsed));
      onChange(clamped);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    const parsed = Number(draft);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    onChange(clamped);
    setDraft(String(clamped));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={id}
          className="text-[13px] font-semibold tracking-tight text-[var(--text-secondary)]"
        >
          {label}
        </label>
        <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 transition focus-within:border-emerald-500/70 focus-within:ring-2 focus-within:ring-emerald-500/20">
          {prefix && (
            <span className="mr-1 font-mono-num text-xs font-medium text-[var(--text-muted)] select-none">
              {prefix}
            </span>
          )}
          <input
            id={id}
            type="number"
            inputMode="decimal"
            min={min}
            max={max}
            step={step}
            value={draft}
            onFocus={() => setFocused(true)}
            onBlur={handleBlur}
            onChange={(e) => handleNumberChange(e.target.value)}
            className="w-24 bg-transparent text-right font-mono-num text-sm font-bold text-[var(--text-primary)] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          {suffix && (
            <span className="ml-1 font-mono-num text-xs font-medium text-[var(--text-muted)] select-none">
              {suffix}
            </span>
          )}
        </div>
      </div>

      <input
        type="range"
        aria-label={label}
        min={effectiveSliderMin}
        max={effectiveSliderMax}
        step={step}
        value={clampedSliderValue}
        style={{ '--slider-pct': `${pct.toFixed(2)}%` } as CSSProperties}
        onChange={(e) => {
          const next = Number(e.target.value);
          if (Number.isFinite(next)) {
            onChange(next);
            setDraft(String(next));
          }
        }}
        className="finlab-slider"
      />

      {hint && (
        <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">{hint}</p>
      )}
    </div>
  );
}
