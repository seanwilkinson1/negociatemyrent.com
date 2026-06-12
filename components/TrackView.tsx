"use client";

import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics-client";
import type { EventName } from "@/lib/types";

/** Fires a funnel event once on mount. Drop into any page. */
export default function TrackView({
  event,
  payload,
}: {
  event: EventName;
  payload?: Record<string, unknown>;
}) {
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    track(event, payload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
