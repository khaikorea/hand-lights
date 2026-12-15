// 손끝의 빛 - 오프라인 캐시
// 앱 파일은 "네트워크 우선"(업데이트가 바로 반영되도록), 손 추적 라이브러리·모델은 "캐시 우선"(한 번 받으면 오프라인에서도 동작)
const VERSION = "v1";
const SHELL = `shell-${VERSION}`;
// 라이브러리·모델은 주소에 버전이 박혀 있어 따로 보관한다.
// index.html의 tasks-vision 버전이나 모델 주소를 바꾸면 이 이름도 바꿔야 옛 파일(수십 MB)이 지워진다.
const LIBS = "libs-tasks-vision-0.10.14";
const SHELL_FILES = ["./", "./index.html", "./manifest.webmanifest",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png"];
const LIB_HOSTS = ["cdn.jsdelivr.net", "storage.googleapis.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== SHELL && k !== LIBS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (LIB_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(LIBS).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.status === 200) c.put(req, res.clone()).catch(() => {});
      return res;
    }));
    return;
  }

  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req).then((res) => {
      if (res.status === 200) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(async () => (await caches.match(req)) || (req.mode === "navigate" ? caches.match("./index.html") : Response.error())));
  }
});
