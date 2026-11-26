/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/12.19.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyAJNaI9fs8k3l4K4EV6duQDO2pnnQPwjww',
  authDomain: 'master-evening-vxctm.firebaseapp.com',
  projectId: 'master-evening-vxctm',
  storageBucket: 'master-evening-vxctm.firebasestorage.app',
  messagingSenderId: '780606071029',
  appId: '1:780606071029:web:22580a4b7c4d8ea49e65bc',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const data = (payload && payload.data) || {};
  const notification = (payload && payload.notification) || {};

  const title = notification.title || data.title || '🕌 Rappel des Heures de Prière';
  const body =
    notification.body ||
    data.body ||
    "C'est bientôt l'heure de la prière. Qu'Allah accepte nos prières.";
  const tag = data.tag || 'prayer-reminder-fcm';
  const targetUrl = data.url || '/#prayers';

  return self.registration.showNotification(title, {
    body,
    tag,
    renotify: true,
    vibrate: [200, 100, 200],
    data: {
      url: targetUrl,
      prayerKey: data.prayerKey || '',
      city: data.city || '',
    },
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification && event.notification.data && event.notification.data.url) ||
    '/#prayers';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            if ('navigate' in client && typeof client.navigate === 'function') {
              client.navigate(targetUrl).catch(() => {});
            }
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      }),
  );
});
