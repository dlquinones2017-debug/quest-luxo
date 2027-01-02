// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

// https://astro.build/config
export default defineConfig({
  adapter: node({
    mode: "standalone",
  }),
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "form-action 'self'",
        "img-src 'self' data: blob: https://stcdn.leadconnectorhq.com https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com https://assets.apollo.io",
        "font-src 'self'",
        "frame-src 'self' https://link.watchtradingsoftware.com",
        "child-src 'self' https://link.watchtradingsoftware.com",
        "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://www.googletagmanager.com https://assets.apollo.io https://aplo-evnt.com https://d-code.liadm.com",
      ],
      scriptDirective: {
        resources: [
          "'self'",
          "'unsafe-inline'",
          "https://link.watchtradingsoftware.com",
          "https://www.googletagmanager.com",
          "https://assets.apollo.io",
          "https://d-code.liadm.com",
        ],
      },
      styleDirective: {
        resources: ["'self'", "'unsafe-inline'"],
      },
    },
  },
  site:
    process.env.SITE_URL ??
    "https://quest-luxo-production.onrender.com",
  redirects: {
    "/complications/tourbillon": { destination: "/#collections", status: 301 },
    "/collections/franck-muller/vanguard-tourbillon": { destination: "/collections/franck-muller/vanguard", status: 301 },
    "/collections/franck-muller/vanguard-tourbillon/v-45-t-br-tt": { destination: "/collections/franck-muller/vanguard/v-45-t-br-tt", status: 301 },
    "/private-sourcing": "/begin-your-quest/",
    "/services": "/#services",
    "/market-insights": "/#collections",
  },
});
