"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { track } from "@/lib/analytics-client";

/**
 * Exit-intent downsell modal (checkout page only). Triggers once per
 * session on mouse-leave toward the top of the viewport (desktop) or on
 * back-button intent (popstate). Offers the $49 DIY Kit.
 */
export default function ExitIntent({ checkId }: { checkId: string | null }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem("nmr_exit_shown")) return;

    function trigger() {
      if (sessionStorage.getItem("nmr_exit_shown")) return;
      sessionStorage.setItem("nmr_exit_shown", "1");
      setShow(true);
      track("exit_intent_shown");
    }

    function onMouseOut(e: MouseEvent) {
      if (e.clientY <= 0 && !e.relatedTarget) trigger();
    }
    function onPopState() {
      trigger();
      history.pushState(null, "", window.location.href);
    }

    history.pushState(null, "", window.location.href);
    document.addEventListener("mouseout", onMouseOut);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("mouseout", onMouseOut);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-pine-950/60 p-5 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl">
        <p className="text-sm font-semibold tracking-wide text-pine-600 uppercase">
          Before you go —
        </p>
        <h2 className="mt-2 font-display text-2xl font-semibold">
          Not ready for the full kit?
        </h2>
        <p className="mt-3 text-ink/70">
          Get the <strong>DIY Kit for $49</strong>: your comp report + our fill-in-the-blank
          letter template + the Send Playbook. No custom letter, no guarantee — but a real head
          start.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Link
            href={checkId ? `/diy?checkId=${checkId}` : "/diy"}
            className="rounded-full bg-pine-700 px-6 py-3.5 text-center font-semibold text-white transition hover:bg-pine-800"
          >
            Get the DIY Kit — $49
          </Link>
          <button
            onClick={() => setShow(false)}
            className="text-sm text-ink/50 underline underline-offset-2"
          >
            No thanks — back to the full kit
          </button>
        </div>
      </div>
    </div>
  );
}
