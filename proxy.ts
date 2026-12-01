import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Only host and auth routes carry a Supabase session; players are anonymous.
  matcher: ["/host/:path*", "/auth/:path*"],
};
