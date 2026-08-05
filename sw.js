/**
 * 階段墨出しサポート - サービスワーカー (sw.js)
 * 概要: オフライン（電波の届かない現場）でもアプリを起動・利用可能にするキャッシュ制御
 */

const CACHE_NAME = 'stair-layout-v1.7';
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

// リクエスト発生時：キャッシュがあればキャッシュから返し、無ければネットワークへ
self.addEventListener('fetch', (event) => {
    event.respondWith(
        caches.match(event.request).then((response) => {
            // キャッシュに存在する場合はそれを返す
            if (response) {
                return response;
            }
            // キャッシュになければネットワークから取得
            return fetch(event.request).catch(() => {
                // オフライン時のフォールバック処理が必要な場合はここに追加
            });
        })
    );
});
