import { useEffect, useState, useCallback } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

// Module-level early capture so beforeinstallprompt is never missed before React mounts
let capturedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let capturedInstalled = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

let initialized = false;

export function initEarlyPWACapture(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    capturedDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    capturedInstalled = true;
    capturedDeferredPrompt = null;
    notifyListeners();
  });
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const displayStandalone = window.matchMedia('(display-mode: standalone)').matches;
  const displayWco = window.matchMedia('(display-mode: window-controls-overlay)').matches;
  const iosStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  const androidTwa = document.referrer.startsWith('android-app://');
  return displayStandalone || displayWco || iosStandalone || androidTwa;
}

export type InstallPlatform = 'ios' | 'android' | 'mac-safari' | 'desktop';

function detectPlatform(): InstallPlatform {
  if (typeof window === 'undefined') return 'desktop';
  const ua = window.navigator.userAgent.toLowerCase();
  const platform = (window.navigator.platform || '').toLowerCase();
  const maxTouchPoints = window.navigator.maxTouchPoints || 0;

  // iPhone, iPad, iPod, and modern iPadOS reporting MacIntel with touch screen
  const isIOS =
    /iphone|ipad|ipod/.test(ua) || (platform === 'macintel' && maxTouchPoints > 1);
  if (isIOS) return 'ios';

  if (/android/.test(ua)) return 'android';

  const isSafari = /safari/.test(ua) && !/chrome|chromium|crios|edg|opr|fxios|firefox/.test(ua);
  const isMac = /macintosh|mac os x/.test(ua);
  if (isMac && isSafari) return 'mac-safari';

  return 'desktop';
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => capturedDeferredPrompt,
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(
    () => capturedInstalled || detectStandalone(),
  );
  const [platform] = useState<InstallPlatform>(() => detectPlatform());

  useEffect(() => {
    initEarlyPWACapture();

    const sync = () => {
      setDeferredPrompt(capturedDeferredPrompt);
      if (capturedInstalled || detectStandalone()) {
        setIsInstalled(true);
      }
    };

    listeners.add(sync);
    sync();

    const mql = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        capturedInstalled = true;
        capturedDeferredPrompt = null;
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };

    mql.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      listeners.delete(sync);
      mql.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = capturedDeferredPrompt || deferredPrompt;
    if (!promptEvent) return 'unavailable';

    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        capturedInstalled = true;
        capturedDeferredPrompt = null;
        setIsInstalled(true);
        setDeferredPrompt(null);
        return 'accepted';
      }
      capturedDeferredPrompt = null;
      setDeferredPrompt(null);
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  }, [deferredPrompt]);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS: platform === 'ios',
    isAndroid: platform === 'android',
    isMacSafari: platform === 'mac-safari',
    platform,
    install,
  };
}
