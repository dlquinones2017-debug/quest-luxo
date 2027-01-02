/** Host that serves The Collector's Brief form and form_embed.js. */
export const WATCH_TRADING_FORM_ORIGIN = "https://link.watchtradingsoftware.com";

/**
 * form_embed.js probes launcher icons from this CDN when a non-inline layout
 * is used. Allow it on img-src so the embed script is not blocked.
 */
export const GHL_FORM_EMBED_ASSET_ORIGIN = "https://stcdn.leadconnectorhq.com";

const analyticsScriptOrigins = [
  "https://www.googletagmanager.com",
  "https://assets.apollo.io",
  "https://d-code.liadm.com",
];

const analyticsConnectOrigins = [
  "https://www.google-analytics.com",
  "https://*.google-analytics.com",
  "https://analytics.google.com",
  "https://*.analytics.google.com",
  "https://www.googletagmanager.com",
  "https://assets.apollo.io",
  "https://aplo-evnt.com",
  "https://d-code.liadm.com",
];

const analyticsImageOrigins = [
  "https://www.google-analytics.com",
  "https://*.google-analytics.com",
  "https://www.googletagmanager.com",
  "https://assets.apollo.io",
];

const joinDirective = (name, values) => `${name} ${values.join(" ")}`;

/** CSP for /updates.html, which embeds The Collector's Brief iframe. */
export const updatesPageContentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  joinDirective("script-src", ["'self'", WATCH_TRADING_FORM_ORIGIN]),
  joinDirective("style-src", ["'self'", "'unsafe-inline'"]),
  joinDirective("img-src", ["'self'", "data:", GHL_FORM_EMBED_ASSET_ORIGIN]),
  "font-src 'self'",
  joinDirective("frame-src", [WATCH_TRADING_FORM_ORIGIN]),
  joinDirective("child-src", [WATCH_TRADING_FORM_ORIGIN]),
  "connect-src 'self'",
].join("; ");

/**
 * Sitewide CSP. script-src and style-src keep 'unsafe-inline' because existing
 * pages ship inline scripts and styles. The Collector's Brief embed is allowed
 * even if a future Astro page hosts the same iframe.
 */
export const siteContentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  joinDirective("script-src", [
    "'self'",
    "'unsafe-inline'",
    WATCH_TRADING_FORM_ORIGIN,
    ...analyticsScriptOrigins,
  ]),
  joinDirective("style-src", ["'self'", "'unsafe-inline'"]),
  joinDirective("img-src", [
    "'self'",
    "data:",
    "blob:",
    GHL_FORM_EMBED_ASSET_ORIGIN,
    ...analyticsImageOrigins,
  ]),
  "font-src 'self'",
  joinDirective("frame-src", ["'self'", WATCH_TRADING_FORM_ORIGIN]),
  joinDirective("child-src", ["'self'", WATCH_TRADING_FORM_ORIGIN]),
  joinDirective("connect-src", ["'self'", ...analyticsConnectOrigins]),
].join("; ");

export const isUpdatesPagePath = (pathname) =>
  pathname === "/updates.html" || pathname === "/updates";

export const contentSecurityPolicyForPath = (pathname) =>
  isUpdatesPagePath(pathname)
    ? updatesPageContentSecurityPolicy
    : siteContentSecurityPolicy;
