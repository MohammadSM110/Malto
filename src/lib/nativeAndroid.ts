import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Preferences } from '@capacitor/preferences';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

export const ANDROID_ONBOARDING_COMPLETED_KEY = 'maalto_android_onboarding_completed';
const NATIVE_SESSION_UID_KEY = 'maalto_current_uid';
const NATIVE_SESSION_PROFILE_KEY = 'maalto_local_user_profile';

export type AndroidBackHandler = () => boolean;
const backHandlers: AndroidBackHandler[] = [];

/**
 * Returns true ONLY when running inside the native Android Capacitor shell.
 * Always returns false on Web browsers (desktop and mobile web).
 */
export function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

/**
 * Registers a screen/component-level Android hardware back handler.
 * Handlers are evaluated in LIFO order (most recently mounted screen first).
 * Returns an unregister cleanup function.
 */
export function registerAndroidBackHandler(handler: AndroidBackHandler): () => void {
  if (!isNativeAndroid()) {
    return () => {};
  }
  backHandlers.push(handler);
  return () => {
    const idx = backHandlers.lastIndexOf(handler);
    if (idx !== -1) {
      backHandlers.splice(idx, 1);
    }
  };
}

/**
 * Synchronous first-paint check for Android onboarding completion.
 * Prevents any UI flash on subsequent native Android launches.
 */
export function hasCompletedAndroidOnboardingSync(): boolean {
  if (!isNativeAndroid()) return true;
  try {
    return localStorage.getItem(ANDROID_ONBOARDING_COMPLETED_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Verifies onboarding status against native Capacitor Preferences storage
 * in case WebView localStorage was evicted by the OS.
 */
export async function verifyAndroidOnboardingCompleted(): Promise<boolean> {
  if (!isNativeAndroid()) return true;
  try {
    if (localStorage.getItem(ANDROID_ONBOARDING_COMPLETED_KEY) === 'true') {
      return true;
    }
    const { value } = await Preferences.get({ key: ANDROID_ONBOARDING_COMPLETED_KEY });
    if (value === 'true') {
      try {
        localStorage.setItem(ANDROID_ONBOARDING_COMPLETED_KEY, 'true');
      } catch {}
      return true;
    }
  } catch (err) {
    console.warn('Native onboarding preference check notice:', err);
  }
  return false;
}

/**
 * Persists first-launch onboarding completion across both WebView localStorage
 * and native Android SharedPreferences.
 */
export async function markAndroidOnboardingCompleted(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    localStorage.setItem(ANDROID_ONBOARDING_COMPLETED_KEY, 'true');
  } catch {}
  try {
    await Preferences.set({
      key: ANDROID_ONBOARDING_COMPLETED_KEY,
      value: 'true',
    });
  } catch (err) {
    console.warn('Native onboarding preference save notice:', err);
  }
}

/**
 * Mirrors user session metadata into native Android SharedPreferences so login
 * survives WebView cache cleanup. No-op on Web.
 */
export async function syncNativeAuthSession(uid: string, profileJson: string): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await Promise.all([
      Preferences.set({ key: NATIVE_SESSION_UID_KEY, value: uid }),
      Preferences.set({ key: NATIVE_SESSION_PROFILE_KEY, value: profileJson }),
    ]);
  } catch (err) {
    console.warn('Native auth session sync notice:', err);
  }
}

/**
 * Restores cached session metadata from native Android SharedPreferences
 * when WebView localStorage is unavailable or cleared.
 */
export async function restoreNativeAuthSession(): Promise<{
  uid: string | null;
  profileJson: string | null;
}> {
  if (!isNativeAndroid()) {
    return { uid: null, profileJson: null };
  }
  try {
    const [uidRes, profileRes] = await Promise.all([
      Preferences.get({ key: NATIVE_SESSION_UID_KEY }),
      Preferences.get({ key: NATIVE_SESSION_PROFILE_KEY }),
    ]);
    return {
      uid: uidRes.value || null,
      profileJson: profileRes.value || null,
    };
  } catch {
    return { uid: null, profileJson: null };
  }
}

/**
 * Clears native Android session storage on explicit sign out.
 */
export async function clearNativeAuthSession(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await Promise.all([
      Preferences.remove({ key: NATIVE_SESSION_UID_KEY }),
      Preferences.remove({ key: NATIVE_SESSION_PROFILE_KEY }),
    ]);
  } catch {}
}

/**
 * Initializes native Android shell behaviors (StatusBar, SplashScreen handoff,
 * and LIFO hardware/gesture Back Button handling with double-back exit guard).
 */
export function initAndroidNativeShell(
  onExitPrompt?: () => void
): () => void {
  if (!isNativeAndroid()) {
    return () => {};
  }

  let removed = false;
  let listenerHandle: { remove: () => Promise<void> } | null = null;
  let lastRootBackPressAt = 0;

  // Configure native status bar to match Maltoo Deep Navy (#0E3058)
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  StatusBar.setBackgroundColor({ color: '#0E3058' }).catch(() => {});

  // Smoothly hide native splash screen once React UI is mounted
  SplashScreen.hide({ fadeOutDuration: 280 }).catch(() => {});

  // Handle Android hardware / gesture back button cleanly
  CapApp.addListener('backButton', () => {
    for (let i = backHandlers.length - 1; i >= 0; i--) {
      try {
        if (backHandlers[i]()) {
          return;
        }
      } catch (err) {
        console.warn('Back handler error:', err);
      }
    }

    const now = Date.now();
    if (now - lastRootBackPressAt < 2000) {
      CapApp.exitApp().catch(() => {});
      return;
    }

    lastRootBackPressAt = now;
    onExitPrompt?.();
  })
    .then((handle) => {
      if (removed) {
        handle.remove().catch(() => {});
      } else {
        listenerHandle = handle;
      }
    })
    .catch(() => {});

  return () => {
    removed = true;
    if (listenerHandle) {
      listenerHandle.remove().catch(() => {});
    }
  };
}
