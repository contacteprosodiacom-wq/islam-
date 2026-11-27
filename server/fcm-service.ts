import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

export type SupportedCity =
  | 'mecca'
  | 'paris'
  | 'brussels'
  | 'london'
  | 'casablanca'
  | 'dakar'
  | 'montreal';

export type CalcMethod = 'uoif' | 'mwl' | 'egypt';
export type SupportedLang = 'fr' | 'en' | 'ar';
export type PrayerKey = 'fajr' | 'chourouk' | 'dhouhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerFlags {
  fajr: boolean;
  chourouk: boolean;
  dhouhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
}

export interface PushSubscriptionRecord {
  subscriptionId: string;
  deviceKey: string;
  fcmToken: string;
  enabled: boolean;
  selectedCity: SupportedCity;
  calcMethod: CalcMethod;
  lang: SupportedLang;
  advanceMinutes: number;
  soundEnabled: boolean;
  timezoneOffsetMinutes: number;
  prayers: PrayerFlags;
  platform?: string;
  lastSentKey?: string;
  createdAt: string;
  updatedAt: string;
}

interface ServiceAccountCredentials {
  project_id: string;
  client_email: string;
  private_key: string;
  token_uri?: string;
}

interface FirebaseAppletConfig {
  projectId?: string;
  messagingSenderId?: string;
  firestoreDatabaseId?: string;
}

const DATA_DIR = path.resolve(process.cwd(), '.push-data');
const STORE_FILE = path.join(DATA_DIR, 'subscriptions.json');

const CITIES_META: Record<
  SupportedCity,
  { lat: number; lng: number; timezone: number; names: Record<SupportedLang, string> }
> = {
  mecca: {
    lat: 21.4225,
    lng: 39.8262,
    timezone: 3,
    names: { fr: 'La Mecque', en: 'Mecca', ar: 'مكة المكرمة' },
  },
  paris: {
    lat: 48.8566,
    lng: 2.3522,
    timezone: 2,
    names: { fr: 'Paris', en: 'Paris', ar: 'باريس' },
  },
  brussels: {
    lat: 50.8503,
    lng: 4.3517,
    timezone: 2,
    names: { fr: 'Bruxelles', en: 'Brussels', ar: 'بروكسل' },
  },
  london: {
    lat: 51.5074,
    lng: -0.1278,
    timezone: 1,
    names: { fr: 'Londres', en: 'London', ar: 'لندن' },
  },
  casablanca: {
    lat: 33.5731,
    lng: -7.5898,
    timezone: 1,
    names: { fr: 'Casablanca', en: 'Casablanca', ar: 'الدار البيضاء' },
  },
  dakar: {
    lat: 14.7167,
    lng: -17.4677,
    timezone: 0,
    names: { fr: 'Dakar', en: 'Dakar', ar: 'داكار' },
  },
  montreal: {
    lat: 45.5017,
    lng: -73.5673,
    timezone: -4,
    names: { fr: 'Montréal', en: 'Montreal', ar: 'مونتريال' },
  },
};

const PRAYER_LABELS: Record<PrayerKey, { fr: string; en: string; ar: string }> = {
  fajr: { fr: 'Fajr (Aube)', en: 'Fajr (Dawn)', ar: 'صلاة الفجر' },
  chourouk: { fr: 'Chourouk (Lever du soleil)', en: 'Sunrise', ar: 'الشروق' },
  dhouhr: { fr: 'Dhouhr (Midi)', en: 'Dhuhr (Noon)', ar: 'صلاة الظهر' },
  asr: { fr: 'Asr (Après-midi)', en: 'Asr (Afternoon)', ar: 'صلاة العصر' },
  maghrib: { fr: 'Maghrib (Coucher du soleil)', en: 'Maghrib (Sunset)', ar: 'صلاة المغرب' },
  isha: { fr: 'Isha (Nuit)', en: 'Isha (Night)', ar: 'صلاة العشاء' },
};

let mutex: Promise<void> = Promise.resolve();
let cachedOAuthToken: { token: string; expiresAtMs: number } | null = null;
let schedulerHandle: ReturnType<typeof setInterval> | null = null;

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = mutex.then(fn, fn);
  mutex = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function readFirebaseAppletConfig(): FirebaseAppletConfig {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    return JSON.parse(raw) as FirebaseAppletConfig;
  } catch {
    return {};
  }
}

export function getVapidPublicKey(): string {
  return (
    process.env.FIREBASE_VAPID_KEY ||
    process.env.VITE_FIREBASE_VAPID_KEY ||
    ''
  ).trim();
}

function loadServiceAccountCredentials(): ServiceAccountCredentials | null {
  const inlineJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  const keyFilePath = (process.env.GOOGLE_APPLICATION_CREDENTIALS || '').trim();

  let raw = '';
  if (inlineJson) {
    raw = inlineJson;
  } else if (keyFilePath && fs.existsSync(keyFilePath)) {
    raw = fs.readFileSync(keyFilePath, 'utf8');
  }

  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<ServiceAccountCredentials>;
    if (parsed.client_email && parsed.private_key && parsed.project_id) {
      return {
        project_id: parsed.project_id,
        client_email: parsed.client_email,
        private_key: parsed.private_key.replace(/\\n/g, '\n'),
        token_uri: parsed.token_uri || 'https://oauth2.googleapis.com/token',
      };
    }
  } catch {
    // Invalid JSON in environment variable
  }
  return null;
}

export function isFcmDispatcherConfigured(): boolean {
  return Boolean(loadServiceAccountCredentials());
}

function base64UrlEncode(input: string | Buffer): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

async function getGoogleAccessToken(creds: ServiceAccountCredentials): Promise<string> {
  if (cachedOAuthToken && Date.now() < cachedOAuthToken.expiresAtMs - 5 * 60_000) {
    return cachedOAuthToken.token;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const tokenUri = creds.token_uri || 'https://oauth2.googleapis.com/token';
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: creds.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: tokenUri,
      iat: nowSec,
      exp: nowSec + 3600,
    }),
  );

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  signer.end();
  const signature = base64UrlEncode(signer.sign(creds.private_key));
  const assertion = `${header}.${claim}.${signature}`;

  const res = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OAuth token exchange failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new Error('OAuth response missing access_token');
  }

  cachedOAuthToken = {
    token: data.access_token,
    expiresAtMs: Date.now() + (data.expires_in || 3600) * 1000,
  };
  return data.access_token;
}

async function readSubscriptionsUnlocked(): Promise<Record<string, PushSubscriptionRecord>> {
  try {
    const raw = await fsp.readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, PushSubscriptionRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === 'ENOENT') return {};
    throw err;
  }
}

async function writeSubscriptionsUnlocked(
  data: Record<string, PushSubscriptionRecord>,
): Promise<void> {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${STORE_FILE}.tmp.${process.pid}.${Date.now()}`;
  await fsp.writeFile(tempFile, JSON.stringify(data, null, 2), 'utf8');
  await fsp.rename(tempFile, STORE_FILE);
}

export async function upsertPushSubscription(
  record: Omit<PushSubscriptionRecord, 'createdAt' | 'updatedAt'>,
): Promise<PushSubscriptionRecord> {
  return withLock(async () => {
    const store = await readSubscriptionsUnlocked();
    const existing = store[record.subscriptionId];
    const now = new Date().toISOString();
    const next: PushSubscriptionRecord = {
      ...record,
      lastSentKey: existing?.lastSentKey,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    store[record.subscriptionId] = next;
    await writeSubscriptionsUnlocked(store);
    return next;
  });
}

export async function disablePushSubscription(
  subscriptionId: string,
  deviceKey?: string,
): Promise<boolean> {
  return withLock(async () => {
    const store = await readSubscriptionsUnlocked();
    const existing = store[subscriptionId];
    if (!existing) return false;
    if (deviceKey && existing.deviceKey && existing.deviceKey !== deviceKey) {
      return false;
    }
    store[subscriptionId] = {
      ...existing,
      enabled: false,
      fcmToken: '',
      updatedAt: new Date().toISOString(),
    };
    await writeSubscriptionsUnlocked(store);
    return true;
  });
}

export async function getSubscriptionById(
  subscriptionId: string,
): Promise<PushSubscriptionRecord | null> {
  return withLock(async () => {
    const store = await readSubscriptionsUnlocked();
    return store[subscriptionId] || null;
  });
}

export async function getPushStatsSummary(): Promise<{
  totalSubscriptions: number;
  activeSubscriptions: number;
  withFcmToken: number;
  byCity: Record<string, number>;
  byLang: Record<string, number>;
}> {
  return withLock(async () => {
    const store = await readSubscriptionsUnlocked();
    const items = Object.values(store);
    const byCity: Record<string, number> = {};
    const byLang: Record<string, number> = {};
    let activeSubscriptions = 0;
    let withFcmToken = 0;

    for (const item of items) {
      if (item.enabled) activeSubscriptions += 1;
      if (item.enabled && item.fcmToken) withFcmToken += 1;
      byCity[item.selectedCity] = (byCity[item.selectedCity] || 0) + 1;
      byLang[item.lang] = (byLang[item.lang] || 0) + 1;
    }

    return {
      totalSubscriptions: items.length,
      activeSubscriptions,
      withFcmToken,
      byCity,
      byLang,
    };
  });
}

export async function sendFcmPushToToken(params: {
  token: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}): Promise<{ ok: boolean; messageId?: string; unregistered?: boolean; error?: string }> {
  const creds = loadServiceAccountCredentials();
  const appletCfg = readFirebaseAppletConfig();
  const projectId = creds?.project_id || appletCfg.projectId;

  if (!creds || !projectId) {
    return {
      ok: false,
      error: 'fcm_service_account_not_configured',
    };
  }

  try {
    const accessToken = await getGoogleAccessToken(creds);
    const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: {
          token: params.token,
          notification: {
            title: params.title,
            body: params.body,
          },
          data: {
            title: params.title,
            body: params.body,
            url: '/#prayers',
            ...(params.data || {}),
          },
          webpush: {
            headers: {
              Urgency: 'high',
              TTL: '300',
            },
            notification: {
              title: params.title,
              body: params.body,
              icon: '/prayer-push-icon.svg',
              badge: '/prayer-push-icon.svg',
              tag: params.data?.tag || 'prayer-reminder-fcm',
              renotify: true,
            },
            fcm_options: {
              link: '/#prayers',
            },
          },
        },
      }),
    });

    const text = await res.text();
    let parsed: { name?: string; error?: { status?: string; message?: string } } = {};
    try {
      parsed = JSON.parse(text) as typeof parsed;
    } catch {
      parsed = { error: { message: text } };
    }

    if (!res.ok) {
      const statusStr = parsed.error?.status || '';
      const errMsg = parsed.error?.message || `HTTP ${res.status}`;
      const unregistered =
        res.status === 404 ||
        res.status === 410 ||
        statusStr === 'UNREGISTERED' ||
        errMsg.includes('Requested entity was not found') ||
        errMsg.includes('not a valid FCM registration token');

      return {
        ok: false,
        unregistered,
        error: errMsg,
      };
    }

    return {
      ok: true,
      messageId: parsed.name,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'FCM send error',
    };
  }
}

export function calculatePrayerTimesForCity(
  cityId: SupportedCity,
  method: CalcMethod = 'mwl',
): Record<PrayerKey, string> {
  const city = CITIES_META[cityId] || CITIES_META.paris;
  const latFactor = city.lat / 10;
  const lngFactor = city.lng / 15;
  const methodOffset = method === 'uoif' ? -15 : method === 'egypt' ? 5 : 0;

  const baseFajrMinutes = 300 + Math.round(latFactor * 10) + methodOffset;
  const baseChouroukMinutes = baseFajrMinutes + 90;
  const baseDhouhrMinutes = 750 + Math.round(lngFactor * 4);
  const baseAsrMinutes = baseDhouhrMinutes + 220 + Math.round(latFactor * 5);
  const baseMaghribMinutes = baseDhouhrMinutes + 430 - Math.round(latFactor * 8);
  const baseIshaMinutes = baseMaghribMinutes + 90 - methodOffset;

  const formatMinutes = (totalMin: number) => {
    let min = Math.round(totalMin) % 1440;
    if (min < 0) min += 1440;
    const hours = String(Math.floor(min / 60)).padStart(2, '0');
    const mins = String(min % 60).padStart(2, '0');
    return `${hours}:${mins}`;
  };

  return {
    fajr: formatMinutes(baseFajrMinutes),
    chourouk: formatMinutes(baseChouroukMinutes),
    dhouhr: formatMinutes(baseDhouhrMinutes),
    asr: formatMinutes(baseAsrMinutes),
    maghrib: formatMinutes(baseMaghribMinutes),
    isha: formatMinutes(baseIshaMinutes),
  };
}

function buildPrayerMessage(
  prayerKey: PrayerKey,
  timeStr: string,
  sub: PushSubscriptionRecord,
): { title: string; body: string } {
  const labels = PRAYER_LABELS[prayerKey];
  const cityLabel = CITIES_META[sub.selectedCity]?.names[sub.lang] || sub.selectedCity;
  const isAdvance = sub.advanceMinutes > 0;

  if (sub.lang === 'ar') {
    return {
      title: isAdvance
        ? `⏳ اقتراب ${labels.ar} (${sub.advanceMinutes} دقائق) — ${cityLabel}`
        : `🕌 حان الآن وقت ${labels.ar} (${timeStr}) — ${cityLabel}`,
      body: 'حي على الصلاة، حي على الفلاح. تقبل الله منا ومنكم صالح الأعمال.',
    };
  }

  if (sub.lang === 'en') {
    return {
      title: isAdvance
        ? `⏳ ${labels.en} in ${sub.advanceMinutes} min — ${cityLabel}`
        : `🕌 Time for ${labels.en} (${timeStr}) — ${cityLabel}`,
      body: "Hayya 'ala-s-Salah. May Allah accept our prayers and righteous deeds.",
    };
  }

  return {
    title: isAdvance
      ? `⏳ ${labels.fr} dans ${sub.advanceMinutes} min — ${cityLabel}`
      : `🕌 C'est l'heure de ${labels.fr} (${timeStr}) — ${cityLabel}`,
    body: "Accourez à la prière, accourez au succès. Qu'Allah accepte nos prières.",
  };
}

export async function runPrayerPushTick(): Promise<void> {
  if (!isFcmDispatcherConfigured()) return;

  const snapshot = await withLock(async () => readSubscriptionsUnlocked());
  const entries = Object.values(snapshot).filter((s) => s.enabled && Boolean(s.fcmToken));
  if (entries.length === 0) return;

  const nowMs = Date.now();
  const prayerKeys: PrayerKey[] = ['fajr', 'chourouk', 'dhouhr', 'asr', 'maghrib', 'isha'];

  for (const sub of entries) {
    const cityDefaultOffset = -(CITIES_META[sub.selectedCity]?.timezone ?? 0) * 60;
    const offsetMin = Number.isFinite(sub.timezoneOffsetMinutes)
      ? sub.timezoneOffsetMinutes
      : cityDefaultOffset;
    const localDate = new Date(nowMs - offsetMin * 60_000);
    const currentTotalMin = localDate.getUTCHours() * 60 + localDate.getUTCMinutes();
    const todayDateStr = localDate.toISOString().split('T')[0];

    const times = calculatePrayerTimesForCity(sub.selectedCity, sub.calcMethod);

    for (const prayerKey of prayerKeys) {
      if (!sub.prayers?.[prayerKey]) continue;

      const [h, m] = times[prayerKey].split(':').map(Number);
      const prayerTotalMin = h * 60 + m;
      const targetMin = (prayerTotalMin - sub.advanceMinutes + 1440) % 1440;

      if (currentTotalMin !== targetMin) continue;

      const dedupTag = `${prayerKey}_${todayDateStr}_adv_${sub.advanceMinutes}`;
      if (sub.lastSentKey === dedupTag) continue;

      const msg = buildPrayerMessage(prayerKey, times[prayerKey], sub);
      const result = await sendFcmPushToToken({
        token: sub.fcmToken,
        title: msg.title,
        body: msg.body,
        data: {
          tag: dedupTag,
          prayerKey,
          city: sub.selectedCity,
          prayerTime: times[prayerKey],
          url: '/#prayers',
        },
      });

      await withLock(async () => {
        const latest = await readSubscriptionsUnlocked();
        const cur = latest[sub.subscriptionId];
        if (!cur) return;

        if (result.unregistered) {
          latest[sub.subscriptionId] = {
            ...cur,
            fcmToken: '',
            updatedAt: new Date().toISOString(),
          };
          await writeSubscriptionsUnlocked(latest);
        } else if (result.ok) {
          latest[sub.subscriptionId] = {
            ...cur,
            lastSentKey: dedupTag,
            updatedAt: new Date().toISOString(),
          };
          await writeSubscriptionsUnlocked(latest);
        }
      });
    }
  }
}

export async function broadcastFcmToActiveSubscribers(params: {
  title: string;
  body: string;
}): Promise<{ targeted: number; sent: number; failed: number }> {
  const snapshot = await withLock(async () => readSubscriptionsUnlocked());
  const targets = Object.values(snapshot).filter((s) => s.enabled && Boolean(s.fcmToken));

  let sent = 0;
  let failed = 0;

  for (const sub of targets) {
    const res = await sendFcmPushToToken({
      token: sub.fcmToken,
      title: params.title,
      body: params.body,
      data: {
        tag: `broadcast_${Date.now()}`,
        url: '/#prayers',
      },
    });
    if (res.ok) {
      sent += 1;
    } else {
      failed += 1;
      if (res.unregistered) {
        await withLock(async () => {
          const latest = await readSubscriptionsUnlocked();
          if (latest[sub.subscriptionId]) {
            latest[sub.subscriptionId].fcmToken = '';
            latest[sub.subscriptionId].updatedAt = new Date().toISOString();
            await writeSubscriptionsUnlocked(latest);
          }
        });
      }
    }
  }

  return { targeted: targets.length, sent, failed };
}

export function computeNextReminderForSubscription(
  sub: Pick<
    PushSubscriptionRecord,
    'selectedCity' | 'calcMethod' | 'advanceMinutes' | 'timezoneOffsetMinutes' | 'prayers' | 'lang'
  >,
): {
  prayerKey: PrayerKey;
  prayerLabel: string;
  prayerTime: string;
  alertTime: string;
  minutesRemaining: number;
} | null {
  const times = calculatePrayerTimesForCity(sub.selectedCity, sub.calcMethod);
  const cityDefaultOffset = -(CITIES_META[sub.selectedCity]?.timezone ?? 0) * 60;
  const offsetMin = Number.isFinite(sub.timezoneOffsetMinutes)
    ? sub.timezoneOffsetMinutes
    : cityDefaultOffset;
  const localDate = new Date(Date.now() - offsetMin * 60_000);
  const currentTotalMin = localDate.getUTCHours() * 60 + localDate.getUTCMinutes();

  const keys: PrayerKey[] = ['fajr', 'chourouk', 'dhouhr', 'asr', 'maghrib', 'isha'];
  let best: {
    prayerKey: PrayerKey;
    prayerLabel: string;
    prayerTime: string;
    alertTime: string;
    minutesRemaining: number;
  } | null = null;

  for (const key of keys) {
    if (!sub.prayers?.[key]) continue;
    const [h, m] = times[key].split(':').map(Number);
    const prayerMin = h * 60 + m;
    const alertMin = (((prayerMin - sub.advanceMinutes) % 1440) + 1440) % 1440;
    const diff =
      alertMin <= currentTotalMin
        ? 1440 - currentTotalMin + alertMin
        : alertMin - currentTotalMin;
    const ah = String(Math.floor(alertMin / 60)).padStart(2, '0');
    const am = String(alertMin % 60).padStart(2, '0');

    if (!best || diff < best.minutesRemaining) {
      best = {
        prayerKey: key,
        prayerLabel: PRAYER_LABELS[key][sub.lang],
        prayerTime: times[key],
        alertTime: `${ah}:${am}`,
        minutesRemaining: diff,
      };
    }
  }

  return best;
}

export function isPrayerPushSchedulerRunning(): boolean {
  return Boolean(schedulerHandle);
}

export function startPrayerPushScheduler(): void {
  if (schedulerHandle) return;
  schedulerHandle = setInterval(() => {
    runPrayerPushTick().catch(() => {
      // Silent background safeguard
    });
  }, 30_000);
}
