"use client";
import { useSearchParams } from "next/navigation";

// Where to go after login: ?next=/somewhere, but only paths on this site (no open redirects).
export function useNextPath(fallback = "/tickets") {
  const next = useSearchParams().get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
