import type { ReactNode } from 'react';
import { motion } from 'motion/react';

export interface StatCardProps {
  label: string;
  value: string;
  sublabel?: string;
  tone?: 'neutral' | 'positive' | 'negative' | 'accent' | 'warning';
  icon?: ReactNode;
}

const VALUE_TONE: Record<NonNullable<StatCardProps['tone']>, string> = {
  neutral: 'text-[var(--text-primary)]',
  positive: 'text-emerald-400 [.light_&]:text-emerald-700',
  negative: 'text-rose-400 [.light_&]:text-rose-700',
  accent: 'text-indigo-300 [.light_&]:text-indigo-700',
  warning: 'text-amber-300 [.light_&]:text-amber-700',
};

const ICON_BADGE: Record<NonNullable<StatCardProps['tone']>, string> = {
  neutral: 'bg-slate-500/12 text-[var(--text-muted)]',
  positive: 'bg-emerald-500/14 text-emerald-400 [.light_&]:text-emerald-700',
  negative: 'bg-rose-500/14 text-rose-400 [.light_&]:text-rose-700',
  accent: 'bg-indigo-500/16 text-indigo-300 [.light_&]:text-indigo-700',
  warning: 'bg-amber-500/15 text-amber-300 [.light_&]:text-amber-700',
};

const TOP_BAR: Record<NonNullable<StatCardProps['tone']>, string> = {
  neutral: 'from-slate-500/40 via-slate-400/20 to-transparent',
  positive: 'from-emerald-400 via-teal-400/70 to-transparent',
  negative: 'from-rose-500 via-pink-500/60 to-transparent',
  accent: 'from-indigo-400 via-emerald-400/70 to-transparent',
  warning: 'from-amber-400 via-orange-400/60 to-transparent',
};

export function StatCard({
  label,
  value,
  sublabel,
  tone = 'neutral',
  icon,
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="finlab-panel relative overflow-hidden rounded-2xl p-4 transition-colors hover:border-[var(--border-strong)]"
    >
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${TOP_BAR[tone]}`}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {label}
        </span>
        {icon && (
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${ICON_BADGE[tone]}`}
          >
            {icon}
          </span>
        )}
      </div>
      <div
        className={`mt-2.5 font-mono-num text-xl sm:text-2xl font-bold tracking-tight ${VALUE_TONE[tone]}`}
      >
        {value}
      </div>
      {sublabel && (
        <p className="mt-1.5 font-mono-num text-[11px] text-[var(--text-muted)]">
          {sublabel}
        </p>
      )}
    </motion.div>
  );
}
