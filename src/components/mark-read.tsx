"use client";

import { useEffect } from "react";

export function MarkRead() {
  useEffect(() => {
    void fetch("/api/notifications/read", { method: "POST" });
  }, []);
  return null;
}
