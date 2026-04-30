"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const EVENT_ROUTE_SUFFIXES = ["", "/webhooks", "/leads", "/scanner", "/members", "/settings"];

export function WorkspacePrefetch({ eventSlug }: { eventSlug: string }) {
  const router = useRouter();

  useEffect(() => {
    for (const suffix of EVENT_ROUTE_SUFFIXES) {
      router.prefetch(`/events/${eventSlug}${suffix}`);
    }
  }, [eventSlug, router]);

  return null;
}
