import "server-only";

import type { NextRequest } from "next/server";
import { isTrustedSiteOrigin } from "@/lib/admin/trusted-site-origin";

export function isSameSiteRequest(request: NextRequest): boolean {
  return isTrustedSiteOrigin(request.headers.get("origin"), {
    nodeEnv: process.env.NODE_ENV,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
    vercel: process.env.VERCEL,
    vercelUrl: process.env.VERCEL_URL,
    vercelBranchUrl: process.env.VERCEL_BRANCH_URL,
    vercelProjectProductionUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  });
}
