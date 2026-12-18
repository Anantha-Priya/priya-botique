interface AdminApiContext {
  user: unknown | null;
  isAdmin: boolean;
}

export async function resolveAdminApiAccess<T extends AdminApiContext>(
  getContext: () => Promise<T>,
  onError: (error: unknown) => void,
): Promise<
  | { authorized: true; admin: T }
  | {
      authorized: false;
      status: 401 | 403 | 500;
      message: string;
    }
> {
  let admin: T;
  try {
    admin = await getContext();
  } catch (error) {
    onError(error);
    return {
      authorized: false,
      status: 500,
      message: "Unable to verify administrator access.",
    };
  }

  if (!admin.user) {
    return {
      authorized: false,
      status: 401,
      message: "Please sign in to continue.",
    };
  }

  if (!admin.isAdmin) {
    return {
      authorized: false,
      status: 403,
      message: "Administrator access is required.",
    };
  }

  return { authorized: true, admin };
}
