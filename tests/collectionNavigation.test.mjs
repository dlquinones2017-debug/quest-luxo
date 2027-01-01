import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));
const execFileAsync = promisify(execFile);
const packageJson = JSON.parse(
  await readFile(join(repositoryRoot, "package.json"), "utf8")
);

const brandSlugs = [
  "rolex",
  "patek-philippe",
  "audemars-piguet",
  "richard-mille",
  "vacheron-constantin",
  "fp-journe",
  "hublot",
  "cartier",
  "omega",
  "tudor",
  "panerai",
  "breitling",
  "iwc",
  "blancpain",
  "jaeger-lecoultre",
  "ulysse-nardin",
  "franck-muller",
  "bell-and-ross",
  "a-lange-and-sohne",
  "breguet",
  "girard-perregaux",
  "zenith",
  "tag-heuer",
];

const getAvailablePort = () =>
  new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close((error) => {
        if (error) reject(error);
        else resolve(address.port);
      });
    });
  });

const waitForServer = async (url, attempts = 50) => {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw lastError ?? new Error(`Server did not become ready at ${url}`);
};

const escapeRegExp = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const assertMetadata = (html, route) => {
  for (const contract of [
    /<meta name="description" content="[^"]+"/,
    /<link rel="canonical" href="https?:\/\/[^"]+"/,
    /<meta property="og:title" content="[^"]+"/,
    /<meta property="og:description" content="[^"]+"/,
    /<meta property="og:url" content="https?:\/\/[^"]+"/,
    /<meta property="og:image" content="https?:\/\/[^"]+"/,
    /<meta name="twitter:image" content="https?:\/\/[^"]+"/,
  ]) {
    assert.match(html, contract, `${route} metadata contract`);
  }
};

test("collection routes are registry-driven and inherit one shared implementation", async () => {
  const collectionRoute = await readFile(
    join(
      repositoryRoot,
      "src",
      "pages",
      "collections",
      "[brand]",
      "[collection]",
      "index.astro"
    ),
    "utf8"
  );
  const referenceRoute = await readFile(
    join(
      repositoryRoot,
      "src",
      "pages",
      "collections",
      "[brand]",
      "[collection]",
      "[reference].astro"
    ),
    "utf8"
  );
  const sharedExperience = await readFile(
    join(repositoryRoot, "src", "components", "CollectionExperience.astro"),
    "utf8"
  );
  const routeHelpers = await readFile(
    join(repositoryRoot, "src", "lib", "routes", "collectionRoutes.ts"),
    "utf8"
  );

  assert.match(collectionRoute, /collectionRegistry\.map/);
  assert.match(collectionRoute, /<CollectionExperience collection=\{collection\}/);
  assert.match(referenceRoute, /collectionRegistry\.flatMap/);
  assert.match(referenceRoute, /referenceRouteParam\(asset\.reference\)/);
  assert.match(sharedExperience, /data-collection-experience/);
  assert.match(sharedExperience, /QuestLuxoDirectoryToolbar/);
  assert.match(sharedExperience, /QuestLuxoReferenceGrid/);
  assert.match(routeHelpers, /toLowerCase\(\)/);
});

test("production navigation resolves every collection, reference, brand, and lead route", async (t) => {
  assert.equal(
    packageJson.scripts["start:production"],
    "node --experimental-strip-types scripts/start-production.mjs"
  );

  await execFileAsync(
    process.execPath,
    [join(repositoryRoot, "node_modules", "astro", "bin", "astro.mjs"), "build"],
    {
      cwd: repositoryRoot,
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
    }
  );

  const port = await getAvailablePort();
  const serverEntry = join(repositoryRoot, "dist", "server", "entry.mjs");
  const child = spawn(
    process.execPath,
    [serverEntry],
    {
      cwd: repositoryRoot,
      stdio: "ignore",
      windowsHide: true,
      env: {
        ...process.env,
        HOST: "127.0.0.1",
        PORT: String(port),
      },
    }
  );

  t.after(() => {
    if (!child.killed) child.kill();
  });

  const origin = `http://127.0.0.1:${port}`;
  await waitForServer(origin);
  const renderedPages = new Map();
  const discoveredRoutes = new Set(["/"]);

  for (const brandSlug of brandSlugs) {
    const brandRoute = `/collections/${brandSlug}`;
    const brandResponse = await fetch(`${origin}${brandRoute}`);
    const brandHtml = await brandResponse.text();
    renderedPages.set(brandRoute, brandHtml);
    discoveredRoutes.add(brandRoute);
    assert.equal(brandResponse.status, 200, brandRoute);
    assertMetadata(brandHtml, brandRoute);
    const schemas = Array.from(
      brandHtml.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
      match => JSON.parse(match[1])
    );
    const crumbs = schemas.find(schema => schema["@type"] === "BreadcrumbList");
    assert.ok(crumbs, brandRoute);
    assert.deepEqual(crumbs.itemListElement.map(item => new URL(item.item).pathname), ["/", "/collections", brandRoute]);
    assert.deepEqual(crumbs.itemListElement.map(item => item.position), [1, 2, 3]);
    assert.match(brandHtml, /<nav[^>]*aria-label="Breadcrumb"/);
    const expectedBrand = crumbs.itemListElement[2].name;
    const sourcingLink = Array.from(brandHtml.matchAll(/href="([^"]+)"/g))
      .map(match => new URL(match[1].replaceAll("&amp;", "&"), origin))
      .find(link => link.pathname === "/begin-your-quest/" && link.searchParams.get("brand") === expectedBrand);
    assert.equal(sourcingLink?.searchParams.get("intent"), "request-this-watch", brandRoute);

    const collectionLinks = [
      ...brandHtml.matchAll(
        new RegExp(`href="(${escapeRegExp(brandRoute)}/[^"]+)"`, "g")
      ),
    ].map((match) => match[1]);
    if (!collectionLinks.length) continue;

    for (const collectionRoute of new Set(collectionLinks)) {
      const collectionResponse = await fetch(`${origin}${collectionRoute}`);
      const collectionHtml = await collectionResponse.text();
      renderedPages.set(collectionRoute, collectionHtml);
      discoveredRoutes.add(collectionRoute);
      assert.equal(collectionResponse.status, 200, collectionRoute);

      const referenceLinks = [
        ...collectionHtml.matchAll(
          new RegExp(`href="(${escapeRegExp(collectionRoute)}/[^"]+)"`, "g")
        ),
      ].map((match) => match[1]);
      if (!referenceLinks.length) continue;

      for (const referenceRoute of new Set(referenceLinks)) {
        assert.equal(
          referenceRoute,
          referenceRoute.toLowerCase(),
          `${referenceRoute} is canonical lowercase`
        );
        const referenceResponse = await fetch(`${origin}${referenceRoute}`);
        const referenceHtml = await referenceResponse.text();
        renderedPages.set(referenceRoute, referenceHtml);
        discoveredRoutes.add(referenceRoute);
        assert.equal(referenceResponse.status, 200, referenceRoute);
      }
    }
  }

  const homeResponse = await fetch(origin);
  const homeHtml = await homeResponse.text();
  renderedPages.set("/", homeHtml);
  assertMetadata(homeHtml, "/");
  const homeBrandLinks = [
    ...homeHtml.matchAll(/href="(\/collections\/[^"]+)"/g),
  ].map((match) => match[1]);
  assert.ok(homeBrandLinks.length > 0, "home links to the collections directory");

  for (const route of new Set(homeBrandLinks)) {
    const response = await fetch(`${origin}${route}`);
    assert.equal(response.status, 200, route);
  }

  const placeholderResponse = await fetch(
    `${origin}/images/watch-reference-placeholder.svg`
  );
  assert.equal(placeholderResponse.status, 200);
  assert.match(
    placeholderResponse.headers.get("content-type") ?? "",
    /image\/svg\+xml/
  );

  const contactResponse = await fetch(
    `${origin}/contact?collection=Rolex%20Daytona`,
    { redirect: "manual" }
  );
  assert.equal(contactResponse.status, 301);
  const contactLocation = new URL(contactResponse.headers.get("location") ?? "", origin);
  assert.equal(contactLocation.pathname.replace(/\/$/, ""), "/begin-your-quest");
  assert.equal(contactLocation.searchParams.get("collection"), "Rolex Daytona");

  const privateSourcingResponse = await fetch(`${origin}/private-sourcing`, {
    redirect: "manual",
  });
  assert.ok([301, 302, 307, 308].includes(privateSourcingResponse.status));
  assert.equal(
    new URL(privateSourcingResponse.headers.get("location") ?? "", origin).pathname.replace(/\/$/, ""),
    "/begin-your-quest"
  );

  for (const [legacyRoute, target] of [
    ["/complications/tourbillon", "/#collections"],
    ["/collections/franck-muller/vanguard-tourbillon", "/collections/franck-muller/vanguard"],
    ["/collections/franck-muller/vanguard-tourbillon/v-45-t-br-tt", "/collections/franck-muller/vanguard/v-45-t-br-tt"],
    ["/services", "/#services"],
    ["/market-insights", "/#collections"],
  ]) {
    const response = await fetch(`${origin}${legacyRoute}`, {
      redirect: "manual",
    });
    assert.ok(
      [301, 302, 307, 308].includes(response.status),
      `${legacyRoute} returns a redirect`
    );
    assert.equal(response.headers.get("location"), target, legacyRoute);
  }

  const missingResponse = await fetch(
    `${origin}/collections/not-a-watch-house`
  );
  const missingHtml = await missingResponse.text();
  assert.equal(missingResponse.status, 404);
  assert.match(missingHtml, /ROUTE NOT FOUND/);

  const robotsResponse = await fetch(`${origin}/robots.txt`);
  const robots = await robotsResponse.text();
  assert.equal(robotsResponse.status, 200);
  assert.match(
    robotsResponse.headers.get("content-type") ?? "",
    /text\/plain/
  );
  assert.match(robots, /Disallow: \/api\//);

  const sitemapResponse = await fetch(`${origin}/sitemap.xml`);
  const sitemap = await sitemapResponse.text();
  assert.doesNotMatch(sitemap, /complications\/tourbillon|vanguard-tourbillon/);
  assert.match(sitemap, /collections\/franck-muller\/vanguard\/v-45-t-br-tt/);
  assert.equal(sitemapResponse.status, 200);
  assert.match(
    sitemapResponse.headers.get("content-type") ?? "",
    /application\/xml/
  );
  assert.match(sitemap, /<lastmod>2027-01-01<\/lastmod>/);
  assert.doesNotMatch(sitemap, /photography-credits/);
  assert.doesNotMatch(sitemap, /\/contact</);

  const jsonLd = (html) => Array.from(
    html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
    (match) => JSON.parse(match[1])
  );
  const homeSchemas = jsonLd(homeHtml);
  const homeFaq = homeSchemas.find((schema) => schema["@type"] === "FAQPage");
  const homeOrg = homeSchemas.find((schema) => schema["@type"] === "Organization");
  assert.ok(homeFaq?.mainEntity?.length >= 17);
  assert.equal(homeFaq.mainEntity[0]["@type"], "Question");
  assert.equal(homeFaq.mainEntity[0].acceptedAnswer["@type"], "Answer");
  assert.ok(homeHtml.includes(homeFaq.mainEntity[0].name));
  assert.ok(homeHtml.includes(homeFaq.mainEntity[0].acceptedAnswer.text));
  assert.equal(homeOrg.legalName, "QueLux Enterprises LLC");
  assert.equal(homeOrg.alternateName, "Quest Luxo Luxury Advisory");
  assert.equal(
    homeOrg.description,
    "Quest Luxo (Quest Luxo Luxury Advisory) is a private luxury watch advisory and brokerage operated by QueLux Enterprises LLC, founded by Denzel Quinones in Atlanta, Georgia."
  );
  assert.equal(homeOrg.founder.name, "Denzel Quinones");
  assert.equal(homeOrg.address, undefined);
  assert.equal(JSON.stringify(homeOrg).includes("8735 Dunwoody Place"), false);
  assert.equal(JSON.stringify(homeOrg).includes("PostalAddress"), false);
  assert.equal(homeOrg.email, "info@questluxo.com");
  assert.equal(homeOrg.contactPoint.url.endsWith("/begin-your-quest/"), true);
  for (const profile of [
    "https://www.facebook.com/questluxoluxury/",
    "https://www.instagram.com/quest_luxo/",
    "https://www.linkedin.com/showcase/quest-luxo-luxury-advisory/",
    "https://x.com/QuestLuxo",
    "https://www.threads.com/@quest_luxo",
    "https://www.linkedin.com/company/quest-luxo-enterprises/",
  ]) {
    assert.ok(homeOrg.sameAs.includes(profile), profile);
  }
  assert.equal(homeOrg.telephone, undefined);

  const questResponse = await fetch(`${origin}/begin-your-quest/`);
  const questHtml = await questResponse.text();
  assert.equal(questResponse.status, 200);
  const questCanonical = questHtml.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  const questOgUrl = questHtml.match(/<meta property="og:url" content="([^"]+)"/)?.[1];
  const questOrg = jsonLd(questHtml).find((schema) => schema["@type"] === "Organization");
  const sitemapQuest = [...sitemap.matchAll(/<loc>([^<]*\/begin-your-quest\/?)<\/loc>/g)].map((match) => match[1]);
  assert.ok(questCanonical?.endsWith("/begin-your-quest/"));
  assert.equal(questOgUrl, questCanonical);
  assert.equal(questOrg.contactPoint.url, questCanonical);
  assert.deepEqual(sitemapQuest, [questCanonical]);

  const faqResponse = await fetch(`${origin}/faq`);
  const faqHtml = await faqResponse.text();
  assert.equal(faqResponse.status, 200);
  assert.match(faqHtml, /<h1\b[^>]*\bid="faq-title"[^>]*>Frequently Asked Questions<\/h1>/);
  const faqSchema = jsonLd(faqHtml).find((schema) => schema["@type"] === "FAQPage");
  assert.deepEqual(faqSchema.mainEntity, homeFaq.mainEntity);
  const entityQuestion = faqSchema.mainEntity.find((entry) => entry.name === "What is Quest Luxo?");
  assert.ok(entityQuestion);
  assert.match(faqHtml, /What is Quest Luxo\?/);
  assert.ok(faqHtml.includes(entityQuestion.acceptedAnswer.text));
  assert.match(entityQuestion.acceptedAnswer.text, /QueLux Enterprises LLC/);
  assert.match(entityQuestion.acceptedAnswer.text, /Denzel Quinones/);
  assert.match(entityQuestion.acceptedAnswer.text, /Atlanta, Georgia/);
  assert.match(entityQuestion.acceptedAnswer.text, /nationwide/);

  const aboutResponse = await fetch(`${origin}/about`);
  const aboutHtml = await aboutResponse.text();
  const aboutBody = aboutHtml.split("<body")[1] ?? "";
  const homeBody = homeHtml.split("<body")[1] ?? "";
  assert.match(aboutBody, /Based in Georgia, serving clients nationwide, with a few exceptions\./);
  assert.match(aboutBody, /Quest Luxo \(Quest Luxo Luxury Advisory\)/);
  assert.match(aboutBody, /QueLux Enterprises LLC/);
  assert.match(aboutBody, /Founded by Denzel Quinones in Atlanta, Georgia/);
  assert.match(aboutBody, /luxury watch advisory, sourcing, and brokerage/);
  assert.match(aboutBody, /serves clients nationwide/);
  const aboutPage = jsonLd(aboutHtml).find((schema) => schema["@type"] === "AboutPage");
  assert.equal(aboutPage.mainEntity["@id"], homeOrg["@id"]);
  assert.equal(aboutPage.about["@id"], homeOrg["@id"]);
  assert.ok(aboutPage.url.endsWith("/about"));

  const standardsResponse = await fetch(`${origin}/transaction-standards`);
  const standardsHtml = await standardsResponse.text();
  const standardsBody = standardsHtml.split("<body")[1] ?? "";
  assert.equal(standardsResponse.status, 200);
  assert.match(standardsBody, /mailto:info@questluxo.com/);
  assert.doesNotMatch(standardsBody, /denzel@questluxo\.com/);
  assert.doesNotMatch(standardsBody, /8735 Dunwoody Place/);
  assert.match(homeBody, /Based in Georgia, serving clients nationwide, with a few exceptions\./);
  assert.match(
    homeBody,
    /Quest Luxo Luxury Advisory is the luxury advisory initiative of QueLux Enterprises LLC, founded by Denzel Quinones\. From our base in Atlanta, Georgia, we serve clients nationwide\./
  );
  assert.match(homeHtml, /mailto:info@questluxo.com/);
  assert.doesNotMatch(homeBody, /denzel@questluxo\.com/);
  assert.doesNotMatch(homeBody, /Quelux Enterprises LLC/);
  assert.doesNotMatch(aboutBody, /8735 Dunwoody Place/);
  assert.doesNotMatch(homeBody, /8735 Dunwoody Place/);

  const creditsResponse = await fetch(`${origin}/photography-credits/`);
  const creditsHtml = await creditsResponse.text();
  assert.equal(creditsResponse.status, 200);
  assert.match(creditsHtml, /name="robots" content="noindex,follow"/);
  assert.doesNotMatch(creditsHtml, /drive\.google\.com|Preserved RAW|docs\/|Command Center/i);
  assert.doesNotMatch(sitemap, /drive\.google\.com|Preserved RAW|docs\/|Command Center/i);
  const creditIds = [...creditsHtml.matchAll(/<article id="([^"]*)"/g)].map((match) => match[1]);
  assert.ok(creditIds.length > 20, `expected published credits, found ${creditIds.length}`);
  for (const id of creditIds) assert.match(id, /^credit-[a-z0-9-]+-\d+$/);

  const internalLinks = new Set();
  for (const html of renderedPages.values()) {
    for (const match of html.matchAll(/href="([^"]+)"/g)) {
      const href = match[1].replaceAll("&amp;", "&");
      if (!href.startsWith("/") || href.startsWith("//") || href.startsWith("/#")) {
        continue;
      }
      internalLinks.add(href.split("#")[0]);
    }
  }
  for (const href of internalLinks) {
    const response = await fetch(`${origin}${href}`);
    assert.ok(response.status < 400, `${href} resolves without an error`);
  }

  for (const brokerRoute of [
    "/broker",
    "/broker-console",
    "/broker?key=legacy-access-key",
  ]) {
    const response = await fetch(`${origin}${brokerRoute}`);
    assert.equal(
      response.status,
      200,
      `${brokerRoute} remains an available Broker Console route`
    );
  }
});
