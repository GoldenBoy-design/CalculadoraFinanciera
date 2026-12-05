import { useEffect, useState } from 'react';

export type FinlabTheme = 'dark' | 'light';

export function getDocumentTheme(): FinlabTheme {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.classList.contains('light') ? 'light' : 'dark';
}

/**
 * Hook reactivo que detecta cambios instantáneos del tema (Obsidian Dark / Editorial Ivory)
 * para adaptar gráficos ECharts, tooltips y exportaciones PNG en tiempo real.
 */
export function useTheme(): FinlabTheme {
  const [theme, setTheme] = useState<FinlabTheme>('dark');

  useEffect(() => {
    setTheme(getDocumentTheme());

    const observer = new MutationObserver(() => {
      setTheme(getDocumentTheme());
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const handleCustom = () => setTheme(getDocumentTheme());
    window.addEventListener('finlab-theme-change', handleCustom);

    return () => {
      observer.disconnect();
      window.removeEventListener('finlab-theme-change', handleCustom);
    };
  }, []);

  return theme;
}
