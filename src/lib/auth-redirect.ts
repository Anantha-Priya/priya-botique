const DEFAULT_CUSTOMER_PATH = "/account";
const DEFAULT_ADMIN_PATH = "/admin/dashboard";

export function getPostAuthPath(
  requestedPath: string | null | undefined,
  isAdmin: boolean,
): string {
  if (!requestedPath || !requestedPath.startsWith("/") || requestedPath.startsWith("//")) {
    return isAdmin ? DEFAULT_ADMIN_PATH : DEFAULT_CUSTOMER_PATH;
  }

  if (/[\\\u0000-\u001f]/.test(requestedPath)) {
    return isAdmin ? DEFAULT_ADMIN_PATH : DEFAULT_CUSTOMER_PATH;
  }

  let pathname: string;
  try {
    const parsed = new URL(requestedPath, "https://priya-boutique.invalid");
    if (parsed.origin !== "https://priya-boutique.invalid") {
      return isAdmin ? DEFAULT_ADMIN_PATH : DEFAULT_CUSTOMER_PATH;
    }
    pathname = parsed.pathname;
  } catch {
    return isAdmin ? DEFAULT_ADMIN_PATH : DEFAULT_CUSTOMER_PATH;
  }

  if (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/auth/callback" ||
    pathname.startsWith("/api/")
  ) {
    return isAdmin ? DEFAULT_ADMIN_PATH : DEFAULT_CUSTOMER_PATH;
  }

  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");
  if (isAdminPath && !isAdmin) {
    return DEFAULT_CUSTOMER_PATH;
  }

  return requestedPath;
}
