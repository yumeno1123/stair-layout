/**
 * 階段墨出しサポート - サービスワーカー (sw.js)
 * 概要: オフライン（電波の届かない現場）でもアプリを起動・利用可能にするキャッシュ制御
 */

const CACHE_NAME = 'stair-layout-v1.8';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './js/calculator.js',
    './js/store.js',
    './js/ui-table.js',
    './js/ui-diagram.js',
    './js/share.js',
    './js/allocator.js',
    './js/ui-allocator.js',
    './manifest.json',
    './icon.svg',
    './icon-512.jpg'
];

// インストール時に必要なファイルをキャッシュ
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('[Service Worker] ファイルをキャッシュ中...');
            return cache.addAll(ASSETS_TO_CACHE);
        }).then(() => self.skipWaiting())
    );
});

// 有効化時に古いキャッシュを削除
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keyList) => {
            return Promise.all(
                keyList.map((key) => {
                    if (key !== CACHE_NAME) {
                        console.log('[Service Worker] 古いキャッシュを削除:', key);
                        return caches.delete(key);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// リクエスト発生時：ネットワーク優先 (Network First) 戦略
// オンライン時は最新のコードを取得し、オフライン（電波の届かない現場）時のみキャッシュから返します
self.addEventListener('fetch', (event) => {
    // GETリクエスト以外はそのままネットワークへ
    if (event.request.method !== 'GET') return;

    event.respondWith(
        fetch(event.request)
            .then((networkResponse) => {
                // 正常に最新取得できた場合はキャッシュも更新
                if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
                    const responseToCache = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseToCache);
                    });
                }
                return networkResponse;
            })
            .catch(() => {
                // 電波の届かないオフライン時は保存済みのキャッシュを返す
                return caches.match(event.request);
            })
    );
});
