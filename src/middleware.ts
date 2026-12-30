import { defineMiddleware } from "astro:middleware";

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, search } = context.url;

  if (pathname === "/begin-your-quest") {
    return context.redirect(`/begin-your-quest/${search}`, 301);
  }

  return next();
});
