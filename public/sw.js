/* NLCF Worship Ministry — PWA service worker: web push + notification clicks */

self.addEventListener("push", (event) => {
  let data = {
    title: "NLCF Worship Ministry",
    body: "",
    link: "/dashboard",
  };
  try {
    data = { ...data, ...event.data.json() };
  } catch {
    data.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: data.link || "nlcf",
      data: { link: data.link || "/dashboard" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || "/dashboard";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) {
          if ("navigate" in client) client.navigate(link);
          return client.focus();
        }
      }
      return clients.openWindow(link);
    })
  );
});

// Keep the worker alive for push delivery
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
