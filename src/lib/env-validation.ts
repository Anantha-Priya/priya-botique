import { z } from "zod";

const privateEnvironmentSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().trim().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().min(1).optional(),
  CLOUDINARY_CLOUD_NAME: z.string().trim().min(1).optional(),
  CLOUDINARY_API_KEY: z.string().trim().min(1).optional(),
  CLOUDINARY_API_SECRET: z.string().trim().min(1).optional(),
  TURNSTILE_SECRET_KEY: z.string().trim().min(1).optional(),
  ADMIN_SIGNING_SECRET: z.string().trim().min(32).optional(),
  CONTACT_RATE_LIMIT_SECRET: z.string().trim().min(16).optional(),
  SEARCH_RATE_LIMIT_SECRET: z.string().trim().min(16).optional(),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().trim().min(1).optional(),
});

export type PrivateEnvironmentName = keyof z.infer<
  typeof privateEnvironmentSchema
>;

/** Validate only the private settings needed by an enabled integration. */
export function validatePrivateEnvironment(
  environment: Record<string, string | undefined>,
  required: readonly PrivateEnvironmentName[] = [],
) {
  const parsed = privateEnvironmentSchema.safeParse(environment);
  const missing = required.filter((name) => !environment[name]?.trim());
  if (!parsed.success || missing.length) {
    const names: string[] = [...missing];
    if (!parsed.success) {
      names.push(...parsed.error.issues.map((issue) => String(issue.path[0])));
    }
    throw new Error(
      `Invalid server environment configuration: ${[...new Set(names)]
        .map((name) => `${name} is required or invalid.`)
        .join(" ")}`,
    );
  }
  return parsed.data;
}

export function getSupabaseAdminSecret(
  environment: Record<string, string | undefined> = process.env,
): string {
  const secret =
    environment.SUPABASE_SECRET_KEY || environment.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret?.trim()) {
    throw new Error(
      "Configure SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY for Supabase admin operations.",
    );
  }
  return secret;
}

export function getAdminSigningSecret(
  environment: Record<string, string | undefined> = process.env,
): string {
  const secret = environment.ADMIN_SIGNING_SECRET;
  validatePrivateEnvironment(environment, ["ADMIN_SIGNING_SECRET"]);
  return secret!;
}

export function getCloudinaryConfiguration(
  environment: Record<string, string | undefined> = process.env,
) {
  const names = [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ] as const;
  const configured = names.filter((name) => Boolean(environment[name]?.trim()));
  if (configured.length === 0) return null;
  validatePrivateEnvironment(environment, names);
  return {
    cloudName: environment.CLOUDINARY_CLOUD_NAME!.trim(),
    apiKey: environment.CLOUDINARY_API_KEY!.trim(),
    apiSecret: environment.CLOUDINARY_API_SECRET!.trim(),
  };
}

export function getTurnstileConfiguration(
  environment: Record<string, string | undefined> = process.env,
) {
  const siteKey = environment.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  const secretKey = environment.TURNSTILE_SECRET_KEY?.trim();
  if (!siteKey && !secretKey) return null;
  if (!siteKey || !secretKey) {
    throw new Error(
      "Configure both NEXT_PUBLIC_TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY, or disable Turnstile.",
    );
  }
  return { siteKey, secretKey };
}

export function getRateLimitSecret(
  kind: "contact" | "search",
  environment: Record<string, string | undefined> = process.env,
): string | undefined {
  const candidates =
    kind === "contact"
      ? [
          environment.CONTACT_RATE_LIMIT_SECRET,
          environment.SEARCH_RATE_LIMIT_SECRET,
          environment.ADMIN_SIGNING_SECRET,
          environment.SUPABASE_SECRET_KEY,
          environment.SUPABASE_SERVICE_ROLE_KEY,
        ]
      : [
          environment.SEARCH_RATE_LIMIT_SECRET,
          environment.ADMIN_SIGNING_SECRET,
          environment.SUPABASE_SECRET_KEY,
          environment.SUPABASE_SERVICE_ROLE_KEY,
        ];
  const secret = candidates.find((candidate) => candidate?.trim());
  if (secret && secret.trim().length >= 16) return secret.trim();
  if (environment.NODE_ENV === "production") {
    throw new Error(
      `Configure ${kind === "contact" ? "CONTACT_RATE_LIMIT_SECRET" : "SEARCH_RATE_LIMIT_SECRET"} or another supported private server secret for production rate limiting.`,
    );
  }
  return undefined;
}
