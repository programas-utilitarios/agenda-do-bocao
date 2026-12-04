// Substitui o modo offline do app antigo (GitHub Pages).
// Quando o app antigo instalado procura atualização, recebe este arquivo: ele apaga
// a cópia offline, se desliga e recarrega a tela, que passa a mostrar o aviso de
// novo endereço. Os agendamentos guardados no aparelho NÃO são apagados.
self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.map((k) => caches.delete(k)))
      await self.registration.unregister()
      const clients = await self.clients.matchAll({ type: 'window' })
      clients.forEach((c) => c.navigate(c.url))
    })(),
  )
})
