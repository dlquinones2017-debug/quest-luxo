import type { APIRoute } from "astro";
import updatesHtml from "../markup/updates.html?raw";
import { updatesPageContentSecurityPolicy } from "../lib/security/contentSecurityPolicy.mjs";

export const prerender = false;

export const GET: APIRoute = () =>
  new Response(updatesHtml, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0",
      "Content-Security-Policy": updatesPageContentSecurityPolicy,
      "X-Robots-Tag": "noindex, follow",
    },
  });
