// IMPORTANT: Bump CACHE_VERSION on every release/deploy (e.g. "obulou-v4" -> "obulou-v5")
// so visitors install the new service worker, refresh precached core files, and delete old caches.
const CACHE_VERSION = "obulou-v5";
const CACHE_NAME = CACHE_VERSION;

const CORE_ASSETS = [
  "/",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/pwa-192.png",
  "/pwa-512.png",
  "/pwa-maskable-512.png",
  "/apple-touch-icon.png",
  "/register-sw.js",
];

const KNOWN_ROUTES = [
  "/",
  "/rel-me-checker",
  "/totp",
  "/mutaqr",
  "/llm-model-inspector",
  "/extrachivo",
];

const CACHEABLE_CROSS_ORIGIN = ["fonts.googleapis.com", "fonts.gstatic.com"];
const SKIP_PATHS = new Set(["/sw.js", "/asset-manifest.json", "/nginx-health", "/api"]);
const DEV_PATH_PREFIXES = ["/sockjs-node", "/ws"];

const OFFLINE_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light dark" />
    <title>Offline | Tools</title>
    <style>
      /* Keep in step with --ui-scale in src/index.css. */
      html { font-size: 125%; }
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #fafafa;
        color: #09090b;
        padding: 1.5rem;
        box-sizing: border-box;
      }
      @media (prefers-color-scheme: dark) {
        body { background: #09090b; color: #f4f4f5; }
        p { color: #a1a1aa; }
        button { background: #f4f4f5; color: #09090b; }
      }
      main { max-width: 26.25rem; text-align: center; }
      h1 { font-size: 1.5rem; margin: 0 0 0.5rem; }
      p { color: #52525b; margin: 0 0 1.25rem; line-height: 1.5; }
      button {
        border: 0;
        border-radius: 0.375rem;
        padding: 0.625rem 1.125rem;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
        background: #09090b;
        color: #fafafa;
      }
    </style>
  </head>
  <body>
    <main>
      <h1>You are offline</h1>
      <p>This page could not be loaded right now. Check your connection and try again.</p>
      <button type="button" onclick="window.location.reload()">Try again</button>
    </main>
  </body>
</html>`;

function shouldCacheResponse(response, allowOpaque = false) {
  if (!response) return false;
  if (response.status === 206) return false;
  const cacheControl = (response.headers.get("cache-control") || "").toLowerCase();
  if (cacheControl.includes("no-store")) return false;
  return response.ok || (allowOpaque && response.type === "opaque");
}

function normaliseRoutePath(pathname) {
  return pathname.replace(/\/+$/, "") || "/";
}

async function precacheCore(cache) {
  const requests = CORE_ASSETS.map((url) => new Request(url, { cache: "reload" }));
  await cache.addAll(requests);
}

async function precacheBuildAssets(cache) {
  try {
    const res = await fetch("/asset-manifest.json", { cache: "no-store" });
    if (!res.ok) return;
    const manifest = await res.json();
    const files = Object.values(manifest.files || {});
    const urls = [...new Set(files)].filter(
      (u) => typeof u === "string" && /\.(js|css)$/i.test(u)
    );

    await Promise.all(
      urls.map(async (rawUrl) => {
        try {
          const assetUrl = new URL(rawUrl, self.location.origin);
          if (assetUrl.origin !== self.location.origin) return;
          const req = new Request(assetUrl.href, { cache: "reload" });
          const assetRes = await fetch(req);
          if (shouldCacheResponse(assetRes, false)) {
            await cache.put(assetUrl.href, assetRes);
          }
        } catch (_) {
          // Ignore individual chunk failures so install still completes.
        }
      })
    );
  } catch (_) {
    // Missing asset-manifest.json (for example, on the dev server) should not block installation.
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        await precacheCore(cache);
        await precacheBuildAssets(cache);
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function networkFirstNavigation(request) {
  const url = new URL(request.url);
  const routePath = normaliseRoutePath(url.pathname);
  const cache = await caches.open(CACHE_NAME);

  try {
    const fresh = await fetch(request.url, {
      cache: "no-cache",
      credentials: "same-origin",
    });

    if (fresh.redirected) {
      return Response.redirect(fresh.url, 302);
    }

    if (shouldCacheResponse(fresh, false)) {
      const contentType = (fresh.headers.get("content-type") || "").toLowerCase();
      if (contentType.includes("text/html") && KNOWN_ROUTES.includes(routePath)) {
        try {
          await cache.put(routePath, fresh.clone());
        } catch (_) {}
      }
    }

    return fresh;
  } catch (_) {
    const cachedRoute = await cache.match(routePath);
    if (cachedRoute) return cachedRoute;

    const cachedShell = await cache.match("/");
    if (cachedShell) return cachedShell;

    return new Response(OFFLINE_HTML, {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
}

async function networkFirstAsset(request, { revalidate = true, allowOpaque = false } = {}) {
  const cache = await caches.open(CACHE_NAME);

  try {
    const fresh = revalidate
      ? await fetch(request.url, {
          cache: "no-cache",
          credentials: request.credentials,
        })
      : await fetch(request);

    if (shouldCacheResponse(fresh, allowOpaque)) {
      try {
        await cache.put(request, fresh.clone());
      } catch (_) {}
    }

    return fresh;
  } catch (_) {
    const cached = await cache.match(request);
    if (cached) return cached;

    return new Response("Offline", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (request.headers.has("range")) return;

  const url = new URL(request.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith("/api/") || SKIP_PATHS.has(url.pathname)) return;
    if (
      DEV_PATH_PREFIXES.some(
        (prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`)
      )
    ) {
      return;
    }
    if (url.pathname.includes(".hot-update.")) return;

    const isHashedStatic = url.pathname.startsWith("/static/");
    event.respondWith(
      networkFirstAsset(request, { revalidate: !isHashedStatic, allowOpaque: false })
    );
    return;
  }

  if (CACHEABLE_CROSS_ORIGIN.includes(url.hostname)) {
    event.respondWith(
      networkFirstAsset(request, { revalidate: false, allowOpaque: true })
    );
  }
});
