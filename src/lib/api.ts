import { isNativeAndroid } from './nativeAndroid.ts';

/**
 * Resolves backend API URLs cleanly across Web (relative origin)
 * and Capacitor Android (optional VITE_API_BASE_URL for hosted backend endpoints).
 */
export function getApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = (import.meta as any)?.env?.VITE_API_BASE_URL;
  if (typeof base === 'string' && base.trim().length > 0) {
    return `${base.trim().replace(/\/+$/, '')}${normalizedPath}`;
  }
  return normalizedPath;
}

/**
 * Returns a shareable public web URL for an item or app home.
 * Keeps window.location unchanged on Web while avoiding https://localhost links on Android.
 */
export function getPublicShareUrl(itemId?: string): string {
  if (!isNativeAndroid() && typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
    return itemId ? window.location.href : window.location.origin;
  }
  const base = (import.meta as any)?.env?.VITE_API_BASE_URL;
  const publicOrigin =
    typeof base === 'string' && base.trim().length > 0
      ? base.trim().replace(/\/+$/, '')
      : 'https://maltoo.ir';
  return itemId ? `${publicOrigin}/?item=${encodeURIComponent(itemId)}` : publicOrigin;
}
