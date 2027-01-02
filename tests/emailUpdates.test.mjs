import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GHL_FORM_EMBED_ASSET_ORIGIN,
  WATCH_TRADING_FORM_ORIGIN,
  contentSecurityPolicyForPath,
  siteContentSecurityPolicy,
  updatesPageContentSecurityPolicy,
} from '../src/lib/security/contentSecurityPolicy.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const html = readFileSync(new URL('../src/markup/updates.html', import.meta.url), 'utf8');
const updatesRoute = readFileSync(new URL('../src/pages/updates.html.ts', import.meta.url), 'utf8');
const astroConfig = readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8');
const middleware = readFileSync(new URL('../src/middleware.ts', import.meta.url), 'utf8');
const privacy = readFileSync(new URL('../src/pages/privacy.astro', import.meta.url), 'utf8');

const FORM_ID = 'qEKmNVr1Mms27L1sfgfS';
const FORM_SRC = `${WATCH_TRADING_FORM_ORIGIN}/widget/form/${FORM_ID}`;
const EMBED_SCRIPT = `${WATCH_TRADING_FORM_ORIGIN}/js/form_embed.js`;

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', '.astro']);

function walkFiles(directory, files = []) {
  for (const entry of readdirSync(directory)) {
    if (SKIP_DIRS.has(entry)) continue;
    const path = join(directory, entry);
    const stats = statSync(path);
    if (stats.isDirectory()) walkFiles(path, files);
    else files.push(path);
  }
  return files;
}

test('updates page embeds The Collector\'s Brief form and keeps the surrounding copy', () => {
  assert.match(html, /Keep the conversation going/);
  assert.match(html, /Useful guidance\.<br>Delivered by email\./);
  assert.match(html, /Choose the topic you want to hear about: watch sourcing and collecting or selling property/);
  assert.match(html, /<h2>The Collector's Brief<\/h2>/);
  assert.match(html, /Signing up is optional and separate from submitting an inquiry/);
  assert.match(html, /href="\/sms-updates\/">Text updates</);
  assert.match(html, new RegExp(`src="${FORM_SRC}"`));
  assert.match(html, /style="width:100%;height:100%;border:none;border-radius:4px"/);
  assert.match(html, new RegExp(`id="inline-${FORM_ID}"`));
  assert.match(html, /data-layout="\{'id':'INLINE'\}"/);
  assert.match(html, new RegExp(`data-form-id="${FORM_ID}"`));
  assert.match(html, /title="The Collector's Brief"/);
  assert.match(html, /min-height:\s*720px/);
  assert.equal([...html.matchAll(new RegExp(EMBED_SCRIPT.replaceAll('.', '\\.'), 'g'))].length, 1);
  assert.doesNotMatch(html, /<form[\s>]/i);
  assert.doesNotMatch(html, /email-updates\.js/);
});

test('Klaviyo signup code is gone from the repository', () => {
  assert.equal(existsSync(join(root, 'public/email-updates.js')), false);
  const leftovers = [];
  for (const file of walkFiles(root)) {
    if (!/\.(astro|html|js|mjs|ts|css|json|yml|md|txt)$/.test(file)) continue;
    const contents = readFileSync(file, 'utf8');
    if (file.endsWith('tests/emailUpdates.test.mjs')) continue;
    if (/klaviyo|WjLFUt|a\.klaviyo\.com/i.test(contents)) leftovers.push(file.slice(root.length));
  }
  assert.deepEqual(leftovers, []);
  assert.doesNotMatch(privacy, /Klaviyo/i);
  assert.match(privacy, /The Collector's Brief/);
  assert.match(privacy, /Watch Trading Suite/);
});

test('CSP, headers, and Astro config allow the Watch Trading Suite form embed', () => {
  assert.match(updatesPageContentSecurityPolicy, new RegExp(`script-src[^;]*${WATCH_TRADING_FORM_ORIGIN}`));
  assert.match(updatesPageContentSecurityPolicy, new RegExp(`frame-src[^;]*${WATCH_TRADING_FORM_ORIGIN}`));
  assert.match(updatesPageContentSecurityPolicy, new RegExp(`img-src[^;]*${GHL_FORM_EMBED_ASSET_ORIGIN}`));
  assert.doesNotMatch(updatesPageContentSecurityPolicy, /klaviyo/i);
  assert.match(siteContentSecurityPolicy, new RegExp(`script-src[^;]*${WATCH_TRADING_FORM_ORIGIN}`));
  assert.match(siteContentSecurityPolicy, new RegExp(`frame-src[^;]*${WATCH_TRADING_FORM_ORIGIN}`));
  assert.equal(contentSecurityPolicyForPath('/updates.html'), updatesPageContentSecurityPolicy);
  assert.equal(contentSecurityPolicyForPath('/privacy'), siteContentSecurityPolicy);
  assert.match(html, /http-equiv="Content-Security-Policy"/);
  assert.match(html, new RegExp(`script-src 'self' ${WATCH_TRADING_FORM_ORIGIN}`));
  assert.match(html, new RegExp(`frame-src ${WATCH_TRADING_FORM_ORIGIN}`));
  assert.match(astroConfig, /security:\s*\{/);
  assert.match(astroConfig, /frame-src 'self' https:\/\/link\.watchtradingsoftware\.com/);
  assert.match(astroConfig, /https:\/\/link\.watchtradingsoftware\.com/);
  assert.match(astroConfig, /https:\/\/stcdn\.leadconnectorhq\.com/);
  assert.match(middleware, /Content-Security-Policy/);
  assert.match(middleware, /contentSecurityPolicyForPath/);
  assert.match(updatesRoute, /prerender = false/);
  assert.match(updatesRoute, /Content-Security-Policy/);
  assert.match(updatesRoute, /updatesPageContentSecurityPolicy/);
});

test('footer destinations on the updates page stay limited to the existing divisions', () => {
  const capitalLink = '<a href="https://capital.questluxo.com/">Quest Luxo Capital Advisory</a>';
  const footer = html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0] ?? '';
  assert.ok(footer.includes(capitalLink));
  assert.doesNotMatch(html.replace(footer, () => footer.replace(capitalLink, '')), /Capital Advisory|business-purpose financing|financing readiness/);
});
