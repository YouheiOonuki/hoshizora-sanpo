/**
 * ほしぞらさんぽ - sw.js（Service Worker）
 * キャンプ場や山など電波のない場所でも使えるように、アプリのファイルをブラウザにキャッシュする。
 *
 * - 方針はネットワーク優先: オンラインなら常に最新を取得してキャッシュも更新し、
 *   オフライン（または応答が遅い）ときだけキャッシュを返す。更新のたびに版を上げる必要はない。
 * - yorozu-craft.com の各ツールは同じオリジンでキャッシュ領域を共有するため、
 *   キャッシュ名には必ず "hoshizora-sanpo-" を付け、ほかのツールのキャッシュには触れない。
 * - 広告・アクセス解析など別オリジンへのリクエストは横取りしない。
 */

'use strict';

const CACHE_PREFIX = 'hoshizora-sanpo-';
const CACHE_NAME   = `${CACHE_PREFIX}v10`; // キャッシュする中身の構成を変えたら上げる

/** 初回インストール時に取得しておくファイル（プラネタリウム本体。図鑑は開いたページから順に保存される） */
const PRECACHE_URLS = [
  './',
  './index.html',
  './style.css',
  './astro.js',
  './data.js',
  './catalog.js',
  './text.js',
  './old-sky.js',
  './eclipse.js',
  './main.js',
  './sky-share.js',
  './share-card.js',
  './reset-storage.js',
  './suggest-full.js',
  './manifest.webmanifest',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './pages.css',
  './zukan/',
  './calendar/',
  './about.html',
  // 月の出・月の入り（tsuki/）
  './tsuki/',
  './tsuki/tsuki.css',
  './tsuki/moonrise.js',
  './tsuki/app.js',
  // 英語版（本体と天文カレンダーの一覧。ほかの英語ページは開いたものから保存される）
  './en/',
  './en/manifest.webmanifest',
  './en/calendar/',
  // プライバシーポリシーは yorozu-craft 共通ページに移したのでキャッシュしない
];

/* yorozu-common:begin sw — Service Worker の取り方。正本は youheioonuki.github.io の tools/common/sw-frame.js。この begin〜end の間は手で直さない（tools/sync-common.mjs で配る。名前と一覧は枠の外） */
/** この時間ネットワークが応答しなければ、キャッシュがあればそちらを返す */
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)   // 自分のキャッシュだけ掃除する
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // 同じオリジンでも、ほかのツールのファイルには手を出さない
  if (!url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;

  const fromNetwork = fetch(request);
  event.waitUntil(
    fromNetwork
      .then((response) => {
        if (!response.ok || response.redirected) return undefined;
        const copy = response.clone();
        return caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      })
      .catch(() => undefined),
  );
  event.respondWith(networkFirst(request, fromNetwork));
});

async function networkFirst(request, fromNetwork) {
  try {
    const response = await Promise.race([fromNetwork, delay(NETWORK_TIMEOUT_MS)]);
    if (response) return response;
  } catch {
    // オフライン: 下でキャッシュを探す
  }
  const cache = await caches.open(CACHE_NAME);
  if (request.mode !== 'navigate') return (await cache.match(request)) || fromNetwork;
  // ページ遷移はクエリを無視して探し、無ければ本体を返す。英語のページ（./en/ の下）は、英語の本体を取ってあればそちら
  const inEn = new URL(request.url).pathname.startsWith(new URL('./en/', self.registration.scope).pathname);
  const cached = (await cache.match(request, { ignoreSearch: true }))
    || (inEn && await cache.match('./en/'))
    || await cache.match('./');
  return cached || fromNetwork;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms, null));
}
/* yorozu-common:end */
