"use client";

import { useEffect } from "react";

/** Registers the PWA service worker (web push + installability). */
export default function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    // Never register on the print view or in dev tooling previews
    if (window.location.pathname.startsWith("/print")) return;
    navigator.serviceWorker
      .register("/sw.js")
      .catch((err) => console.error("SW registration failed", err));
  }, []);

  return null;
}
