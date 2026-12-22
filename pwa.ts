import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/** 빌드가 끝나면 dist 의 모든 파일을 담아 두는 sw.js 를 만든다. 한 번 연 뒤에는 인터넷 없이도 열린다 */
export function offline(): Plugin {
  let out = '';
  return {
    name: 'habit-offline',
    apply: 'build',
    configResolved(c) {
      out = path.resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js' && !f.name.startsWith('.'))
        .map((f) => path.relative(out, path.join(f.parentPath, f.name)).split(path.sep).join('/'))
        .sort();
      const hash = createHash('sha256');
      for (const f of files) hash.update(f).update(readFileSync(path.join(out, f)));
      writeFileSync(path.join(out, 'sw.js'), serviceWorker(`habit-${hash.digest('hex').slice(0, 12)}`, files));
    },
  };
}

const serviceWorker = (cache: string, files: string[]) => `// 생성물: pwa.ts
const CACHE = ${JSON.stringify(cache)};
const FILES = ${JSON.stringify(files)};
// 새 판은 다 받아 두었다가, 앱을 완전히 닫고 다시 열 때 바뀐다(쓰는 도중에 섞이지 않게)
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('habit-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? new URL('index.html', self.registration.scope).href : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(key)).then((hit) => hit || fetch(e.request)));
});
`;
