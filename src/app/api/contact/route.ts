import { NextResponse, type NextRequest } from "next/server";
import { isSameSiteRequest } from "@/lib/admin/is-same-site-request";
import { isContactRateLimited } from "@/lib/contact-rate-limit";
import { isHoneypotSubmission, readLimitedBody } from "@/lib/contact-request";
import { insertContactMessage } from "@/lib/contact-database";
import { contactMessageSchema } from "@/lib/contact-validation";
import { createAdminClient } from "@/lib/supabase/admin";

function getRateLimitKey(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const proxyAddress = forwardedFor?.split(",").at(-1)?.trim();
  return request.headers.get("x-real-ip")?.trim() || proxyAddress || "unknown";
}

export async function POST(request: NextRequest) {
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  }

  if (isContactRateLimited(getRateLimitKey(request))) {
    return NextResponse.json({ error: "Too many messages. Please try again later." }, { status: 429 });
  }

  const bodyText = await readLimitedBody(request);
  if (bodyText === null) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(bodyText);
  } catch {
    return NextResponse.json({ error: "Submit a valid message." }, { status: 400 });
  }

  if (isHoneypotSubmission(body)) {
    return NextResponse.json({ received: true }, { status: 202 });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "Submit a valid message." }, { status: 400 });
  }
  const parsed = contactMessageSchema.safeParse(body);
  if (!parsed.success) {
    const errors = Object.fromEntries(
      parsed.error.issues.map((issue) => [String(issue.path[0] ?? "form"), issue.message]),
    );
    const error = parsed.error.issues[0]?.message ?? "Check the form fields and try again.";
    return NextResponse.json({ error, errors }, { status: 400 });
  }

  try {
    const supabase = createAdminClient();
    const { error } = await insertContactMessage(
      supabase.from("contact_messages"),
      parsed.data,
    );
    if (error) throw error;
  } catch {
    console.error("Unable to save a customer contact enquiry.");
    return NextResponse.json(
      { error: "We could not save your message right now. Please try again shortly." },
      { status: 500 },
    );
  }

  return NextResponse.json({ received: true }, { status: 201 });
}
