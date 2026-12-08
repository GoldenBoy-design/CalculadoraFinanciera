import type { APIRoute } from 'astro';
import { loadEtfIndexServer } from '../lib/etfServer';

const STATIC_BASE_PATHS = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/tools/backtest/', priority: '0.95', changefreq: 'weekly' },
  { path: '/tools/lump-sum-vs-dca/', priority: '0.95', changefreq: 'weekly' },
  { path: '/calculators/drip/', priority: '0.9', changefreq: 'monthly' },
  { path: '/tools/montecarlo/', priority: '0.9', changefreq: 'monthly' },
  { path: '/calculators/fee-drag/', priority: '0.85', changefreq: 'monthly' },
  { path: '/calculators/coast-fire/', priority: '0.85', changefreq: 'monthly' },
  { path: '/etf/', priority: '0.9', changefreq: 'weekly' },
  { path: '/about/', priority: '0.7', changefreq: 'monthly' },
  { path: '/privacy/', priority: '0.5', changefreq: 'yearly' },
];

export const GET: APIRoute = ({ site }) => {
  const origin = (site?.toString() || 'https://finlab-tools.pages.dev').replace(/\/$/, '');
  const index = loadEtfIndexServer();
  const lastmod = index.updatedAt || new Date().toISOString().slice(0, 10);

  const allEntries = [
    ...STATIC_BASE_PATHS,
    ...index.tickers.map((t) => ({
      path: `/etf/${t.symbol.toLowerCase()}/`,
      priority: '0.8',
      changefreq: 'weekly',
    })),
  ];

  const urlNodes: string[] = [];

  for (const entry of allEntries) {
    const enUrl = entry.path === '/' ? `${origin}/` : `${origin}${entry.path}`;
    const esUrl = entry.path === '/' ? `${origin}/es/` : `${origin}/es${entry.path}`;

    const alternateLinks = [
      `    <xhtml:link rel="alternate" hreflang="en" href="${enUrl}" />`,
      `    <xhtml:link rel="alternate" hreflang="es" href="${esUrl}" />`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${enUrl}" />`,
    ].join('\n');

    urlNodes.push(
      [
        '  <url>',
        `    <loc>${enUrl}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority}</priority>`,
        alternateLinks,
        '  </url>',
      ].join('\n'),
    );

    urlNodes.push(
      [
        '  <url>',
        `    <loc>${esUrl}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority}</priority>`,
        alternateLinks,
        '  </url>',
      ].join('\n'),
    );
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urlNodes,
    '</urlset>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
