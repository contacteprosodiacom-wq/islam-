import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { deleteToken, getToken, onMessage, type MessagePayload } from 'firebase/messaging';
import { Language } from '../types';
import {
  auth,
  db,
  getFirebaseMessaging,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  playPrayerChime,
  type PrayerNotificationSettings,
} from './prayer-notification-service';

export interface PushServerConfig {
  fcmConfigured: boolean;
  vapidConfigured: boolean;
  vapidPublicKey: string;
  projectId: string;
  messagingSenderId: string;
  databaseId: string;
  activeSubscriptions: number;
  schedulerActive?: boolean;
}

export interface FcmSyncResult {
  synced: boolean;
  fcmToken: string;
  fcmReady: boolean;
  swRegistered: boolean;
  vapidConfigured: boolean;
  serverFcmConfigured: boolean;
  reason?: string;
}

export interface ForegroundPrayerNotification {
  title: string;
  body: string;
  prayerKey?: string;
  city?: string;
  url?: string;
}

const SUB_ID_KEY = 'fcm_prayer_sub_id_v1';
const DEVICE_KEY = 'fcm_prayer_device_key_v1';
const CREATED_FLAG_KEY = 'fcm_prayer_sub_created_v1';
const TOKEN_CACHE_KEY = 'fcm_prayer_token_v1';

function generateSafeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sub_${Date.now()}_${Math.random().toString(36).slice(2, 14)}`;
}

export function getOrCreateDeviceSubscriptionIds(): {
  subscriptionId: string;
  deviceKey: string;
} {
  if (typeof window === 'undefined') {
    return {
      subscriptionId: 'server_default_subscription',
      deviceKey: 'server_default_device_key',
    };
  }
  let subscriptionId = localStorage.getItem(SUB_ID_KEY) || '';
  if (!/^[a-zA-Z0-9_-]{16,128}$/.test(subscriptionId)) {
    subscriptionId = generateSafeId();
    localStorage.setItem(SUB_ID_KEY, subscriptionId);
    localStorage.removeItem(CREATED_FLAG_KEY);
  }

  let deviceKey = localStorage.getItem(DEVICE_KEY) || '';
  if (!/^[a-zA-Z0-9_-]{16,128}$/.test(deviceKey)) {
    deviceKey = generateSafeId();
    localStorage.setItem(DEVICE_KEY, deviceKey);
  }

  return { subscriptionId, deviceKey };
}

export function getCachedFcmToken(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(TOKEN_CACHE_KEY) || '';
}

function getViteVapidFallback(): string {
  const meta = import.meta as unknown as { env?: Record<string, string | undefined> };
  return (meta.env?.VITE_FIREBASE_VAPID_KEY || '').trim();
}

export async function fetchPushServerConfig(): Promise<PushServerConfig> {
  try {
    const res = await fetch('/api/push/config', { method: 'GET' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as PushServerConfig;
  } catch {
    const fallbackVapid = getViteVapidFallback();
    return {
      fcmConfigured: false,
      vapidConfigured: Boolean(fallbackVapid),
      vapidPublicKey: fallbackVapid,
      projectId: '',
      messagingSenderId: '',
      databaseId: '',
      activeSubscriptions: 0,
    };
  }
}

const FCM_SW_SCOPE = '/firebase-cloud-messaging-push-scope';

export async function registerMessagingServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: FCM_SW_SCOPE,
    });
    return registration;
  } catch (err) {
    console.warn('Service worker registration failed:', err);
    return null;
  }
}

export async function getMessagingServiceWorkerStatus(): Promise<{
  supported: boolean;
  registered: boolean;
}> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return { supported: false, registered: false };
  }
  try {
    const existing = await navigator.serviceWorker.getRegistration(FCM_SW_SCOPE);
    if (existing && (existing.active || existing.installing || existing.waiting)) {
      return { supported: true, registered: true };
    }
    const registrations = await navigator.serviceWorker.getRegistrations();
    const matched = registrations.some((reg) => {
      const scriptUrl =
        reg.active?.scriptURL ||
        reg.waiting?.scriptURL ||
        reg.installing?.scriptURL ||
        '';
      return scriptUrl.includes('firebase-messaging-sw.js');
    });
    return {
      supported: true,
      registered: matched,
    };
  } catch {
    return { supported: true, registered: false };
  }
}

async function persistSubscriptionToFirestore(
  subscriptionId: string,
  deviceKey: string,
  fcmToken: string,
  settings: PrayerNotificationSettings,
  lang: Language,
): Promise<void> {
  const path = `push_subscriptions/${subscriptionId}`;
  const docRef = doc(db, 'push_subscriptions', subscriptionId);
  const timezoneOffsetMinutes = new Date().getTimezoneOffset();
  const prayers = {
    fajr: Boolean(settings.fajr),
    chourouk: Boolean(settings.chourouk),
    dhouhr: Boolean(settings.dhouhr),
    asr: Boolean(settings.asr),
    maghrib: Boolean(settings.maghrib),
    isha: Boolean(settings.isha),
  };

  const updatePayload: Record<string, unknown> = {
    fcmToken: fcmToken.slice(0, 512),
    enabled: Boolean(settings.enabled),
    selectedCity: settings.selectedCity,
    calcMethod: settings.calcMethod,
    lang,
    advanceMinutes: Math.max(0, Math.min(60, Math.round(settings.advanceMinutes))),
    soundEnabled: Boolean(settings.soundEnabled),
    prayers,
    timezoneOffsetMinutes: Math.max(-840, Math.min(840, Math.round(timezoneOffsetMinutes))),
    platform: 'web',
    userId: auth.currentUser?.uid ?? null,
    updatedAt: serverTimestamp(),
  };

  const alreadyCreated =
    typeof window !== 'undefined' && localStorage.getItem(CREATED_FLAG_KEY) === '1';

  if (alreadyCreated) {
    try {
      await updateDoc(docRef, updatePayload);
      return;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code !== 'not-found') {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
  }

  try {
    await setDoc(docRef, {
      subscriptionId,
      deviceKey,
      ...updatePayload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (typeof window !== 'undefined') {
      localStorage.setItem(CREATED_FLAG_KEY, '1');
    }
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function syncFirebasePushSubscription(
  settings: PrayerNotificationSettings,
  lang: Language,
): Promise<FcmSyncResult> {
  const { subscriptionId, deviceKey } = getOrCreateDeviceSubscriptionIds();
  const serverCfg = await fetchPushServerConfig();
  const vapidKey = serverCfg.vapidPublicKey || getViteVapidFallback();

  let fcmToken = '';
  let swRegistered = false;
  let reason: string | undefined;

  if (settings.enabled) {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      reason = 'notifications_unsupported';
    } else if (Notification.permission !== 'granted') {
      reason = 'permission_not_granted';
    } else {
      const messaging = await getFirebaseMessaging();
      const swReg = await registerMessagingServiceWorker();
      swRegistered = Boolean(swReg);

      if (!messaging) {
        reason = 'fcm_browser_unsupported';
      } else if (!swReg) {
        reason = 'service_worker_unavailable';
      } else if (!vapidKey) {
        reason = 'vapid_key_not_configured';
      } else {
        try {
          fcmToken = await getToken(messaging, {
            vapidKey,
            serviceWorkerRegistration: swReg,
          });
          if (fcmToken && typeof window !== 'undefined') {
            localStorage.setItem(TOKEN_CACHE_KEY, fcmToken);
          }
        } catch (err) {
          console.warn('FCM getToken failed:', err);
          reason = 'fcm_token_error';
        }
      }
    }
  }

  // Persist to Firestore (using required structured error handling)
  try {
    await persistSubscriptionToFirestore(
      subscriptionId,
      deviceKey,
      fcmToken,
      settings,
      lang,
    );
  } catch (err) {
    console.warn('Firestore subscription sync warning:', err);
  }

  // Persist to backend Express real-time scheduler
  try {
    await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscriptionId,
        deviceKey,
        fcmToken,
        enabled: settings.enabled,
        selectedCity: settings.selectedCity,
        calcMethod: settings.calcMethod,
        lang,
        advanceMinutes: settings.advanceMinutes,
        soundEnabled: settings.soundEnabled,
        timezoneOffsetMinutes: new Date().getTimezoneOffset(),
        platform: 'web',
        prayers: {
          fajr: settings.fajr,
          chourouk: settings.chourouk,
          dhouhr: settings.dhouhr,
          asr: settings.asr,
          maghrib: settings.maghrib,
          isha: settings.isha,
        },
      }),
    });
  } catch (err) {
    console.warn('Backend push subscribe warning:', err);
  }

  return {
    synced: true,
    fcmToken,
    fcmReady: Boolean(fcmToken),
    swRegistered,
    vapidConfigured: Boolean(vapidKey),
    serverFcmConfigured: serverCfg.fcmConfigured,
    reason,
  };
}

export async function disableFirebasePushSubscription(
  settings: PrayerNotificationSettings,
  lang: Language,
): Promise<void> {
  const { subscriptionId, deviceKey } = getOrCreateDeviceSubscriptionIds();

  try {
    const messaging = await getFirebaseMessaging();
    if (messaging && getCachedFcmToken()) {
      await deleteToken(messaging).catch(() => false);
    }
  } catch {
    // ignore cleanup error
  }

  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_CACHE_KEY);
  }

  const disabledSettings = { ...settings, enabled: false };

  try {
    await persistSubscriptionToFirestore(
      subscriptionId,
      deviceKey,
      '',
      disabledSettings,
      lang,
    );
  } catch {
    // ignore if offline or uncreated
  }

  try {
    await fetch('/api/push/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscriptionId, deviceKey }),
    });
  } catch {
    // ignore network error
  }
}

export async function dispatchRealtimeTestPush(
  lang: Language,
  settings: PrayerNotificationSettings,
): Promise<{ ok: boolean; viaFcm: boolean }> {
  const { subscriptionId } = getOrCreateDeviceSubscriptionIds();
  const fcmToken = getCachedFcmToken();

  // Attempt real-time server-side FCM HTTP v1 test push first when token is active
  if (fcmToken) {
    try {
      const res = await fetch('/api/push/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscriptionId,
          fcmToken,
          lang,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; fcmDispatched?: boolean };
        if (data.ok && data.fcmDispatched) {
          if (settings.soundEnabled) playPrayerChime();
          return { ok: true, viaFcm: true };
        }
      }
    } catch {
      // Fall through to service worker / notification fallback
    }
  }

  // Fallback: Service Worker showNotification or Notification API
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, viaFcm: false };
  }

  let permission = Notification.permission;
  if (permission !== 'granted') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    return { ok: false, viaFcm: false };
  }

  if (settings.soundEnabled) {
    playPrayerChime();
  }

  const title =
    lang === 'ar'
      ? '🕌 تذكير مواقيت الصلاة (اختبار ناجح)'
      : lang === 'en'
        ? '🕌 Prayer Times Reminder (Test Successful)'
        : '🕌 Rappel des Heures de Prière (Test réussi)';

  const body =
    lang === 'ar'
      ? 'تم تفعيل التنبيهات بنجاح. ستتلقى تذكيراً عند حلول مواقيت الصلاة المحددة.'
      : lang === 'en'
        ? 'Notifications successfully enabled! You will be reminded when prayer times arrive.'
        : 'Les notifications sont bien activées ! Vous recevrez un rappel aux heures de prière choisies.';

  try {
    const swReg = await registerMessagingServiceWorker();
    if (swReg && typeof swReg.showNotification === 'function') {
      await swReg.showNotification(title, {
        body,
        icon: '/prayer-push-icon.svg',
        badge: '/prayer-push-icon.svg',
        tag: 'prayer-test-notification',
        data: { url: '/#prayers' },
      });
      return { ok: true, viaFcm: false };
    }
    new Notification(title, {
      body,
      icon: '/prayer-push-icon.svg',
      badge: '/prayer-push-icon.svg',
      tag: 'prayer-test-notification',
      silent: false,
    });
    return { ok: true, viaFcm: false };
  } catch (err) {
    console.warn('Local notification display failed:', err);
    return { ok: false, viaFcm: false };
  }
}

export function subscribeToForegroundFcmMessages(
  onNotify: (msg: ForegroundPrayerNotification) => void,
): () => void {
  let active = true;
  let unsubscribeFcm: (() => void) | null = null;

  getFirebaseMessaging().then((messaging) => {
    if (!active || !messaging) return;
    unsubscribeFcm = onMessage(messaging, (payload: MessagePayload) => {
      const title =
        payload.notification?.title ||
        payload.data?.title ||
        '🕌 Rappel des Heures de Prière';
      const body =
        payload.notification?.body ||
        payload.data?.body ||
        "C'est bientôt l'heure de la prière.";

      onNotify({
        title,
        body,
        prayerKey: payload.data?.prayerKey,
        city: payload.data?.city,
        url: payload.data?.url,
      });
    });
  });

  return () => {
    active = false;
    if (unsubscribeFcm) {
      unsubscribeFcm();
    }
  };
}
