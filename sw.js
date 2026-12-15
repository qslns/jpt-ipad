/* sw.js — JPT 모의·해설 아이패드 셸의 서비스 워커(ipad.py 가 만듦). 판 1fbb1128bcec
   프로그램 파일(이 폴더)만 기기에 저장해서 인터넷이 없어도 열리게 해요.
   책 자료·음원은 앱이 GitHub API 로 받아 IndexedDB 에 따로 저장해요(여기서는 손대지 않음). */
const CACHE = 'jptcbt-shell-1fbb1128bcec';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('jptcbt-shell-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // api.github.com 등 바깥 요청은 그대로 보냄
  const key = req.mode === 'navigate' ? 'index.html' : req;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r && r.ok && r.type === 'basic') c.put(key, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }            // 저장된 것을 먼저(빠르고 오프라인에서도), 새 것은 뒤에서 받아 둠
    const r = await net;
    return r || new Response('인터넷이 없고, 기기에 저장된 프로그램도 없어요. 인터넷에 연결해 한 번 열어 주세요.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  })());
});
