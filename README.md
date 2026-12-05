# FinLab — Static Quantitative Investment & ETF Backtesting Suite

Fast, zero-backend investment toolkit built with **Astro + React Islands + TypeScript + Tailwind CSS + Apache ECharts + Vitest**.  
English primary (`/`) for US & global investors, with full Spanish localization under `/es` (plus `/Es` redirect support).

## Tools Included

- **Historical ETF Portfolio Backtester** (`/tools/backtest`, `/es/tools/backtest`) — Multi-ETF allocation with split- & dividend-adjusted closes (`adjClose`), monthly DCA, quarterly/annual rebalancing, TWR CAGR, Max Drawdown, Volatility, Sharpe, Sortino, Calmar, and benchmark comparison.
- **DRIP & NAV Erosion Calculator** (`/calculators/drip`, `/es/calculators/drip`) — Share-count dividend compounding normalized to `$100`, tax drag, payout frequencies (`1/4/12`), and negative price growth (NAV erosion) modeling.
- **Monte Carlo Portfolio Simulator** (`/tools/montecarlo`, `/es/tools/montecarlo`) — Up to 10,000 monthly GBM trajectories running off the main thread in a dedicated Web Worker.
- **ETF Fee Drag Calculator** (`/calculators/fee-drag`, `/es/calculators/fee-drag`) — Direct fees + lost compounding comparison between low-cost ETFs and high-fee active funds.
- **Coast FIRE Calculator** (`/calculators/coast-fire`, `/es/calculators/coast-fire`) — Inflation-adjusted retirement planning using the exact Fisher real-return equation.

## Local Development

```bash
npm install
npm run dev          # http://localhost:4321
npm test             # Run Vitest unit & real-data integration tests
npm run check        # Strict Astro + TypeScript checks
npm run build        # Static output in dist/
npm run fetch-tickers # Refresh public/data/ columnar ETF JSONs
```

## Automated Data Updates

`.github/workflows/update-tickers.yml` refreshes `public/data/tickers/*.json` and `public/data/index.json` every Saturday at 06:00 UTC (and supports manual `workflow_dispatch`).
