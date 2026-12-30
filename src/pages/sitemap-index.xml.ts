import type { APIRoute } from "astro";

export const prerender = false;

// Search consoles and crawlers still request the Astro sitemap-index URL.
// This site publishes a single urlset at /sitemap.xml.
export const GET: APIRoute = ({ redirect }) => redirect("/sitemap.xml", 301);
