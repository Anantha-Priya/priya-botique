import { z } from "zod";

const publicEnvironmentSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url({
    protocol: /^https?$/,
    error: "NEXT_PUBLIC_SITE_URL must be a valid HTTP or HTTPS URL.",
  }),
  NEXT_PUBLIC_SUPABASE_URL: z.url({
    protocol: /^https?$/,
    error: "NEXT_PUBLIC_SUPABASE_URL must be a valid HTTP or HTTPS URL.",
  }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1, {
    error: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is required.",
  }),
});

export type PublicEnvironment = z.infer<typeof publicEnvironmentSchema>;

export function validatePublicEnvironment(
  environment: Record<string, string | undefined> = process.env,
): PublicEnvironment {
  const parsed = publicEnvironmentSchema.safeParse(environment);
  if (!parsed.success) {
    throw new Error(
      `Invalid public environment configuration: ${parsed.error.issues
        .map((issue) => `${String(issue.path[0] ?? "Public environment")}: ${issue.message}`)
        .join(" ")}`,
    );
  }
  return parsed.data;
}

export function isSupabaseConfigured() {
  const hasUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim());
  const hasPublishableKey = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim(),
  );

  if (hasUrl !== hasPublishableKey) {
    throw new Error(
      "Set both NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    );
  }

  if (hasUrl) {
    validatePublicEnvironment({
      NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });
  }
  return hasUrl;
}

export function getSupabaseEnvironment() {
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY } =
    validatePublicEnvironment({
      NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });
  return {
    url: NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}
