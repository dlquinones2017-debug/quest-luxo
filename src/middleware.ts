import { defineMiddleware } from "astro:middleware";

const queryIndexPaths = new Set(["/begin-your-quest/", "/contact", "/contact/"]);

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, search } = context.url;

  if (pathname === "/begin-your-quest") {
    return context.redirect(`/begin-your-quest/${search}`, 301);
  }

  const response = await next();

  if (search && queryIndexPaths.has(pathname)) {
    response.headers.set("X-Robots-Tag", "noindex, follow");
  }

  if (pathname === "/llms.txt") {
    response.headers.set("Content-Type", "text/plain; charset=utf-8");
  }

  return response;
});
