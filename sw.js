// 인터넷 없이도 열리게 한 번 받은 파일을 저장(배포할 때 deploy.py가 만듦)
const V = 'comma-1205031610';
const FILES = ["./", "app.js?v=1205031610", "assets/baked/6021_18534.webp", "assets/fonts/PretendardVariable.woff2", "assets/glass/card_6021_19388.webp", "assets/glass/card_6021_19575.webp", "assets/glass/card_6021_19884.webp", "assets/glass/card_6021_20744.webp", "assets/glass/navslot.png", "assets/icon-180.png", "assets/icon-192.png", "assets/icon-512.png", "assets/img/00bd160ff99cb311cfe871ea0f105e10e12b58db.jpg", "assets/img/025e22cff47ad8309c612c10bc7ddfb6b901bc7c.jpg", "assets/img/02806baf707343749af304e0d8d6945fc5bbbab1.jpg", "assets/img/041b48696d23c17a20a256027c982eddd3a1979e.jpg", "assets/img/09f6f77e6b36395c8f935c0931dc7d9f04634d80.webp", "assets/img/102287a745856943bf08d5badde54970a112326b.png", "assets/img/1394aff3c8b77003fb0ad06745356e3a315ef381.jpg", "assets/img/1cb7a4e9c5be41a81d358bcf1343747cd82df29b.jpg", "assets/img/1d34ec155428ef991058e322c0db503c73aca9a5.jpg", "assets/img/30c373fac18ae26c6ecf0353ee417c16d56f4e24.jpg", "assets/img/3434d8862724dfe40cb662328136c60058d9f442.jpg", "assets/img/3a3c7ec61fbef081e21601ccaeca4f656da36e13.png", "assets/img/3ea1be874821158a32eb39bd2577f591b9c5326d.jpg", "assets/img/3f491ddba2f8fe66cda9eb878552c33b1c348968.jpg", "assets/img/48e1db7fff7c3da63d1120f773a0b71baebe6d1a.jpg", "assets/img/4ae6f1b07efc5a6a5f4569f92093e0e65faf1333.webp", "assets/img/4c615529ae6378b152d914aabc42ed473364a7f2.webp", "assets/img/4c6b4ab376c67ad66d47dae96c2ebb4fad0a88be.webp", "assets/img/51f4d265899f2014be5aead44cb22005dc471a7b.jpg", "assets/img/551fc6d999b607820a0980bd3cec49ce00bf3feb.jpg", "assets/img/55e5d5cf44e2b89395aaaa69b755ac19f943c1fa.jpg", "assets/img/5617e2e1b58e5da0a0481e955b503696b43a93f2.jpg", "assets/img/597d507b6624b5189f0ace2dd3fd71274e0d6005.webp", "assets/img/5b4170372d3d983c1ceadfc2b0731af5399938ba.jpg", "assets/img/5e9575c8690e0fc0b86a5c4cd7635d0e10fbb96b.webp", "assets/img/602e94a7c75ca7ec4ff367480097a22a06e01d14.jpg", "assets/img/6335eb284cad1f0b793a19fa9f52380ac58ba6ef.webp", "assets/img/6658ae269307c99093e0bcda2c5cc972d58a8f59.jpg", "assets/img/686bae9879dc904e868aeeaa4aeb0d28e6f5e2fd.jpg", "assets/img/6c9f84df39a26a6c860db6787816fece2b61bbb5.webp", "assets/img/754e1a726c2e049eff65beb6c201f9f08e3b5b5a.jpg", "assets/img/76f98d1037164591cca9c7687dd26c0d7efe9015.webp", "assets/img/7b0eaec017afc2cb42b3c1ccecdfe9e0614c6207.jpg", "assets/img/7bebb45a79b2402b0fbad157d6cfe0831d2182be.png", "assets/img/8b850b285bb3ae7f5e75e763aae521a08738f386.webp", "assets/img/8e99128d6d9ad8583d858e4bbc863ca14364f603.jpg", "assets/img/8f1565307f5f33552d8a8ccd9302604406884e9c.jpg", "assets/img/93222726fa581df7d11471bd3de817625e8827e2.jpg", "assets/img/b2c661f56f38bb56428733d1a924809a4fc22f8d.jpg", "assets/img/b63c43937392badcd412c33b19bf903bd38d2341.jpg", "assets/img/c35d33e83db68007fd23329341ff3f2f640cab8b.jpg", "assets/img/c6e31470d45d100ce1e6a8e28b69521b92b89622.jpg", "assets/img/cb6b86842cbbe30bc286ade43d1223b9cbacba3f.png", "assets/img/d0b6500e0b8d64ad2cdf060e3c262f4b5ae4710a.jpg", "assets/img/d0fea485ad76bc6f27e63f7019f54228c4af42a5.jpg", "assets/img/dfd3f21f254da04a9dfb053497134d09beae0130.jpg", "assets/img/e033cda01e730488cae8821c65980193eeb93a6f.jpg", "assets/img/e053ec8a8b2fdd16004945717bb3523aac50222c.jpg", "assets/img/e0fae7b2b96a8f62226e15f9a4ca0ac36d2cb2e0.jpg", "assets/img/e269b78974d646e3a7fc9222217917f09433bc05.jpg", "assets/img/e5957637fbf26be366ed4e9b2a993ab45f2a3094.png", "assets/img/eadb3c09f76e93b6e42f344bd0c17b56f30ebff7.jpg", "assets/img/ed454daa24d58ac4fea61653e3e301b863fcf49b.jpg", "assets/img/f6953e7289a67411de94f5ed2e00963a8bf39d31.webp", "assets/img/f77fe8dab97a6f7e79c95815cc67892ad30afd57.jpg", "assets/img/fe9423a9eb0e63be95adace8d882690b4bc4d0ff.jpg", "assets/launch_1179x2556.jpg", "assets/launch_1206x2622.jpg", "assets/media/glow.jpg", "assets/media/glow.mp4", "assets/media/icon_body.mp4", "assets/media/icon_body_first.jpg", "assets/media/icon_body_last.jpg", "assets/media/icon_emotion.mp4", "assets/media/icon_emotion_first.jpg", "assets/media/icon_emotion_last.jpg", "assets/media/icon_leisure.mp4", "assets/media/icon_leisure_first.jpg", "assets/media/icon_leisure_last.jpg", "assets/media/icon_relation.mp4", "assets/media/icon_relation_first.jpg", "assets/media/icon_relation_last.jpg", "assets/media/landing_bg.jpg", "assets/media/landing_bg.mp4", "assets/media/pill.jpg", "assets/media/pill.mp4", "data/screens.js?v=1205031610", "fb.js?v=1205031610", "index.html", "manifest.webmanifest", "style.css?v=1205031610"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
function slice(hit, range) {
  return hit.arrayBuffer().then(buf => {
    const m = /bytes=(\d*)-(\d*)/.exec(range) || [], size = buf.byteLength;
    const a = m[1] ? +m[1] : 0, b = m[2] ? Math.min(+m[2], size - 1) : size - 1;
    return new Response(buf.slice(a, b + 1), { status: 206, headers: { 'Content-Type': hit.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
  });
}
async function page(req) {   // 첫 화면: 새 판 먼저, 늦거나 끊기면 저장본
  const c = await caches.open(V);
  try {
    const r = await Promise.race([fetch(req, { cache: 'no-store' }), new Promise((_, no) => setTimeout(() => no(new Error('late')), 3500))]);
    if (r && r.ok && !r.redirected) return r;
    throw new Error('bad');
  } catch (e) {
    return (await c.match('./')) || (await c.match('index.html')) || fetch(req);
  }
}
async function file(req) {
  const c = await caches.open(V);
  let hit = await c.match(req);
  if (!hit) {
    const u = new URL(req.url);
    if (u.search && /[?&]v=/.test(u.search)) {   // 판 번호가 붙은 파일: 새 판이면 받아서 저장
      try { const r = await fetch(req); if (r.ok) { c.put(req, r.clone()); return r; } } catch (e) {}
    }
    hit = await c.match(req, { ignoreSearch: true });
  }
  if (!hit) return fetch(req);
  const range = req.headers.get('range');
  return range ? slice(hit, range) : hit;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((req.mode === 'navigate' ? page(req) : file(req)).catch(() => fetch(req)));
});
