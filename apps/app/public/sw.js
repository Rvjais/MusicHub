// Shows notifications sent by the server while MehfilAdda is closed or in the
// background. It stores and intercepts nothing else.
const home = self.registration.scope;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  event.waitUntil(show(event.data ? event.data.json() : {}));
});

/** Lets the caller see "Ringing" instead of "Calling". */
function reportRinging(msg) {
  if (!msg.ack_url || !msg.ack_key) return Promise.resolve();
  return fetch(msg.ack_url, {
    method: 'POST',
    headers: { apikey: msg.ack_key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_call: msg.call_id }),
  }).catch(() => {});
}

async function show(msg) {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  // The open page shows its own banner or call screen, except an SOS sent to an
  // event manager and messages marked `always`.
  const covered = msg.audience !== 'manager' && msg.always !== '1';
  if (covered && windows.some((w) => w.visibilityState === 'visible')) {
    if (msg.type === 'call_close') await clear(msg.tag);
    return;
  }

  const options = {
    body: msg.body,
    tag: msg.tag,
    icon: new URL('icon-192.png', home).href,
    badge: new URL('badge.png', home).href,
    data: { url: msg.url },
  };

  if (msg.type === 'call_close' && !msg.missed) {
    // Declined, or answered on another device. Browsers insist that every push
    // shows something, so replace the ringing alert briefly, then clear it.
    await self.registration.showNotification('Call ended', { ...options, body: '', silent: true });
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await clear(msg.tag);
    return;
  }

  const isCall = msg.type === 'call';
  await self.registration.showNotification(msg.title || 'MehfilAdda', {
    ...options,
    renotify: Boolean(msg.tag),
    requireInteraction: isCall || msg.type === 'sos_alert',
    vibrate: isCall
      ? [800, 500, 800, 500, 800, 500, 800]
      : msg.type === 'sos_alert'
        ? [350, 200, 350, 200, 500]
        : [200, 100, 200],
  });
  if (isCall) await reportRinging(msg);
}

async function clear(tag) {
  for (const n of await self.registration.getNotifications({ tag })) n.close();
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find((w) => w.url.startsWith(home));
      if (open) {
        await open.focus();
        open.postMessage({ type: 'open', url });
      } else {
        await self.clients.openWindow(new URL(url.replace(/^\//, ''), home).href);
      }
    })()
  );
});
