import { useState } from 'react';
import { Check, Download, ImageDown, Link2, RotateCcw } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { copyCurrentUrl } from '../../lib/export';
import { useTheme } from '../../lib/useTheme';
import type { Locale } from '../../lib/i18n';

export interface ActionToolbarProps {
  onExportCsv?: () => void;
  onExportPng?: () => void;
  onReset?: () => void;
  showShareLink?: boolean;
  lang?: Locale;
}

const COPY = {
  en: {
    copiedTitle: 'Link copied to clipboard',
    copiedDesc: 'All current parameters are encoded in the URL.',
    copyFail: 'Could not copy link.',
    csvDone: 'CSV file downloaded',
    pngDone: 'Chart exported as PNG (2× Retina)',
    resetDone: 'Parameters reset to defaults',
    copiedBtn: 'Copied',
    shareBtn: 'Share URL',
    csvBtn: 'CSV',
    pngBtn: 'PNG',
    resetBtn: 'Reset',
  },
  es: {
    copiedTitle: 'Enlace copiado al portapapeles',
    copiedDesc: 'Todos los parámetros actuales están guardados en la URL.',
    copyFail: 'No se pudo copiar el enlace.',
    csvDone: 'Archivo CSV descargado',
    pngDone: 'Gráfico exportado en PNG (2× Retina)',
    resetDone: 'Parámetros restablecidos',
    copiedBtn: 'Copiado',
    shareBtn: 'Compartir URL',
    csvBtn: 'CSV',
    pngBtn: 'PNG',
    resetBtn: 'Reset',
  },
} as const;

export function ActionToolbar({
  onExportCsv,
  onExportPng,
  onReset,
  showShareLink = true,
  lang = 'en',
}: ActionToolbarProps) {
  const [copied, setCopied] = useState(false);
  const theme = useTheme();
  const t = COPY[lang];

  const handleCopy = async () => {
    const ok = await copyCurrentUrl();
    if (ok) {
      setCopied(true);
      toast.success(t.copiedTitle, { description: t.copiedDesc });
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error(t.copyFail);
    }
  };

  const handleCsv = () => {
    if (!onExportCsv) return;
    onExportCsv();
    toast.success(t.csvDone);
  };

  const handlePng = () => {
    if (!onExportPng) return;
    onExportPng();
    toast.success(t.pngDone);
  };

  const handleReset = () => {
    if (!onReset) return;
    onReset();
    toast(t.resetDone);
  };

  const btnClass =
    'inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-emerald-500/40 hover:text-[var(--text-primary)] transition cursor-pointer';

  return (
    <>
      <Toaster
        theme={theme}
        position="bottom-right"
        richColors
        toastOptions={{
          style: {
            borderRadius: '14px',
            border: '1px solid var(--border-strong)',
          },
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        {showShareLink && (
          <button type="button" onClick={handleCopy} className={btnClass}>
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                {t.copiedBtn}
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5 text-emerald-400" />
                {t.shareBtn}
              </>
            )}
          </button>
        )}

        {onExportCsv && (
          <button type="button" onClick={handleCsv} className={btnClass}>
            <Download className="h-3.5 w-3.5 text-indigo-400" />
            {t.csvBtn}
          </button>
        )}

        {onExportPng && (
          <button type="button" onClick={handlePng} className={btnClass}>
            <ImageDown className="h-3.5 w-3.5 text-sky-400" />
            {t.pngBtn}
          </button>
        )}

        {onReset && (
          <button type="button" onClick={handleReset} className={btnClass}>
            <RotateCcw className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            {t.resetBtn}
          </button>
        )}
      </div>
    </>
  );
}
