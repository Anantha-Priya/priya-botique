export interface TrustedSiteOriginEnvironment {
  nodeEnv?: string;
  siteUrl?: string;
  vercel?: string;
  vercelUrl?: string;
  vercelBranchUrl?: string;
  vercelProjectProductionUrl?: string;
}

function getHttpOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      url.username ||
      url.password
    ) {
      return null;
    }

    return url.origin;
  } catch {
    return null;
  }
}

function getVercelOrigin(hostname: string | undefined): string | null {
  const value = hostname?.trim();
  if (!value || value !== hostname || /[/?#@]/.test(value)) {
    return null;
  }

  try {
    const url = new URL(`https://${value}`);
    if (
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      url.username ||
      url.password
    ) {
      return null;
    }

    return url.origin;
  } catch {
    return null;
  }
}

function isLoopbackOrigin(origin: string): boolean {
  const hostname = new URL(origin).hostname;
  return hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]";
}

export function isTrustedSiteOrigin(
  requestOrigin: string | null,
  environment: TrustedSiteOriginEnvironment,
): boolean {
  if (!requestOrigin) {
    return false;
  }

  const origin = getHttpOrigin(requestOrigin);
  if (!origin) {
    return false;
  }

  const isDevelopment = environment.nodeEnv === "development";
  if (isDevelopment && isLoopbackOrigin(origin)) {
    return true;
  }

  const trustedOrigins = new Set<string>();
  const siteOrigin = environment.siteUrl
    ? getHttpOrigin(environment.siteUrl)
    : null;

  if (
    siteOrigin &&
    (isDevelopment || !isLoopbackOrigin(siteOrigin))
  ) {
    trustedOrigins.add(siteOrigin);
  }

  if (environment.vercel === "1") {
    for (const deploymentHost of [
      environment.vercelUrl,
      environment.vercelBranchUrl,
      environment.vercelProjectProductionUrl,
    ]) {
      const deploymentOrigin = deploymentHost
        ? getVercelOrigin(deploymentHost)
        : null;
      if (deploymentOrigin) {
        trustedOrigins.add(deploymentOrigin);
      }
    }
  }

  return trustedOrigins.has(origin);
}
