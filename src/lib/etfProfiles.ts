export interface EtfProfile {
  issuer: string;
  expenseRatio: string;
  indexTracked: string;
  payoutFreqEn: string;
  payoutFreqEs: string;
  peers: [string, string, string];
  thesisEn: string;
  thesisEs: string;
  roleEn: string;
  roleEs: string;
  risksEn: string;
  risksEs: string;
}

export const ETF_PROFILES: Record<string, EtfProfile> = {
  SPY: {
    issuer: 'State Street (SPDR)',
    expenseRatio: '0.0945%',
    indexTracked: 'S&P 500 Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['VOO', 'VTI', 'QQQ'],
    thesisEn:
      'Launched in January 1993, SPY is the oldest and most liquid US-listed ETF, tracking the 500 largest profitable US public companies across all 11 GICS sectors. Its 33+ years of uninterrupted monthly history make it the gold-standard benchmark for stress-testing portfolios across the Dot-Com Bust, 2008 Financial Crisis, COVID-19 crash, and 2022 inflation bear market.',
    thesisEs:
      'Lanzado en enero de 1993, SPY es el ETF más antiguo y líquido de EE.UU., replicando a las 500 mayores empresas estadounidenses. Sus más de 33 años de historia mensual continua lo convierten en el benchmark por excelencia para evaluar carteras a través de la burbuja Dot-Com, la crisis de 2008, COVID-19 y 2022.',
    roleEn: 'Core US large-cap equity benchmark and ultra-liquid options/trading vehicle.',
    roleEs: 'Referencia principal de renta variable estadounidense y vehículo institucional de alta liquidez.',
    risksEn: 'Slightly higher expense ratio than VOO (0.0945% vs. 0.03%) and growing top-10 mega-cap tech concentration.',
    risksEs: 'Comisión ligeramente superior a VOO (0.0945% vs. 0.03%) y alta concentración en mega-caps tecnológicas.',
  },
  VOO: {
    issuer: 'Vanguard',
    expenseRatio: '0.03%',
    indexTracked: 'S&P 500 Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['SPY', 'VTI', 'SCHD'],
    thesisEn:
      'VOO delivers ultra-low-cost exposure (0.03% TER) to the S&P 500 Index, making it one of the most popular core holdings for long-term buy-and-hold investors, Bogleheads, and retirement accounts. Compared to SPY, its modern open-end structure allows internal dividend reinvestment between distribution dates and saves ~0.06% annually in fee drag.',
    thesisEs:
      'VOO ofrece exposición al índice S&P 500 con una comisión mínima del 0.03% anual, siendo uno de los pilares favoritos para inversores de largo plazo. Frente a SPY, su estructura moderna reinvierte dividendos internamente y reduce el arrastre de comisiones.',
    roleEn: 'Ultra-low-fee core US large-cap equity anchor for long-term compounding.',
    roleEs: 'Núcleo de renta variable de gran capitalización EE.UU. de bajísimo costo para interés compuesto.',
    risksEn: '100% US large-cap equity exposure—experiences 30%–50% peak-to-trough drawdowns during severe recessions.',
    risksEs: 'Exposición 100% a acciones de EE.UU.; sufre caídas del 30%–50% en recesiones severas.',
  },
  VTI: {
    issuer: 'Vanguard',
    expenseRatio: '0.03%',
    indexTracked: 'CRSP US Total Market Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['VOO', 'VT', 'VXUS'],
    thesisEn:
      'VTI captures virtually 100% of the investable US equity market—over 3,500 large-, mid-, small-, and micro-cap stocks—at an institutional 0.03% expense ratio. While its correlation with the S&P 500 exceeds 0.99, VTI automatically captures emerging mid- and small-cap winners before they enter the S&P 500.',
    thesisEs:
      'VTI cubre prácticamente el 100% de la bolsa estadounidense (más de 3,500 empresas grandes, medianas y pequeñas) por solo 0.03% anual. Aunque su correlación con el S&P 500 supera 0.99, captura automáticamente ganadoras de mediana y pequeña capitalización.',
    roleEn: 'Single-fund US total equity core in classic Three-Fund Bogleheads portfolios.',
    roleEs: 'Base total de bolsa estadounidense en la clásica cartera Bogleheads de tres fondos.',
    risksEn: 'Slightly higher volatility than VOO due to small- and mid-cap exposure; zero international diversification.',
    risksEs: 'Volatilidad ligeramente mayor a VOO por su peso en small/mid-caps y nula exposición internacional.',
  },
  QQQ: {
    issuer: 'Invesco',
    expenseRatio: '0.20%',
    indexTracked: 'Nasdaq-100 Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['QQQM', 'VGT', 'XLK'],
    thesisEn:
      'QQQ tracks the 100 largest non-financial companies listed on the Nasdaq exchange, heavily tilted toward cloud computing, semiconductors, consumer tech, and AI leaders. Its history spans the 2000–2002 Dot-Com collapse as well as the multi-decade technology supercycle, illustrating both extraordinary compounding and extreme drawdown risk.',
    thesisEs:
      'QQQ replica las 100 mayores compañías no financieras del Nasdaq, con fuerte sesgo hacia inteligencia artificial, semiconductores y software. Su historia desde 1999 muestra tanto un crecimiento compuesto sobresaliente como caídas profundas en mercados bajistas.',
    roleEn: 'High-beta US growth and innovation satellite sleeve.',
    roleEs: 'Motor de crecimiento tecnológico e innovación de mayor beta.',
    risksEn: 'Severe drawdown profile (-80%+ in 2000–2002, -32%+ in 2022) and heavy single-sector concentration.',
    risksEs: 'Caídas muy severas (-80% en 2000–2002 y más de -32% en 2022) y elevada concentración sectorial.',
  },
  QQQM: {
    issuer: 'Invesco',
    expenseRatio: '0.15%',
    indexTracked: 'Nasdaq-100 Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['QQQ', 'VGT', 'VOO'],
    thesisEn:
      'Launched in October 2020, QQQM tracks the exact same Nasdaq-100 Index as QQQ but charges 0.15% instead of 0.20% and uses a lower share price built specifically for long-term retail buy-and-hold investors rather than institutional options traders.',
    thesisEs:
      'Lanzado en octubre de 2020, QQQM replica exactamente el mismo índice Nasdaq-100 que QQQ, pero con una comisión menor (0.15% vs. 0.20%) diseñada para inversores de largo plazo en lugar de traders de opciones.',
    roleEn: 'Lower-fee buy-and-hold alternative to QQQ for long-term Nasdaq-100 accumulation.',
    roleEs: 'Alternativa más económica a QQQ para acumular Nasdaq-100 a largo plazo.',
    risksEn: 'Shorter live track record (since 2020) and identical high growth/rate-sensitivity volatility to QQQ.',
    risksEs: 'Historial más corto (desde 2020) e idéntica volatilidad ante subidas de tasas que QQQ.',
  },
  SCHD: {
    issuer: 'Charles Schwab',
    expenseRatio: '0.06%',
    indexTracked: 'Dow Jones U.S. Dividend 100 Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['DGRO', 'VYM', 'VIG'],
    thesisEn:
      'SCHD screens for 100 financially healthy US dividend payers with at least 10 consecutive years of payouts, ranking them by free cash flow to debt, return on equity, indicated yield, and 5-year dividend growth. It combines a 3%–4% yield with strong dividend growth and historically shallower drawdowns than the broader S&P 500.',
    thesisEs:
      'SCHD selecciona 100 empresas estadounidenses con al menos 10 años pagando dividendos, filtradas por flujo de caja, ROE, yield y crecimiento del dividendo. Combina ingresos sólidos con caídas históricamente más moderadas que el mercado general.',
    roleEn: 'Quality dividend-growth anchor pairing naturally with S&P 500 or Nasdaq growth sleeves.',
    roleEs: 'Pilar de dividendos de calidad y valor que complementa carteras de crecimiento.',
    risksEn: 'Underweights mega-cap tech and AI leaders, causing periods of relative lag during growth-led rallies.',
    risksEs: 'Infrapondera tecnología mega-cap, pudiendo rezagarse durante rallies liderados por crecimiento.',
  },
  JEPI: {
    issuer: 'J.P. Morgan',
    expenseRatio: '0.35%',
    indexTracked: 'Active Low-Volatility US Equity + ELNs',
    payoutFreqEn: 'Monthly',
    payoutFreqEs: 'Mensual',
    peers: ['JEPQ', 'SCHD', 'VYM'],
    thesisEn:
      'JEPI pairs a defensive, actively managed basket of low-volatility S&P 500 stocks with equity-linked notes (ELNs) that sell out-of-the-money S&P 500 call options to distribute high monthly income. It shines during choppy or flat markets—like 2022—while trading away part of strong bull-market upside.',
    thesisEs:
      'JEPI combina una cartera defensiva de acciones del S&P 500 de baja volatilidad con notas vinculadas a opciones call (ELNs) para generar un alto ingreso mensual. Destaca en mercados laterales o bajistas como 2022 a cambio de limitar parte del alza.',
    roleEn: 'Monthly cash-flow income sleeve with lower beta than pure equity indexes.',
    roleEs: 'Generador de flujo de efectivo mensual con menor volatilidad que la bolsa pura.',
    risksEn: 'Capped upside in rapid bull markets and higher tax drag in US taxable accounts (ordinary income distributions).',
    risksEs: 'Potencial alcista limitado en mercados muy alcistas y menor eficiencia fiscal en cuentas gravables.',
  },
  JEPQ: {
    issuer: 'J.P. Morgan',
    expenseRatio: '0.35%',
    indexTracked: 'Active Nasdaq-100 Equity + ELNs',
    payoutFreqEn: 'Monthly',
    payoutFreqEs: 'Mensual',
    peers: ['JEPI', 'QQQ', 'SCHD'],
    thesisEn:
      'JEPQ applies J.P. Morgan’s covered-call income overlay to Nasdaq-100 growth stocks, monetizing tech’s elevated implied volatility into monthly distributions. Because Nasdaq volatility exceeds S&P 500 volatility, JEPQ typically distributes a higher yield than JEPI while carrying greater equity drawdown risk.',
    thesisEs:
      'JEPQ aplica la estrategia de opciones cubiertas sobre compañías del Nasdaq-100, monetizando la mayor volatilidad tecnológica en distribuciones mensuales elevadas con mayor sensibilidad a caídas del sector tech.',
    roleEn: 'High-yield monthly income tilted toward Nasdaq-100 technology companies.',
    roleEs: 'Ingreso mensual elevado con exposición a compañías tecnológicas del Nasdaq-100.',
    risksEn: 'Higher drawdown sensitivity during tech selloffs, capped bull upside, and short track record (launched May 2022).',
    risksEs: 'Mayor caída en correcciones tecnológicas, techo alcista y corto historial (desde mayo de 2022).',
  },
  VYM: {
    issuer: 'Vanguard',
    expenseRatio: '0.06%',
    indexTracked: 'FTSE High Dividend Yield Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['SCHD', 'VIG', 'DGRO'],
    thesisEn:
      'VYM holds 500+ US large-cap companies forecasted to deliver above-average dividend yields, weighted by market capitalization. Its broad diversification across financials, consumer staples, industrials, and energy makes it a durable value-oriented income core with nearly 20 years of live history.',
    thesisEs:
      'VYM agrupa más de 500 empresas estadounidenses de alto dividendo ponderadas por capitalización, ofreciendo diversificación amplia en sectores defensivos y de valor con casi 20 años de historial.',
    roleEn: 'Broadly diversified US high-dividend value holding.',
    roleEs: 'Base diversificada de dividendos altos con sesgo hacia empresas value.',
    risksEn: 'Lower dividend-growth screening rigor than SCHD/DGRO and slower growth during tech bull runs.',
    risksEs: 'Filtros de calidad menos estrictos que SCHD/DGRO y menor impulso en ciclos tecnológicos.',
  },
  VIG: {
    issuer: 'Vanguard',
    expenseRatio: '0.06%',
    indexTracked: 'S&P U.S. Dividend Growers Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['DGRO', 'SCHD', 'VOO'],
    thesisEn:
      'VIG focuses strictly on companies with at least 10 consecutive years of increasing regular annual dividends while excluding the top 25% highest-yielding stocks to filter out yield traps. The result is a high-quality, lower-volatility equity fund that compounds steadily across market cycles.',
    thesisEs:
      'VIG invierte en empresas con al menos 10 años consecutivos incrementando su dividendo y excluye el 25% de mayor yield para evitar trampas de rentabilidad, logrando alta calidad y menor volatilidad.',
    roleEn: 'Quality dividend-appreciation core with lower starting yield and strong total-return durability.',
    roleEs: 'Núcleo de crecimiento de dividendos enfocado en calidad y consistencia de retorno total.',
    risksEn: 'Modest starting yield (~1.7%–2.0%) may be too low for retirees seeking immediate cash flow.',
    risksEs: 'Yield inicial moderado (~1.7%–2.0%), insuficiente si buscas alto ingreso inmediato.',
  },
  DGRO: {
    issuer: 'iShares (BlackRock)',
    expenseRatio: '0.08%',
    indexTracked: 'Morningstar US Dividend Growth Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['SCHD', 'VIG', 'VOO'],
    thesisEn:
      'DGRO targets US equities with at least 5 consecutive years of dividend growth, positive consensus earnings forecasts, and a payout ratio below 75% to ensure dividend sustainability. Its 5-year threshold allows faster inclusion of modern tech dividend growers like Microsoft and Apple compared to VIG.',
    thesisEs:
      'DGRO selecciona compañías estadounidenses con al menos 5 años aumentando su dividendo y un payout ratio inferior al 75%, permitiendo incorporar más rápido a gigantes tecnológicos que pagan dividendos.',
    roleEn: 'Balanced dividend-growth core blending value stability with modern tech dividend payers.',
    roleEs: 'Fondo balanceado de crecimiento de dividendos con exposición a tecnología rentable.',
    risksEn: 'Moderate current yield (~2.2%–2.5%) and full US equity market cycle exposure.',
    risksEs: 'Yield inicial intermedio (~2.2%–2.5%) y exposición completa a ciclos de bolsa EE.UU.',
  },
  VXUS: {
    issuer: 'Vanguard',
    expenseRatio: '0.07%',
    indexTracked: 'FTSE Global All Cap ex US Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['VT', 'VTI', 'VOO'],
    thesisEn:
      'VXUS provides single-ticker ownership of over 8,000 developed and emerging-market companies outside the United States—spanning Europe, Japan, Canada, India, Taiwan, and China. Adding VXUS reduces single-country concentration risk and hedges against prolonged US dollar weakness or international valuation mean reversion.',
    thesisEs:
      'VXUS brinda acceso a más de 8,000 compañías desarrolladas y emergentes fuera de EE.UU. (Europa, Japón, Canadá, India, Taiwán). Reduce el riesgo de depender de un solo país y actúa como cobertura ante debilidad del dólar.',
    roleEn: 'International equity diversifier paired with VTI or VOO in global allocations.',
    roleEs: 'Diversificador internacional que complementa a VTI o VOO en carteras globales.',
    risksEn: 'Currency volatility, geopolitical risk in emerging markets, and multi-year US outperformance cycles.',
    risksEs: 'Riesgo cambiario, exposición geopolítica emergente y periodos prolongados detrás de EE.UU.',
  },
  VT: {
    issuer: 'Vanguard',
    expenseRatio: '0.07%',
    indexTracked: 'FTSE Global All Cap Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['VTI', 'VXUS', 'VOO'],
    thesisEn:
      'VT is the ultimate one-fund global equity portfolio, automatically weighting ~9,500 US, developed international, and emerging-market companies by global market capitalization. Investors never need to guess US vs. international split percentages—VT rebalances global weights automatically.',
    thesisEs:
      'VT es el portafolio global definitivo en un solo ETF, ponderando automáticamente ~9,500 empresas de EE.UU., mercados desarrollados y emergentes según capitalización global sin necesidad de rebalanceo manual.',
    roleEn: 'All-in-one global equity core for minimalist long-term portfolios.',
    roleEs: 'Núcleo global todo-en-uno para carteras pasivas minimalistas.',
    risksEn: 'Full global equity drawdown risk; lacks the foreign tax credit split of holding VTI + VXUS separately.',
    risksEs: 'Volatilidad plena de renta variable global; en EE.UU. no permite separar el crédito fiscal extranjero.',
  },
  BND: {
    issuer: 'Vanguard',
    expenseRatio: '0.03%',
    indexTracked: 'Bloomberg U.S. Aggregate Float Adjusted Index',
    payoutFreqEn: 'Monthly',
    payoutFreqEs: 'Mensual',
    peers: ['AGG', 'TLT', 'SHY'],
    thesisEn:
      'BND tracks the broad US investment-grade taxable bond market across Treasuries, mortgage-backed securities (MBS), and corporate bonds with intermediate duration (~6 years). It anchors classic 60/40 portfolios by dampening equity volatility and paying predictable monthly interest.',
    thesisEs:
      'BND replica el mercado de bonos estadounidenses de grado de inversión (Tesoro, hipotecarios y corporativos) con duración intermedia (~6 años), suavizando la volatilidad de carteras 60/40 con pagos mensuales.',
    roleEn: 'Core intermediate-term investment-grade bond stabilizer for 60/40 and retirement portfolios.',
    roleEs: 'Estabilizador principal de renta fija intermedia para carteras 60/40 y retiro.',
    risksEn: 'Duration risk when interest rates surge rapidly (as seen in the historic 2022 bond bear market).',
    risksEs: 'Sensibilidad a subidas rápidas de tasas de interés (como ocurrió en 2022).',
  },
  AGG: {
    issuer: 'iShares (BlackRock)',
    expenseRatio: '0.03%',
    indexTracked: 'Bloomberg U.S. Aggregate Bond Index',
    payoutFreqEn: 'Monthly',
    payoutFreqEs: 'Mensual',
    peers: ['BND', 'TLT', 'SGOV'],
    thesisEn:
      'Launched in 2003, AGG is one of the longest-running broad US aggregate bond ETFs, offering virtually identical intermediate-term Treasury, MBS, and corporate bond exposure to BND at the same 0.03% fee—with four extra years of historical backtesting data.',
    thesisEs:
      'Lanzado en 2003, AGG ofrece una exposición casi idéntica a BND sobre el mercado agregado de bonos de EE.UU. por el mismo 0.03% anual, pero con cuatro años adicionales de historial para backtesting.',
    roleEn: 'Core US fixed-income benchmark and tax-loss harvesting partner for BND.',
    roleEs: 'Referencia de renta fija estadounidense y excelente par de rebalanceo o sustitución de BND.',
    risksEn: 'Vulnerable to inflation shocks and rapid Federal Reserve rate hikes.',
    risksEs: 'Vulnerable a repuntes inflacionarios y subidas aceleradas de tasas.',
  },
  TLT: {
    issuer: 'iShares (BlackRock)',
    expenseRatio: '0.15%',
    indexTracked: 'ICE U.S. Treasury 20+ Year Bond Index',
    payoutFreqEn: 'Monthly',
    payoutFreqEs: 'Mensual',
    peers: ['BND', 'SHY', 'GLD'],
    thesisEn:
      'TLT holds long-dated US Treasury bonds with 20+ years to maturity (~16–18 year duration). Because long Treasuries often surge during deflationary recessions (such as 2008 and March 2020), TLT is a potent tail-risk diversifier in All-Weather and Risk Parity portfolios—yet carries equity-like volatility when long-term yields rise.',
    thesisEs:
      'TLT invierte en bonos del Tesoro de EE.UU. a más de 20 años. Suele dispararse en recesiones deflacionarias (2008 y 2020), siendo una pieza clave en carteras All-Weather, aunque presenta volatilidad comparable a acciones si suben las tasas largas.',
    roleEn: 'High-convexity recession hedge and All-Weather long-duration Treasury sleeve.',
    roleEs: 'Cobertura de alta duración contra recesiones deflacionarias en estrategias All-Weather.',
    risksEn: 'Extreme interest-rate duration risk—suffered a >45% drawdown during the 2020–2023 yield spike.',
    risksEs: 'Riesgo extremo de duración: sufrió una caída superior al 45% durante el alza de tasas 2020–2023.',
  },
  SHY: {
    issuer: 'iShares (BlackRock)',
    expenseRatio: '0.15%',
    indexTracked: 'ICE U.S. Treasury 1-3 Year Bond Index',
    payoutFreqEn: 'Monthly',
    payoutFreqEs: 'Mensual',
    peers: ['SGOV', 'BND', 'TLT'],
    thesisEn:
      'SHY invests exclusively in 1-to-3-year US Treasury notes backed by the full faith and credit of the US government. With minimal duration risk and 24+ years of history, it acts as dry powder and a capital-preservation anchor during both equity crashes and rate-hiking cycles.',
    thesisEs:
      'SHY invierte exclusivamente en notas del Tesoro de EE.UU. de 1 a 3 años. Con riesgo de duración mínimo y más de 24 años de historia, funciona como refugio de capital y liquidez táctica.',
    roleEn: 'Short-duration capital preservation and dry-powder sleeve.',
    roleEs: 'Preservación de capital a corto plazo y liquidez de baja volatilidad.',
    risksEn: 'Low long-term real returns—may lag inflation during zero-interest-rate policy regimes.',
    risksEs: 'Rendimiento real bajo a largo plazo; puede quedar detrás de la inflación cuando las tasas son cercanas a cero.',
  },
  SGOV: {
    issuer: 'iShares (BlackRock)',
    expenseRatio: '0.09%',
    indexTracked: 'ICE 0-3 Month US Treasury Securities Index',
    payoutFreqEn: 'Monthly',
    payoutFreqEs: 'Mensual',
    peers: ['SHY', 'BND', 'AGG'],
    thesisEn:
      'SGOV holds ultra-short 0–3 month US Treasury Bills, delivering near-zero duration risk, virtually no principal drawdown, and monthly yields that closely track the Federal Funds rate—plus state income tax exemption on Treasury interest for US residents.',
    thesisEs:
      'SGOV invierte en Letras del Tesoro de EE.UU. de 0 a 3 meses, ofreciendo riesgo de duración prácticamente nulo, estabilidad de capital y rendimiento mensual ligado a la tasa de la Reserva Federal.',
    roleEn: 'Cash equivalent / T-Bill parking vehicle and emergency-fund yield sleeve.',
    roleEs: 'Equivalente a efectivo en Letras del Tesoro para liquidez con rendimiento.',
    risksEn: 'Reinvestment risk when the Federal Reserve cuts short-term interest rates.',
    risksEs: 'Riesgo de reinversión cuando la Reserva Federal recorta las tasas de corto plazo.',
  },
  GLD: {
    issuer: 'State Street (SPDR)',
    expenseRatio: '0.40%',
    indexTracked: 'LBMA Gold Price (Physical Bullion)',
    payoutFreqEn: 'None (Commodity)',
    payoutFreqEs: 'Sin dividendo (Materia prima)',
    peers: ['TLT', 'VTI', 'VNQ'],
    thesisEn:
      'GLD is backed by allocated physical gold bullion stored in London vaults. Because gold exhibits near-zero long-term correlation with US stocks and bonds, allocating 5%–15% to GLD in All-Weather or Permanent Portfolios historically reduces portfolio drawdowns during inflationary or geopolitical shocks.',
    thesisEs:
      'GLD está respaldado por oro físico en bóvedas. Gracias a su correlación históricamente baja con acciones y bonos, asignar entre 5% y 15% a GLD reduce el drawdown en episodios inflacionarios o geopolíticos.',
    roleEn: 'Non-correlated monetary/inflation hedge and crisis diversifier.',
    roleEs: 'Cobertura descorrelacionada contra inflación, devaluación monetaria y crisis.',
    risksEn: 'Generates zero cash flow/dividends, can endure decade-long flat periods, and carries a 0.40% TER.',
    risksEs: 'No produce dividendos ni flujos de caja, puede pasar años lateral y cobra 0.40% anual.',
  },
  VNQ: {
    issuer: 'Vanguard',
    expenseRatio: '0.13%',
    indexTracked: 'MSCI US Investable Market Real Estate 25/50 Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['SCHD', 'VYM', 'VTI'],
    thesisEn:
      'VNQ offers liquid exposure to over 150 US Real Estate Investment Trusts (REITs) spanning data centers, cell towers, industrial logistics warehouses, apartments, and retail properties. Because REITs must distribute at least 90% of taxable income, VNQ delivers high income and real-asset inflation sensitivity.',
    thesisEs:
      'VNQ brinda exposición líquida a más de 150 REITs estadounidenses (centros de datos, logística, torres, residencial). Al estar obligados a distribuir al menos el 90% de sus beneficios, aporta ingresos y exposición inmobiliaria.',
    roleEn: 'Public real estate income and real-asset inflation diversifier.',
    roleEs: 'Diversificador de bienes raíces líquidos e ingresos por rentas.',
    risksEn: 'High sensitivity to rising mortgage/interest rates and severe drawdowns during credit crunches (2008, 2022).',
    risksEs: 'Alta sensibilidad a subidas de tasas hipotecarias y caídas fuertes en crisis de crédito.',
  },
  XLK: {
    issuer: 'State Street (SPDR)',
    expenseRatio: '0.09%',
    indexTracked: 'Technology Select Sector Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['VGT', 'QQQ', 'VOO'],
    thesisEn:
      'XLK isolates the Information Technology sector of the S&P 500—anchored by semiconductor, cloud software, and hardware leaders—at a razor-thin 0.09% fee and over 27 years of history since 1999.',
    thesisEs:
      'XLK aísla el sector de Tecnología de la Información del S&P 500 (semiconductores, nube y hardware) con una comisión de solo 0.09% y más de 27 años de historia desde 1999.',
    roleEn: 'Concentrated US large-cap technology sector growth tilt.',
    roleEs: 'Exposición concentrada al sector tecnológico de gran capitalización EE.UU.',
    risksEn: 'Extreme top-3 stock concentration and steep cyclical tech drawdowns.',
    risksEs: 'Concentración extrema en las 3 mayores tecnológicas y fuertes caídas cíclicas.',
  },
  VGT: {
    issuer: 'Vanguard',
    expenseRatio: '0.10%',
    indexTracked: 'MSCI US Investable Market Information Technology 25/50',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['XLK', 'QQQ', 'QQQM'],
    thesisEn:
      'VGT holds 300+ US technology companies across large-, mid-, and small-cap tiers, offering broader sub-sector breadth than XLK while maintaining a low 0.10% expense ratio and 22+ years of live history.',
    thesisEs:
      'VGT incluye más de 300 empresas tecnológicas estadounidenses grandes, medianas y pequeñas por 0.10% anual, ofreciendo mayor amplitud sectorial que XLK con más de 22 años de historial.',
    roleEn: 'Broad all-cap US technology sector growth sleeve.',
    roleEs: 'Exposición amplia a todo el espectro de tecnología estadounidense.',
    risksEn: 'Still top-heavy in mega-cap tech leaders and excludes Communication Services names (like Alphabet/Meta).',
    risksEs: 'Sigue muy concentrado en mega-caps y excluye firmas de Comunicación (como Alphabet o Meta).',
  },
  XLV: {
    issuer: 'State Street (SPDR)',
    expenseRatio: '0.09%',
    indexTracked: 'Health Care Select Sector Index',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['SCHD', 'VOO', 'VIG'],
    thesisEn:
      'XLV tracks the Health Care sector of the S&P 500 across pharmaceuticals, biotechnology, medical devices, and managed care. Because medical demand is relatively inelastic during recessions, XLV historically combines strong long-term compounding with noticeably defensive downside characteristics.',
    thesisEs:
      'XLV agrupa al sector Salud del S&P 500 (farmacéuticas, biotecnología, dispositivos médicos). Su demanda inelástica en recesiones le otorga un perfil defensivo sin sacrificar el crecimiento a largo plazo.',
    roleEn: 'Defensive secular-growth sector sleeve for smoothing equity recessions.',
    roleEs: 'Sector defensivo de crecimiento secular para suavizar recesiones bursátiles.',
    risksEn: 'Regulatory/drug-pricing policy headlines and sector-specific concentration risk.',
    risksEs: 'Riesgo regulatorio sobre precios de medicamentos y concentración en un solo sector.',
  },
  AVUV: {
    issuer: 'Avantis Investors',
    expenseRatio: '0.25%',
    indexTracked: 'Systematic US Small Cap Value (Profitability Screen)',
    payoutFreqEn: 'Quarterly',
    payoutFreqEs: 'Trimestral',
    peers: ['VTI', 'SCHD', 'VOO'],
    thesisEn:
      'AVUV systematically targets US small-cap stocks trading at low valuation multiples with high operating profitability—the classic Fama-French size, value, and profitability factor tilt favored by factor-investing communities to diversify mega-cap S&P 500 growth concentration.',
    thesisEs:
      'AVUV selecciona sistemáticamente acciones small-cap value estadounidenses con alta rentabilidad operativa (factores Fama-French de tamaño, valor y calidad), ideal para diversificar la concentración mega-cap del S&P 500.',
    roleEn: 'Systematic Small-Cap Value factor diversifier alongside VOO or VTI.',
    roleEs: 'Diversificador factorial Small-Cap Value junto a un núcleo VOO o VTI.',
    risksEn: 'Higher volatility than large-cap equities and multi-year factor tracking error vs. the S&P 500.',
    risksEs: 'Mayor volatilidad que las large-caps y periodos prolongados con comportamiento distinto al S&P 500.',
  },
};
