// Prueba de avisos. No guarda archivos en cache, a proposito.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// Anota cada llegada con su hora, para verla despues en la pagina.
function anotar(titulo) {
  return new Promise(listo => {
    const r = indexedDB.open('prueba-avisos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('llegadas', { autoIncrement: true });
    r.onerror = () => listo();
    r.onsuccess = () => {
      const t = r.result.transaction('llegadas', 'readwrite');
      t.objectStore('llegadas').add({ titulo, hora: Date.now() });
      t.oncomplete = t.onerror = () => { r.result.close(); listo(); };
    };
  });
}

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (x) {}
  const n = d.notification || d.data || {};
  const titulo = n.title || 'Prueba de avisos';
  // Mostrarlo va primero: el iPhone castiga el aviso que llega y no se muestra.
  e.waitUntil(
    self.registration.showNotification(titulo, { body: n.body || 'Llegó un aviso.', icon: './icono.png' })
      .then(() => anotar(titulo))
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then(cs => cs.forEach(c => c.postMessage('llego')))
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then(cs => {
      const c = cs.find(x => x.url.startsWith(self.registration.scope));
      return c ? c.focus() : self.clients.openWindow('./index.html');
    }));
});
