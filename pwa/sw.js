// The build fills in the version and the list of files (pwa/plugin.ts)
const PREFIX = 'trilhei-'
const CACHE = `${PREFIX}__VERSION__`
const FILES = __FILES__

self.addEventListener('install', (event) => {
  const requests = FILES.map((url) => new Request(url, { cache: 'reload' }))
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)))
})

self.addEventListener('activate', (event) => {
  const clear = async () => {
    const names = await caches.keys()
    await Promise.all(
      names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)),
    )
    await self.clients.claim()
  }
  event.waitUntil(clear())
})

self.addEventListener('message', (event) => {
  if (event.data === 'update') self.skipWaiting()
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const open = async () => {
    const [page] = await self.clients.matchAll({ type: 'window' })
    await (page ? page.focus() : self.clients.openWindow('/'))
  }
  event.waitUntil(open())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  const answer = async () => {
    const cache = await caches.open(CACHE)
    const saved = await cache.match(request.mode === 'navigate' ? '/' : request, { ignoreVary: true })
    return saved ?? fetch(request)
  }
  event.respondWith(answer())
})
