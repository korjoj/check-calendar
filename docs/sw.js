// 한 번 연 뒤에는 인터넷이 없어도 실행되도록 앱 파일을 보관한다.
// 온라인일 때는 항상 새 파일을 먼저 받으므로 앱을 고쳐 올리면 다음 실행 때 반영된다.
const CACHE = 'check-calendar-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const page = await fetch('./', { cache: 'no-cache' });
      if (!page.ok) throw new Error('앱 페이지를 받지 못했습니다');
      const html = await page.clone().text();
      const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
      await cache.addAll([...scripts, 'manifest.json', 'apple-touch-icon.png']);
      await cache.put('./', page);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch (error) {
        const saved = await cache.match(request, { ignoreSearch: true });
        if (saved) return saved;
        throw error;
      }
    })(),
  );
});
