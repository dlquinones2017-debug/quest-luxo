import type { APIRoute } from "astro";

export const prerender = false;

// /contact duplicated /begin-your-quest. A 301 keeps one intake URL.
// The query string is preserved so collection and reference links still work.
export const GET: APIRoute = ({ url, redirect }) =>
  redirect(`/begin-your-quest/${url.search}`, 301);
