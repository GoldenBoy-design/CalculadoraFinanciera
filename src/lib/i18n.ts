export type Locale = 'en' | 'es';

export function getLocaleFromPath(pathname: string): Locale {
  return pathname === '/es' || pathname.startsWith('/es/') ? 'es' : 'en';
}

/**
 * Strips any /es prefix and returns a clean canonical base route starting and ending with '/'.
 */
export function stripLocalePrefix(pathname: string): string {
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  if (normalized === '/es' || normalized === '/es/') return '/';
  const raw = normalized.startsWith('/es/') ? normalized.slice(3) : normalized;
  if (!raw || raw === '/') return '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

/**
 * Builds a canonical localized path matching Cloudflare Pages directory routing (always trailing slash):
 * English at root ('/tools/backtest/'), Spanish under '/es/' ('/es/tools/backtest/').
 */
export function localizePath(path: string, locale: Locale): string {
  const clean = stripLocalePrefix(path);
  if (locale === 'en') return clean;
  return clean === '/' ? '/es/' : `/es${clean}`;
}

const CATEGORY_ES_MAP: Record<string, string> = {
  'US Equity': 'Renta Variable EE.UU.',
  'Growth / Tech': 'Crecimiento / Tech',
  Dividends: 'Dividendos',
  'Income / Covered Call': 'Ingreso / Covered Call',
  International: 'Internacional',
  Bonds: 'Bonos',
  'Long-Term Bonds': 'Bonos Largo Plazo',
  'Short-Term Bonds': 'Bonos Corto Plazo',
  'Gold / Hedge': 'Oro / Cobertura',
  'REITs / Real Estate': 'REITs / Inmobiliario',
  Sector: 'Sectorial',
  'Global Equity': 'Renta Variable Global',
  'Small Cap Value': 'Small Cap Value',
  'Cash / T-Bills': 'Efectivo / Letras Tesoro',
};

const CATEGORY_EN_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(CATEGORY_ES_MAP).map(([en, es]) => [es, en]),
);

export function translateCategory(category: string, locale: Locale): string {
  if (locale === 'es') {
    return CATEGORY_ES_MAP[category] ?? category;
  }
  return CATEGORY_EN_MAP[category] ?? category;
}

export const LAYOUT_COPY = {
  en: {
    brandSubtitle: 'Quant Wealth Observatory',
    defaultDesc:
      'Fast, private client-side investment calculators and ETF portfolio backtester running 100% in your browser.',
    nav: [
      { path: '/', label: 'Home' },
      { path: '/tools/backtest', label: 'Backtester' },
      { path: '/tools/lump-sum-vs-dca', label: 'Lump Sum vs DCA' },
      { path: '/calculators/drip', label: 'DRIP' },
      { path: '/tools/montecarlo', label: 'Monte Carlo' },
      { path: '/calculators/fee-drag', label: 'Fee Drag' },
      { path: '/calculators/coast-fire', label: 'Coast FIRE' },
      { path: '/etf', label: 'ETFs' },
    ],
    themeAria: 'Switch between dark and light theme',
    themeTitle: 'Toggle Obsidian Dark / Editorial Ivory',
    langSwitchAria: 'Switch language',
    footerLeft: 'Static Astro + React islands. 100% client-side math, 0 ms server latency.',
    footerRight:
      'For educational and quantitative research purposes only. Not financial advice. Past performance does not guarantee future results.',
  },
  es: {
    brandSubtitle: 'Observatorio Cuantitativo',
    defaultDesc:
      'Calculadoras financieras y backtester de portafolios 100% en tu navegador, rápidos, precisos y sin servidor.',
    nav: [
      { path: '/', label: 'Inicio' },
      { path: '/tools/backtest', label: 'Backtester' },
      { path: '/tools/lump-sum-vs-dca', label: 'Lump Sum vs DCA' },
      { path: '/calculators/drip', label: 'DRIP' },
      { path: '/tools/montecarlo', label: 'Monte Carlo' },
      { path: '/calculators/fee-drag', label: 'Fee Drag' },
      { path: '/calculators/coast-fire', label: 'Coast FIRE' },
      { path: '/etf', label: 'ETFs' },
    ],
    themeAria: 'Cambiar entre tema oscuro y claro',
    themeTitle: 'Alternar entre Obsidian Dark e Ivory Light',
    langSwitchAria: 'Cambiar idioma',
    footerLeft: 'Arquitectura estática Astro + islas React. 100% cálculo local, 0 ms de servidor.',
    footerRight:
      'Herramientas cuantitativas educativas. No constituye asesoría financiera. Los rendimientos históricos no garantizan resultados futuros.',
  },
} as const;

export const HOME_COPY = {
  en: {
    pageTitle: 'FinLab · Quantitative Investment & ETF Backtesting Suite',
    pageDesc:
      'Static high-precision financial toolkit: US ETF Portfolio Backtester with real adjusted closes, DRIP & NAV Erosion Calculator, Web Worker Monte Carlo Simulator, Fee Drag & Coast FIRE.',
    yearSuffix: 'y',
    heroBadgePrefix: 'ETFs with real adjusted closes',
    heroTitleLead: 'Model your wealth with',
    heroTitleAccent: 'institutional precision.',
    heroSubtitle:
      'Multi-ETF historical backtesting, dividend DRIP & NAV erosion modeling, ETF expense ratio drag, and 10,000-path Monte Carlo simulations in a dedicated Web Worker. Zero sign-ups, zero servers, instant recalculation.',
    ctaPrimary: 'Launch Backtester',
    ctaSecondary: 'DRIP Calculator',
    proofLatency: 'Recalculation latency',
    proofWorker: 'Web Worker scenarios',
    proofPrivate: 'Private in your browser',
    previewSub: '/mo DCA',
    previewFinalLabel: 'Real Final Value',
    previewPortfolio: 'Portfolio',
    previewBenchmark: 'SPY Benchmark',
    previewMaxDd: 'Max Drawdown',
    previewSharpe: 'Sharpe',
    previewOpen: 'Inspect →',
    suiteEyebrow: 'Quantitative Suite',
    suiteTitle: 'Six precision engines built for data-driven investors',
    suiteMeta: 'Shareable URL state · CSV export & 2× Retina PNG on every tool',
    moreLabel: 'more',
    cards: {
      backtest: {
        badge: 'Backtesting · adjClose',
        title: 'Historical ETF Portfolio Backtester',
        desc: 'Combine US & global ETFs with real total-return data, monthly DCA, quarterly/annual rebalancing, TWR drawdown curves, and side-by-side benchmark metrics.',
      },
      drip: {
        badge: 'Dividends & NAV Erosion',
        title: 'DRIP & NAV Erosion Calculator',
        desc: 'Tracks exact share count (normalized to $100) to isolate price appreciation, dividend reinvestment, tax drag, and high-yield NAV erosion traps.',
        tags: ['Stacked Area', 'Yield on Cost', 'DRIP vs Cash'],
      },
      montecarlo: {
        badge: 'Web Worker',
        title: 'Monte Carlo Simulator',
        desc: 'Run up to 10,000 stochastic monthly paths off the main thread to inspect P10–P90 percentiles, goal probability, and 4% rule retirement survival.',
        footer: 'P10–P90 Fan · Final Histogram',
      },
      feeDrag: {
        badge: 'Expense Ratios',
        title: 'ETF Fee Drag Calculator',
        desc: 'See how much wealth an expensive active fund (1.25%+) drains versus a low-cost index ETF (0.03%) across direct fees and lost compounding.',
        footer: '0.03% vs 1.25% · Compounded drag',
      },
      coastFire: {
        badge: 'Inflation-Adjusted',
        title: 'Coast FIRE Calculator',
        desc: 'Find out how much you need invested today to stop saving for retirement using the exact Fisher real-return equation.',
        footer: "Today's dollars vs Nominal",
      },
      lumpSum: {
        badge: 'Historical Rolling Study',
        title: 'Lump Sum vs. DCA Backtester',
        desc: 'Test every historical entry month across 34 years of real ETF data—including T-Bill interest on idle DCA cash—to measure exact win rates.',
        footer: '390+ rolling windows · T-Bill yield',
      },
      etfExplorer: {
        badge: '24 US & Global ETFs',
        title: 'ETF Performance Explorer',
        desc: 'Compare real historical CAGR, Max Drawdown, Volatility, and Sharpe Ratio across 24 flagship ETFs with dedicated deep-dive pages.',
        footer: 'Compare SPY, VOO, SCHD, QQQ, JEPI & more',
      },
    },
  },
  es: {
    pageTitle: 'FinLab · Observatorio Cuantitativo de Inversiones',
    pageDesc:
      'Suite estática de alta precisión: Backtester de ETFs con datos reales, Calculadora DRIP, Simulador Monte Carlo en Web Worker, Fee Drag y Coast FIRE.',
    yearSuffix: 'a',
    heroBadgePrefix: 'ETFs con cierres ajustados reales',
    heroTitleLead: 'Simula tu capital con',
    heroTitleAccent: 'precisión institucional.',
    heroSubtitle:
      'Backtesting histórico multi-ETF, dividendos con erosión de NAV, comisiones compuestas y 10,000 escenarios Monte Carlo en un Web Worker. Sin registros, sin servidores y con recálculo instantáneo en tu navegador.',
    ctaPrimary: 'Abrir Backtester',
    ctaSecondary: 'Calculadora DRIP',
    proofLatency: 'Latencia de recálculo',
    proofWorker: 'Escenarios Web Worker',
    proofPrivate: 'Privado en tu cliente',
    previewSub: '/mes DCA',
    previewFinalLabel: 'Valor Final Real',
    previewPortfolio: 'Portafolio',
    previewBenchmark: 'Benchmark SPY',
    previewMaxDd: 'Max Drawdown',
    previewSharpe: 'Sharpe',
    previewOpen: 'Abrir →',
    suiteEyebrow: 'Suite Cuantitativa',
    suiteTitle: 'Seis motores diseñados para decidir con datos',
    suiteMeta: 'Estado sincronizado en URL · Exportación CSV y PNG 2× Retina en cada herramienta',
    moreLabel: 'más',
    cards: {
      backtest: {
        badge: 'Backtesting · adjClose',
        title: 'Backtester Histórico de Portafolios',
        desc: 'Combina ETFs con retornos totales reales, DCA mensual, rebalanceo trimestral/anual, curvas de drawdown TWR y comparativa directa contra benchmark.',
      },
      drip: {
        badge: 'Dividendos y Erosión NAV',
        title: 'Calculadora DRIP y Erosión de NAV',
        desc: 'Lleva el conteo exacto en participaciones (precio base $100) para separar crecimiento de precio, reinversión de dividendos, impuestos y trampas de alto yield.',
        tags: ['Área apilada', 'Yield on Cost', 'DRIP vs Efectivo'],
      },
      montecarlo: {
        badge: 'Web Worker',
        title: 'Simulador Monte Carlo',
        desc: 'Ejecuta hasta 10,000 trayectorias estocásticas en un hilo separado para medir percentiles P10–P90, tasa de éxito y regla del 4%.',
        footer: 'Abanico P10–P90 · Histograma final',
      },
      feeDrag: {
        badge: 'Comisiones TER',
        title: 'Calculadora Fee Drag',
        desc: 'Descubre cuánto patrimonio evapora un fondo caro (1.25%+) frente a un ETF indexado (0.03%) en comisiones directas y rendimiento perdido.',
        footer: '0.03% vs 1.25% · Costo compuesto',
      },
      coastFire: {
        badge: 'Retiro Real',
        title: 'Calculadora Coast FIRE',
        desc: 'Encuentra el capital que necesitas hoy para dejar de ahorrar para tu retiro usando rentabilidad real exacta (ecuación de Fisher).',
        footer: 'Dólares reales vs nominales',
      },
      lumpSum: {
        badge: 'Estudio Histórico Móvil',
        title: 'Lump Sum vs. DCA Histórico',
        desc: 'Evalúa cada mes de entrada en hasta 34 años de datos reales de ETFs —con rendimiento en letras para el efectivo en espera— para medir tasas exactas de éxito.',
        footer: '390+ ventanas móviles · Interés T-Bills',
      },
      etfExplorer: {
        badge: '24 ETFs EE.UU. y Globales',
        title: 'Explorador de ETFs',
        desc: 'Compara CAGR histórico real, Max Drawdown, volatilidad y Sharpe de 24 ETFs clave con fichas detalladas listas para backtesting.',
        footer: 'Compara SPY, VOO, SCHD, QQQ, JEPI y más',
      },
    },
  },
} as const;

export const TOOL_PAGES_COPY = {
  en: {
    backtest: {
      pageTitle: 'ETF Portfolio Backtester',
      pageDesc:
        'Historical US & global ETF backtesting with dividend-adjusted closes, monthly DCA, rebalancing, TWR, Max Drawdown, and Sharpe Ratio.',
      badge: '01 · Historical Backtesting · Real Data',
      heading: 'Historical ETF Portfolio Backtester',
      subtitle:
        'Combine real ETFs with split- and dividend-adjusted closes, configure monthly DCA and periodic rebalancing, and benchmark TWR, CAGR, Drawdown, and Sharpe.',
    },
    drip: {
      pageTitle: 'DRIP & Dividend NAV Erosion Calculator',
      pageDesc:
        'Simulate dividend reinvestment (DRIP), monthly contributions, tax drag, payout frequency, and NAV erosion with share-based precision.',
      badge: '02 · Dividends & NAV Erosion',
      heading: 'DRIP & NAV Erosion Calculator',
      subtitle:
        'Models share accumulation from a normalized $100 share price, automatic reinvestment (DRIP), dividend tax drag, and negative price growth (NAV erosion).',
    },
    montecarlo: {
      pageTitle: 'Monte Carlo Portfolio Simulator (Web Worker)',
      pageDesc:
        'Run up to 10,000 stochastic portfolio and retirement simulations in a dedicated Web Worker without freezing your browser.',
      badge: '03 · Stochastic Engine · Web Worker',
      heading: 'Monte Carlo Portfolio Simulator',
      subtitle:
        'Stress-test accumulation or 4% rule retirement plans across 10,000 monthly GBM paths running off the main thread to track P10–P90 percentiles and survival rates.',
    },
    'fee-drag': {
      pageTitle: 'ETF Fee Drag & Expense Ratio Calculator',
      pageDesc:
        'Measure the compounded wealth lost to annual expense ratios (TER) comparing low-cost index ETFs against expensive active funds.',
      badge: '04 · Expense Ratio Impact',
      heading: 'ETF Fee Drag Calculator',
      subtitle:
        'Quantify how much wealth annual management fees destroy through both direct fee outflows and lost compound growth over decades.',
    },
    'coast-fire': {
      pageTitle: 'Coast FIRE Calculator (Inflation-Adjusted)',
      pageDesc:
        'Calculate your Coast FIRE number today and the age you can stop saving for retirement using exact inflation-adjusted real returns.',
      badge: '05 · Financial Independence',
      heading: 'Coast FIRE Calculator (Inflation-Adjusted)',
      subtitle:
        'Discover how much capital you need invested today so compound growth reaches your full FIRE target by retirement age using the exact Fisher real-return formula.',
    },
    'lump-sum-vs-dca': {
      pageTitle: 'Lump Sum vs. Dollar-Cost Averaging (DCA) Historical Calculator',
      pageDesc:
        'Backtest Lump Sum vs. DCA across every historical entry month on SPY, VOO, QQQ, VTI, SCHD and 24 real ETFs, including T-Bill cash yield.',
      badge: '06 · Rolling Historical Evidence · Real Data',
      heading: 'Lump Sum vs. Dollar-Cost Averaging (DCA)',
      subtitle:
        'Test every single historical start month across decades of dividend-adjusted ETF data—crediting realistic T-Bill / HYSA yield on uninvested DCA cash.',
    },
  },
  es: {
    backtest: {
      pageTitle: 'Backtester de Portafolios ETF',
      pageDesc:
        'Backtesting histórico con datos reales ajustados (adjClose), TWR, DCA mensual, rebalanceo, Max Drawdown y Sharpe Ratio.',
      badge: '01 · Backtesting Histórico · Datos Reales',
      heading: 'Backtester Histórico de Portafolios',
      subtitle:
        'Combina ETFs reales con cierres ajustados por splits y dividendos, configura DCA y rebalanceo periódico, y compara TWR, CAGR, Drawdown y Sharpe contra un benchmark.',
    },
    drip: {
      pageTitle: 'Calculadora DRIP y Dividendos',
      pageDesc:
        'Simula reinversión de dividendos (DRIP), aportes mensuales, impuestos y erosión de NAV con cálculo por participaciones.',
      badge: '02 · Dividendos y Erosión de NAV',
      heading: 'Calculadora DRIP y Erosión de NAV',
      subtitle:
        'Modela participaciones con precio normalizado a $100, reinversión automática (DRIP), retenciones fiscales y escenarios de erosión de capital.',
    },
    montecarlo: {
      pageTitle: 'Simulador Monte Carlo (Web Worker)',
      pageDesc:
        'Simula hasta 10,000 escenarios estocásticos de patrimonio y retiro en un Web Worker sin congelar el navegador.',
      badge: '03 · Simulación Estocástica · Web Worker',
      heading: 'Simulador Monte Carlo de Portafolios',
      subtitle:
        'Ejecuta hasta 10,000 trayectorias mensuales en un hilo separado para medir percentiles P10–P90, probabilidad de meta y supervivencia en retiro.',
    },
    'fee-drag': {
      pageTitle: 'Calculadora Fee Drag (Comisiones ETF)',
      pageDesc:
        'Mide el impacto compuesto de las comisiones anuales (TER) entre ETFs indexados de bajo costo y fondos activos.',
      badge: '04 · Análisis de Costos TER',
      heading: 'Calculadora Fee Drag (Comisiones de ETF)',
      subtitle:
        'Visualiza cuánto patrimonio erosionan las comisiones anuales entre un ETF indexado de bajo costo y un fondo tradicional de gestión activa.',
    },
    'coast-fire': {
      pageTitle: 'Calculadora Coast FIRE',
      pageDesc:
        'Calcula tu número Coast FIRE hoy y la edad en que puedes dejar de aportar para tu retiro ajustado por inflación.',
      badge: '05 · Independencia Financiera',
      heading: 'Calculadora Coast FIRE (Ajustada por Inflación)',
      subtitle:
        'Calcula el capital necesario hoy para que tus inversiones alcancen tu meta FIRE usando rentabilidad real exacta (ecuación de Fisher).',
    },
    'lump-sum-vs-dca': {
      pageTitle: 'Calculadora Lump Sum vs. DCA con Datos Históricos',
      pageDesc:
        'Compara invertir de golpe (Lump Sum) frente a Dollar-Cost Averaging (DCA) en cada mes histórico de SPY, VOO, QQQ, SCHD y 24 ETFs reales.',
      badge: '06 · Evidencia Histórica Móvil · Datos Reales',
      heading: 'Lump Sum vs. Dollar-Cost Averaging (DCA)',
      subtitle:
        'Evalúa cada mes de entrada en décadas de datos reales ajustados por dividendos, acreditando intereses realistas de Letras del Tesoro al efectivo en espera.',
    },
  },
} as const;
