"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { voterToken } from "@/lib/voter-client";

/**
 * If the browser lost its voter cookie (common in in-app browsers) but still has the
 * localStorage copy, put the cookie back and re-render so "you already voted" shows correctly.
 */
export default function IdentitySync({ hasCookie }: { hasCookie: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (hasCookie) return;
    const token = voterToken();
    if (!token) return;
    fetch("/api/identity", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((r) => r.json())
      .then((d) => d.ok && router.refresh())
      .catch(() => {});
  }, [hasCookie, router]);
  return null;
}
