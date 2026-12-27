import { Capacitor } from '@capacitor/core';

/**
 * Returns true when running inside the packaged native Android/iOS Capacitor shell.
 * Returns false on standard web browsers and installed PWAs.
 */
export function isNativeAndroidApp(): boolean {
  try {
    return (
      Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
    );
  } catch {
    return false;
  }
}

export function isNativePlatformActive(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function sanitizeHttpsOrigin(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname.includes('script.google.com')) return null;
    return parsed.origin + (parsed.pathname === '/' ? '' : parsed.pathname).replace(/\/+$/, '');
  } catch {
    return null;
  }
}

/**
 * Resolves the backend base URL for relative `/api/*` routes.
 * - On Web/PWA: returns `''` (same-origin relative requests work directly).
 * - On Native Capacitor: resolves ONLY an explicit HTTPS backend URL from
 *   `configuredProxyUrl` or `VITE_API_BASE_URL` so relative routes never
 *   silently fail against `https://localhost`.
 */
export function resolveBackendApiBaseUrl(
  configuredProxyUrl?: string
): string | null {
  if (!isNativePlatformActive()) {
    return '';
  }

  const fromConfig = sanitizeHttpsOrigin(configuredProxyUrl);
  if (fromConfig) return fromConfig;

  const envBase =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_API_BASE_URL as string | undefined)
      : undefined;
  return sanitizeHttpsOrigin(envBase);
}

/**
 * Builds a full URL for `/api/*` endpoints safe on both Web/PWA and native Android.
 * Returns `null` when running in native Capacitor without an HTTPS backend configured.
 */
export function buildBackendApiUrl(
  apiPath: string,
  configuredProxyUrl?: string
): string | null {
  const base = resolveBackendApiBaseUrl(configuredProxyUrl);
  if (base === null) return null;
  const normalizedPath = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  return `${base}${normalizedPath}`;
}
