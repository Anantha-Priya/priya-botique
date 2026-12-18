import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { resolveAdminApiAccess } from "@/lib/admin/admin-api-access";
import { getAdminContext } from "@/lib/admin/get-admin-context";
import { isSameSiteRequest } from "@/lib/admin/is-same-site-request";
import { CONTACT_SUBJECTS } from "@/lib/contact-validation";

const statuses = ["new", "in_progress", "resolved"] as const;
const pageSize = 20;
const updateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(statuses),
});

function json(data: unknown, init?: ResponseInit) {
  const response = NextResponse.json(data, init);
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export async function GET(request: NextRequest) {
  const access = await resolveAdminApiAccess(getAdminContext, (error) => {
    console.error("Unable to verify admin access for customer enquiries.", error);
  });
  if (!access.authorized) {
    return json({ error: access.message }, { status: access.status });
  }
  const admin = access.admin;

  const params = request.nextUrl.searchParams;
  const status = params.get("status") ?? "all";
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  if (status !== "all" && !statuses.includes(status as (typeof statuses)[number])) {
    return json({ error: "Choose a valid enquiry status." }, { status: 400 });
  }

  let query = admin.supabase
    .from("contact_messages")
    .select("id,full_name,email,subject,order_id,message,status,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (status !== "all") query = query.eq("status", status);

  const { data, error, count } = await query;
  if (error) {
    return json({ error: "Unable to load customer enquiries." }, { status: 500 });
  }

  return json({ messages: data ?? [], count: count ?? 0, page, pageSize, subjects: CONTACT_SUBJECTS });
}

export async function PATCH(request: NextRequest) {
  if (!isSameSiteRequest(request)) {
    return json({ error: "Request origin is not allowed." }, { status: 403 });
  }

  const access = await resolveAdminApiAccess(getAdminContext, (error) => {
    console.error("Unable to verify admin access for customer enquiries.", error);
  });
  if (!access.authorized) {
    return json({ error: access.message }, { status: access.status });
  }
  const admin = access.admin;

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: "Choose a valid enquiry and status." }, { status: 400 });
  }

  const { data, error } = await admin.supabase
    .from("contact_messages")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .select("id,status")
    .maybeSingle();

  if (error) return json({ error: "Unable to update this enquiry." }, { status: 500 });
  if (!data) return json({ error: "Enquiry not found or access was denied." }, { status: 404 });
  return json({ message: data });
}
