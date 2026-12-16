// OutPick 서비스 워커: 앱 화면은 저장해 두고, 데이터는 항상 새로 받되 인터넷이 안 되면 마지막 데이터를 보여줘요.
const SHELL = "outpick-shell-v11"; // 화면 파일을 고치면 이 숫자를 올려야 휴대폰에 새 화면이 바로 반영돼요
const DATA = "outpick-data-v1";
const SHELL_FILES = ["./", "index.html", "i18n.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", (e) => {
  // cache: "reload" → 브라우저에 남아 있는 옛 파일이 아니라 서버의 새 파일을 받아서 저장해요
  e.waitUntil(
    caches.open(SHELL)
      .then((c) => c.addAll(SHELL_FILES.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== DATA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // 썸네일 등 외부 파일은 그대로

  if (url.pathname.includes("/data/")) {
    // 데이터: 먼저 인터넷에서 새로 받고, 실패하면 저장해 둔 것 (주소의 ?v= 는 무시하고 파일 이름으로 저장)
    const key = url.origin + url.pathname;
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(DATA).then((c) => c.put(key, copy)); }
          return res;
        })
        .catch(() => caches.match(key))
    );
    return;
  }

  // 앱 화면: 저장해 둔 것을 바로 보여주고, 뒤에서 새 버전으로 바꿔 둠
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const net = fetch(e.request)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(SHELL).then((c) => c.put(e.request, copy)); }
          return res;
        })
        .catch(() => cached);
      return cached || net;
    })
  );
});
