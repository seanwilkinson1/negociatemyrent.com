import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { isAdmin } from "@/lib/admin-auth";
import { sendServerEvent } from "@/lib/tracking/server";

/** Admin "Send test event" button — fires a real server-side test conversion. */
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { platform } = await req.json().catch(() => ({}));
  if (!["meta", "tiktok", "ga4"].includes(platform)) {
    return NextResponse.json({ error: "platform must be meta|tiktok|ga4" }, { status: 400 });
  }

  const results = await sendServerEvent({
    name: "test_event",
    eventId: `test_${randomUUID()}`,
    email: "test@negotiatemyrent.com",
    testOverride: true,
  });

  const result = results.find((r) => r.platform === platform) ?? results.find((r) => r.platform === "all");
  return NextResponse.json({ result });
}
