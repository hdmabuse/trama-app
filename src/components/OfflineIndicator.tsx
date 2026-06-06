"use client";

import { useState, useEffect } from "react";
import { pendingCount, processQueue } from "@/lib/offlineQueue";

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(true);
  const [pending, setPending] = useState(0);
  const [showDone, setShowDone] = useState(false);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    pendingCount().then(setPending);

    function handleOnline() {
      setIsOnline(true);
      processQueue().then(({ success, failed }) => {
        if (success > 0) {
          setShowDone(true);
          setTimeout(() => setShowDone(false), 3000);
        }
        pendingCount().then(setPending);
      });
    }

    function handleOffline() {
      setIsOnline(false);
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline && pending === 0 && !showDone) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[100]">
      {!isOnline ? (
        <div className="bg-amber-400 text-amber-900 text-center text-xs py-2 font-medium">
          Offline — {pending} mudança{pending !== 1 ? "s" : ""} pendente{pending !== 1 ? "s" : ""}
        </div>
      ) : showDone ? (
        <div className="bg-green-500 text-white text-center text-xs py-2 font-medium">
          Alterações sincronizadas
        </div>
      ) : null}
    </div>
  );
}
