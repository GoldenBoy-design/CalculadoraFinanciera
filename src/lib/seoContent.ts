import type { Locale } from './i18n';

export type SeoToolKey =
  | 'backtest'
  | 'drip'
  | 'montecarlo'
  | 'fee-drag'
  | 'coast-fire'
  | 'lump-sum-vs-dca';

export interface FaqItem {
  q: string;
  a: string;
}

export interface ToolSeoContent {
  methodologyTitle: string;
  methodologyPoints: string[];
  faqTitle: string;
  faqs: FaqItem[];
}

export const TOOL_SEO_CONTENT: Record<Locale, Record<SeoToolKey, ToolSeoContent>> = {
  en: {
    backtest: {
      methodologyTitle: 'Backtesting Methodology & Formulas',
      methodologyPoints: [
        'Total-Return Adjusted Prices (adjClose): Every ETF series uses monthly split- and dividend-adjusted closes so reinvested dividends are captured accurately without survivorship gaps.',
        'Time-Weighted Return (TWR): Monthly portfolio returns are measured immediately before cash inflows so Dollar-Cost Averaging (DCA) contributions never distort CAGR, volatility, Sharpe, or Max Drawdown.',
        'Periodic Rebalancing & Crisis Regimes: Quarterly or annual rebalancing resets exact target weights at month-end, while Crisis Stress Tests isolate real TWR returns during the 2008 Financial Crisis, 2020 COVID Crash, and 2022 Rate-Hike Bear Market.',
        'Pairwise Pearson Correlation Matrix: Computed across overlapping monthly returns so you can spot hidden concentration (e.g., VOO vs. QQQ) versus genuine diversification (e.g., VOO vs. TLT or GLD).',
      ],
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          q: 'Why does FinLab measure CAGR and Max Drawdown using Time-Weighted Return (TWR)?',
          a: 'When you add monthly DCA contributions, raw portfolio dollar balances can rise even while the market falls. TWR removes cash-flow timing effects so you see the true investment skill and peak-to-trough risk of the portfolio itself.',
        },
        {
          q: 'Are ETF dividends included in the backtest results?',
          a: 'Yes. Every ticker JSON stores dividend- and split-adjusted monthly closes (adjClose), automatically reflecting total return with dividend reinvestment.',
        },
        {
          q: 'Why does the date range automatically shorten when I add a newer ETF like JEPI or QQQM?',
          a: 'To guarantee a fair, apples-to-apples comparison, FinLab aligns all selected assets and the benchmark to their exact overlapping date intersection.',
        },
        {
          q: 'How does the "Send to Monte Carlo" button work?',
          a: 'It extracts your backtested portfolio’s exact historical annualized return and volatility and opens the Monte Carlo simulator pre-loaded with those statistics to stress-test 5,000+ forward scenarios.',
        },
      ],
    },
    drip: {
      methodologyTitle: 'Share-Based DRIP & NAV Erosion Methodology',
      methodologyPoints: [
        'Normalized $100 Share Accounting: Instead of blending price growth and yield into one flat rate, FinLab tracks exact share counts starting at $100/share so price appreciation and dividend reinvestment compound independently.',
        'Geometric Monthly Compounding: Share price evolves monthly by (1 + annualPriceGrowth)^(1/12) with zero intermediate rounding until final display or CSV export.',
        'Modeling NAV Erosion: Negative annual price growth accurately simulates covered-call or high-yield income funds whose distributions outpace underlying NAV growth, separating principal decay from cumulative cash payouts.',
      ],
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          q: 'What is NAV erosion in high-yield dividend ETFs?',
          a: 'NAV erosion occurs when an income fund pays high distributions (often via covered calls or return of capital) while its net asset value per share trends downward over time. Setting negative annual price growth lets you test whether high yields truly outpace capital decay.',
        },
        {
          q: 'How does dividend withholding tax affect DRIP compounding?',
          a: 'Dividend taxes reduce each payout before reinvestment (netDiv = grossDiv × (1 - taxRate)), lowering the number of new shares purchased every quarter or month and visibly reducing long-term Yield on Cost.',
        },
        {
          q: 'What is Yield on Cost (YoC)?',
          a: 'Yield on Cost equals your final year’s net annual dividend divided by your total capital contributed. Reinvesting dividends steadily increases share count, pushing YoC well above the starting market yield.',
        },
      ],
    },
    montecarlo: {
      methodologyTitle: 'Geometric Brownian Motion & Web Worker Engine',
      methodologyPoints: [
        'Log-Normal Monthly Returns: Each path simulates monthly steps using Geometric Brownian Motion with Ito drift adjustment: exp((μ − 0.5σ²)dt + σ√dt · Z), where Z is drawn via Box-Muller normal sampling.',
        'Deterministic Seeded PRNG (Mulberry32): Reproducible seeds allow sharing exact simulation URLs with teammates or testing small parameter tweaks without random noise jumping.',
        'Zero Main-Thread Blocking: All 2,000 to 10,000 paths execute in a dedicated browser Web Worker using flat Float64Array buffers so sliders stay responsive even on mobile phones.',
      ],
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          q: 'Why is the Median (P50) lower than the Mean in Monte Carlo simulations?',
          a: 'Compounded returns follow a right-skewed log-normal distribution: a handful of extreme bull-market paths pull the average upward, while the median (P50) reflects the typical outcome experienced by half of investors.',
        },
        {
          q: 'How do I test the 4% retirement withdrawal rule?',
          a: 'Select the "4% Rule Retirement" preset or set initial capital to $1,000,000, monthly contribution to $0, monthly withdrawal to $3,333 ($40,000/yr), horizon to 30 years, and enable inflation adjustment to check the survival rate (> $0).',
        },
        {
          q: 'Does adjusting for inflation scale my monthly withdrawals too?',
          a: 'Yes. When inflation adjustment is enabled, monthly contributions and withdrawals grow with inflation in nominal terms and final balances are deflated back into today’s real dollars.',
        },
      ],
    },
    'fee-drag': {
      methodologyTitle: 'Expense Ratio (TER) Compounding Drag Formula',
      methodologyPoints: [
        'Dual Cost Decomposition: Annual management fees reduce your portfolio directly every month AND eliminate all future compound returns those fee dollars would have earned.',
        'Continuous Monthly Fee Deduction: Each month applies gross market return (1 + r)^(1/12) followed by the exact monthly expense ratio drag 1 − (1 − TER)^(1/12).',
        'Index vs. Active Benchmark: Comparing a 0.03% index ETF (like VOO or VTI) against a 1.25%–2.00% active fund often reveals 20%–35% of final wealth lost purely to fees over 30 years.',
      ],
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          q: 'Why does a 1% fee difference cost so much more than 1% of my portfolio?',
          a: 'Because the fee is deducted from your entire balance every single year—and every dollar taken in year 5 can never compound for the next 25 years. Over 30 years, a 1.25% annual fee can erase more than a quarter of your ending wealth.',
        },
        {
          q: 'Are ETF expense ratios deducted automatically from the share price?',
          a: 'Yes. You never receive a separate bill; the fund accrues a tiny fraction of the annual TER daily inside its Net Asset Value (NAV).',
        },
      ],
    },
    'coast-fire': {
      methodologyTitle: 'Inflation-Adjusted Coast FIRE & Fisher Equation',
      methodologyPoints: [
        'Exact Real Return (Fisher Equation): Instead of rough subtraction (return − inflation), FinLab uses realReturn = (1 + nominalReturn) / (1 + inflation) − 1 for exact purchasing-power projections.',
        'Coast FIRE Formula: CoastNumberToday = (AnnualSpending / SWR) / (1 + realReturn)^(RetirementAge − CurrentAge). Once your invested portfolio crosses this curve, compounding alone reaches full FIRE by retirement age.',
        'Real vs. Nominal Toggle: Switch instantaneously between today’s purchasing-power dollars and future inflation-adjusted nominal account balances.',
      ],
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          q: 'What does reaching Coast FIRE mean in practice?',
          a: 'Coast FIRE means you already have enough invested that—assuming expected market returns—you never need to contribute another dollar toward retirement. You only need to earn enough to cover current living expenses until your target retirement age.',
        },
        {
          q: 'Should I plan in real dollars or nominal dollars?',
          a: 'Real dollars (inflation-adjusted) are much easier to reason about because $48,000/year in real dollars buys the exact same lifestyle as $48,000 does today.',
        },
      ],
    },
    'lump-sum-vs-dca': {
      methodologyTitle: 'Rolling Historical Entry Methodology (Lump Sum vs. DCA)',
      methodologyPoints: [
        'Exhaustive Rolling Windows: Rather than cherry-picking one lucky start date, FinLab tests every single historical entry month across the entire history of the chosen ETF (e.g., 390+ rolling windows on SPY since 1993).',
        'Fair Cash Yield Credit: Unlike naive comparisons that assume uninvested DCA cash sits at 0%, FinLab lets you credit idle cash with realistic T-Bill / High-Yield Savings rates (e.g., 4.0% APY) while waiting to deploy.',
        'Behavioral Regret vs. Mathematical Edge: Markets trend upward roughly two-thirds of the time, giving Lump Sum a statistical advantage—while DCA limits worst-case drawdown regret right before major crashes like 2000, 2008, or 2022.',
      ],
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          q: 'Historically, how often does Lump Sum beat Dollar-Cost Averaging?',
          a: 'Across broad US equities like SPY (S&P 500) since 1993, investing a lump sum immediately has outperformed a 12-month DCA schedule roughly 68%–75% of the time depending on the cash yield earned while waiting.',
        },
        {
          q: 'When does Dollar-Cost Averaging beat Lump Sum?',
          a: 'DCA outperforms Lump Sum when you start investing right before a bear market or sharp drawdown (such as 2000–2002, 2008, or early 2022), because later tranches buy shares at depressed prices while idle cash earns interest.',
        },
        {
          q: 'Does shortening the DCA period change the win rate?',
          a: 'Yes. Shorter DCA windows (like 3–6 months) keep cash out of the market for less time, narrowing both the average lag behind Lump Sum and the downside protection.',
        },
      ],
    },
  },
  es: {
    backtest: {
      methodologyTitle: 'Metodología de Backtesting y Fórmulas',
      methodologyPoints: [
        'Precios ajustados por retorno total (adjClose): cada serie mensual incluye splits y dividendos reinvertidos para medir el rendimiento real sin sesgos.',
        'Time-Weighted Return (TWR): el retorno mensual se mide justo antes de sumar el aporte DCA para que tus depósitos nunca falseen el CAGR, la volatilidad, el Sharpe ni el Max Drawdown.',
        'Pruebas de Estrés Históricas: evalúa automáticamente cómo se comportó tu cartera frente al benchmark durante la Crisis Financiera de 2008, COVID-19 (2020) y el Bear Market de tasas de 2022.',
        'Matriz de Correlación de Pearson: calcula la correlación mensual entre tus ETFs para revelar concentración oculta (ej. VOO vs. QQQ) o diversificación real (ej. VOO vs. TLT o GLD).',
      ],
      faqTitle: 'Preguntas Frecuentes',
      faqs: [
        {
          q: '¿Por qué FinLab calcula el CAGR y el Max Drawdown usando TWR?',
          a: 'Al aportar dinero todos los meses (DCA), el saldo en dólares puede subir incluso cuando la bolsa cae. El TWR elimina el efecto de los flujos de caja para mostrar el rendimiento y riesgo reales de tu cartera.',
        },
        {
          q: '¿Están incluidos los dividendos de los ETFs en el backtester?',
          a: 'Sí. Cada JSON almacena el cierre mensual ajustado (adjClose), que ya incorpora splits y reinversión automática de dividendos.',
        },
        {
          q: '¿Cómo funciona el botón "Enviar a Monte Carlo"?',
          a: 'Toma la rentabilidad anualizada y volatilidad histórica reales de tu backtest y abre el simulador Monte Carlo precargado con esos datos para proyectar 5,000 escenarios futuros en un clic.',
        },
      ],
    },
    drip: {
      methodologyTitle: 'Metodología DRIP por Participaciones y Erosión de NAV',
      methodologyPoints: [
        'Conteo exacto en participaciones (base $100): separa la apreciación del precio de la reinversión de dividendos sin mezclarlos en una sola tasa aproximada.',
        'Variación geométrica mensual: el precio evoluciona exactamente como (1 + crecimientoAnual)^(1/12) manteniendo precisión flotante completa.',
        'Simulación de Erosión de NAV: usar crecimiento anual negativo permite comprobar si un fondo de alto yield realmente compensa la caída estructural de su precio.',
      ],
      faqTitle: 'Preguntas Frecuentes',
      faqs: [
        {
          q: '¿Qué es la erosión de NAV en ETFs de alto dividendo?',
          a: 'Ocurre cuando un fondo distribuye un dividendo muy elevado (por ejemplo con estrategias covered call) mientras el precio por participación cae con el tiempo. El crecimiento negativo te muestra el impacto real sobre tu capital.',
        },
        {
          q: '¿Qué significa Yield on Cost (YoC)?',
          a: 'Es el dividendo neto anual recibido en el último año dividido entre todo el capital que aportaste de tu bolsillo. Con DRIP activo, acumular participaciones eleva progresivamente tu YoC.',
        },
      ],
    },
    montecarlo: {
      methodologyTitle: 'Movimiento Browniano Geométrico y Web Worker',
      methodologyPoints: [
        'Retornos mensuales log-normales: cada trayectoria avanza con exp((μ − 0.5σ²)dt + σ√dt · Z) usando muestreo normal Box-Muller.',
        'Semilla determinista (Mulberry32): permite compartir escenarios reproducibles por URL y comparar pequeños cambios sin ruido aleatorio.',
        'Web Worker dedicado: las 2,000 a 10,000 simulaciones corren en un hilo separado con Float64Array para no congelar la interfaz en móviles.',
      ],
      faqTitle: 'Preguntas Frecuentes',
      faqs: [
        {
          q: '¿Por qué la Mediana (P50) es menor que la Media en Monte Carlo?',
          a: 'Porque el interés compuesto genera una distribución log-normal asimétrica: pocos escenarios alcistas extremos empujan el promedio hacia arriba, mientras la mediana refleja el resultado típico.',
        },
        {
          q: '¿Cómo pruebo la regla del 4% para el retiro?',
          a: 'Usa el escenario "Retiro (Regla 4%)" o configura $1,000,000 iniciales, $0 aporte mensual, $3,333 retiro mensual y 30 años con ajuste por inflación activado para ver la tasa de supervivencia.',
        },
      ],
    },
    'fee-drag': {
      methodologyTitle: 'Fórmula del Impacto Compuesto de Comisiones (TER)',
      methodologyPoints: [
        'Doble erosión de capital: la comisión anual descuenta saldo cada mes y además elimina todo el interés compuesto futuro que ese dinero habría generado.',
        'Descuento mensual exacto: aplica el retorno bruto mensual y deduce la fracción mensual equivalente del TER: 1 − (1 − TER)^(1/12).',
      ],
      faqTitle: 'Preguntas Frecuentes',
      faqs: [
        {
          q: '¿Por qué una diferencia de 1% anual destruye mucho más del 1% final?',
          a: 'Porque se cobra sobre todo tu patrimonio cada año y priva a ese capital de componer durante décadas. En 30 años, 1.25% anual puede consumir más del 25% de tu patrimonio final.',
        },
      ],
    },
    'coast-fire': {
      methodologyTitle: 'Coast FIRE Ajustado por Inflación (Ecuación de Fisher)',
      methodologyPoints: [
        'Rentabilidad real exacta: usa la ecuación de Fisher (1 + retornoNominal) / (1 + inflación) − 1 en lugar de una resta aproximada.',
        'Umbral Coast FIRE: capital necesario hoy para que, sin aportar un dólar adicional, el interés compuesto alcance tu meta FIRE a tu edad de retiro.',
      ],
      faqTitle: 'Preguntas Frecuentes',
      faqs: [
        {
          q: '¿Qué implica alcanzar Coast FIRE?',
          a: 'Significa que tu patrimonio invertido actual ya es suficiente para crecer por sí solo hasta tu meta de retiro; a partir de ese momento solo necesitas cubrir tus gastos presentes.',
        },
      ],
    },
    'lump-sum-vs-dca': {
      methodologyTitle: 'Metodología de Ventanas Históricas Móviles (Lump Sum vs. DCA)',
      methodologyPoints: [
        'Todos los meses de entrada históricos: en lugar de elegir una fecha al azar, probamos cada mes de inicio disponible en la historia real del ETF (más de 390 ventanas en SPY desde 1993).',
        'Rendimiento del efectivo en espera: puedes asignar una tasa real (ej. 4% en Letras del Tesoro / HYSA) al dinero que espera invertirse en DCA, algo que casi ninguna calculadora incluye.',
        'Ventaja matemática vs. control del arrepentimiento: invertir todo de golpe gana históricamente ~70% de las veces en bolsa, mientras el DCA protege el peor escenario justo antes de crisis como 2008 o 2022.',
      ],
      faqTitle: 'Preguntas Frecuentes',
      faqs: [
        {
          q: '¿Con qué frecuencia gana invertir de golpe (Lump Sum) frente a DCA?',
          a: 'Históricamente en el S&P 500 (SPY desde 1993), invertir el capital completo de inmediato supera a un DCA de 12 meses entre el 68% y el 75% de las ventanas históricas.',
        },
        {
          q: '¿Cuándo conviene hacer DCA?',
          a: 'El DCA vence a Lump Sum cuando el punto de entrada coincide con el inicio de una fuerte caída (2000, 2008 o 2022) y ayuda psicológicamente a invertir sin miedo a entrar en máximos.',
        },
      ],
    },
  },
};
