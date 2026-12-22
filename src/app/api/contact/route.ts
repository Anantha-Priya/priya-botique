import { type NextRequest } from "next/server";
import { isSameSiteRequest } from "@/lib/admin/is-same-site-request";
import { consumeContactRateLimit } from "@/lib/contact-rate-limit";
import { insertContactMessage } from "@/lib/contact-database";
import { handleContactPost } from "@/lib/contact-post-handler";
import { readLimitedBody } from "@/lib/contact-request";
import { verifyContactTurnstile } from "@/lib/contact-turnstile";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  return handleContactPost(request, {
    checkOrigin: isSameSiteRequest,
    consumeRateLimit: (req) => consumeContactRateLimit(req.headers),
    readBody: (req) => readLimitedBody(req),
    verifyTurnstile: (token, req) =>
      verifyContactTurnstile({ token, headers: req.headers }),
    saveMessage: (message) =>
      insertContactMessage(
        createAdminClient().from("contact_messages"),
        message,
      ),
  });
}
