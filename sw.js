const CACHE_NAME = 'martin-ict-hub-v2';

const FILES_TO_CACHE = [
    './',
    './index.html',
    './manifest.json',
    './app-icon.svg'
];

// INSTALL
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(FILES_TO_CACHE))
    );

    self.skipWaiting();
});

// ACTIVATE
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        )
    );

    self.clients.claim();
});

// CACHE AND OFFLINE SUPPORT
self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;

    const url = new URL(event.request.url);

    if (url.origin !== self.location.origin) return;

    event.respondWith(
        fetch(event.request)
            .then(response => {
                if (response.ok) {
                    const copy = response.clone();

                    caches.open(CACHE_NAME)
                        .then(cache =>
                            cache.put(event.request, copy)
                        );
                }

                return response;
            })
            .catch(() => caches.match(event.request))
    );
});

// RECEIVE PUSH NOTIFICATIONS
self.addEventListener('push', event => {

    let data = {};

    if (event.data) {
        try {
            data = event.data.json();
        } catch (error) {
            data = {
                title: 'MARTIN ICT LEARNING HUB',
                body: event.data.text()
            };
        }
    }

    const title = data.title ||
        'MARTIN ICT LEARNING HUB';

    const options = {
        body: data.body ||
            'You have a new update.',

        icon: './app-icon.svg',

        badge: './app-icon.svg',

        tag: data.tag || 'martin-ict-notification',

        data: {
            url: data.url || './student.html'
        }
    };

    event.waitUntil(
        self.registration.showNotification(
            title,
            options
        )
    );
});

// OPEN THE WEBSITE WHEN A NOTIFICATION IS CLICKED
self.addEventListener('notificationclick', event => {

    event.notification.close();

    const targetUrl = new URL(
        event.notification.data?.url || './student.html',
        self.location.origin
    );

    // Only allow navigation within this website.
    if (targetUrl.origin !== self.location.origin) {
        return;
    }

    event.waitUntil(
        clients.matchAll({
            type: 'window',
            includeUncontrolled: true
        }).then(windowClients => {

            for (const client of windowClients) {

                if (new URL(client.url).origin === self.location.origin) {

                    if ('navigate' in client) {
                        client.navigate(targetUrl.href);
                    }

                    return client.focus();
                }
            }

            return clients.openWindow(targetUrl.href);
        })
    );
});