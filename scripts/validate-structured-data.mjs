import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (!specifier.startsWith(".")) throw error;
      for (const suffix of [".ts", "/index.ts"]) {
        try {
          return next(specifier + suffix, context);
        } catch {
          // Try the next TypeScript suffix.
        }
      }
      throw error;
    }
  },
});

const { structuredDataReport, validateStructuredData } = await import("../src/lib/seo/structuredDataContract.ts");
const report = structuredDataReport("https://questluxo.com");
console.log(report);
if (validateStructuredData().some((check) => !check.ok)) process.exit(1);
