const CACHE_NAME = "toko-akifah-v4";
const PAGE_CACHE = "toko-akifah-pages-v4";
const OFFLINE_URL = "/offline.html";

const PRECACHE_ASSETS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/images/hero-store.jpg",
  "/images/staples.jpg",
  "/images/drinks.jpg",
  "/images/snacks.jpg",
  "/images/products/smb-001.jpg",
  "/images/products/smb-002.jpg",
  "/images/products/smb-003.jpg",
  "/images/products/smb-004.jpg",
  "/images/products/smb-005.jpg",
  "/images/products/bms-001.jpg",
  "/images/products/bms-002.jpg",
  "/images/products/bms-003.jpg",
  "/images/products/bms-004.jpg",
  "/images/products/bms-005.jpg",
  "/images/products/mnm-001.jpg",
  "/images/products/mnm-002.jpg",
  "/images/products/mnm-003.jpg",
  "/images/products/mnm-004.jpg",
  "/images/products/snk-001.jpg",
  "/images/products/snk-002.jpg",
  "/images/products/snk-003.jpg",
  "/images/products/kpt-001.jpg",
  "/images/products/kpt-002.jpg",
  "/images/products/prw-001.jpg",
  "/images/products/prw-002.jpg",
  "/images/products/kbr-001.jpg",
  "/images/products/kbr-002.jpg",
];

// On install only warm public pages (authenticated pages are warmed sequentially after login)
const PUBLIC_PAGES = ["/", "/login"];

const ALL_APP_PAGES = [
  "/",
  "/login",
  "/pos",
  "/admin",
  "/admin/products",
  "/admin/categories",
  "/admin/purchases",
  "/admin/opname",
  "/admin/transactions",
  "/admin/settings",
];

let isWarming = false;

async function warmPagesSequentially(urls) {
  if (isWarming) return;
  isWarming = true;
  try {
    const cache = await caches.open(PAGE_CACHE);
    for (const url of urls) {
      try {
        const res = await fetch(url, {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (res && res.ok && !res.redirected) {
          await cache.put(url, res);
        }
      } catch {
        // skip pages that fail while offline/unauthenticated
      }
      // Small breather between pages prevents bursting serverless DB connections
      await new Promise((r) => setTimeout(r, 250));
    }
  } finally {
    isWarming = false;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    Promise.all([
      caches
        .open(CACHE_NAME)
        .then((cache) =>
          Promise.allSettled(PRECACHE_ASSETS.map((url) => cache.add(url)))
        ),
      warmPagesSequentially(PUBLIC_PAGES),
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  const allowed = new Set([CACHE_NAME, PAGE_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => !allowed.has(key)).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "WARM_PAGES") {
    const urls = Array.isArray(event.data.urls) ? event.data.urls : ALL_APP_PAGES;
    event.waitUntil(warmPagesSequentially(urls));
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API calls in SW (app uses IndexedDB offline-store for full data sync)
  if (url.pathname.startsWith("/api/")) return;

  // Next.js RSC payloads: network-first, always return a valid Response so Next.js doesn't crash
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(async () => {
          const exact = await caches.match(request);
          if (exact) return exact;
          return new Response("", { status: 504, statusText: "Offline" });
        })
    );
    return;
  }

  // Static assets: cache-first / stale-while-revalidate
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === OFFLINE_URL
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const fetched = fetch(request)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return res;
          })
          .catch(() => cached || new Response("", { status: 504 }));
        return cached || fetched;
      })
    );
    return;
  }

  // Page navigations: ALWAYS match the EXACT requested route first; NEVER hijack to /pos
  if (request.mode === "navigate") {
    const pathnameKey = url.pathname;
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok && !res.redirected) {
            const copy = res.clone();
            caches.open(PAGE_CACHE).then((cache) => cache.put(pathnameKey, copy));
          }
          return res;
        })
        .catch(async () => {
          const exactPage = await caches.match(pathnameKey, {
            ignoreSearch: true,
          });
          if (exactPage) return exactPage;
          const offlineFallback = await caches.match(OFFLINE_URL);
          if (offlineFallback) return offlineFallback;
          return new Response("Offline", { status: 503 });
        })
    );
  }
});
