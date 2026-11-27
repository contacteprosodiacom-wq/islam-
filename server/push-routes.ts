import express from 'express';
import type { Request, Response } from 'express';
import { requireAdminAuth } from './auth-admin.ts';
import {
  broadcastFcmToActiveSubscribers,
  computeNextReminderForSubscription,
  disablePushSubscription,
  getPushStatsSummary,
  getSubscriptionById,
  getVapidPublicKey,
  isFcmDispatcherConfigured,
  isPrayerPushSchedulerRunning,
  readFirebaseAppletConfig,
  sendFcmPushToToken,
  upsertPushSubscription,
  type CalcMethod,
  type SupportedCity,
  type SupportedLang,
} from './fcm-service.ts';

const VALID_CITIES = new Set<SupportedCity>([
  'mecca',
  'paris',
  'brussels',
  'london',
  'casablanca',
  'dakar',
  'montreal',
]);
const VALID_METHODS = new Set<CalcMethod>(['uoif', 'mwl', 'egypt']);
const VALID_LANGS = new Set<SupportedLang>(['fr', 'en', 'ar']);

export function createPushRouter(): express.Router {
  const router = express.Router();

  router.get('/config', async (_req: Request, res: Response) => {
    const appletCfg = readFirebaseAppletConfig();
    const vapidPublicKey = getVapidPublicKey();
    const fcmConfigured = isFcmDispatcherConfigured();
    const stats = await getPushStatsSummary();

    res.json({
      fcmConfigured,
      vapidConfigured: Boolean(vapidPublicKey),
      vapidPublicKey,
      projectId: appletCfg.projectId || '',
      messagingSenderId: appletCfg.messagingSenderId || '',
      databaseId: appletCfg.firestoreDatabaseId || '',
      activeSubscriptions: stats.activeSubscriptions,
      schedulerActive: isPrayerPushSchedulerRunning(),
    });
  });

  router.post('/subscribe', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        subscriptionId?: string;
        deviceKey?: string;
        fcmToken?: string;
        enabled?: boolean;
        selectedCity?: string;
        calcMethod?: string;
        lang?: string;
        advanceMinutes?: number;
        soundEnabled?: boolean;
        timezoneOffsetMinutes?: number;
        platform?: string;
        prayers?: Partial<Record<'fajr' | 'chourouk' | 'dhouhr' | 'asr' | 'maghrib' | 'isha', boolean>>;
      };

      const subscriptionId = (body.subscriptionId || '').trim();
      const deviceKey = (body.deviceKey || '').trim();
      if (!/^[a-zA-Z0-9_-]{16,128}$/.test(subscriptionId)) {
        res.status(400).json({ error: 'invalid_subscription_id' });
        return;
      }
      if (!/^[a-zA-Z0-9_-]{16,128}$/.test(deviceKey)) {
        res.status(400).json({ error: 'invalid_device_key' });
        return;
      }

      const city = VALID_CITIES.has(body.selectedCity as SupportedCity)
        ? (body.selectedCity as SupportedCity)
        : 'paris';
      const calcMethod = VALID_METHODS.has(body.calcMethod as CalcMethod)
        ? (body.calcMethod as CalcMethod)
        : 'mwl';
      const lang = VALID_LANGS.has(body.lang as SupportedLang)
        ? (body.lang as SupportedLang)
        : 'fr';

      const advanceMinutes =
        typeof body.advanceMinutes === 'number' &&
        Number.isInteger(body.advanceMinutes) &&
        body.advanceMinutes >= 0 &&
        body.advanceMinutes <= 60
          ? body.advanceMinutes
          : 0;

      const timezoneOffsetMinutes =
        typeof body.timezoneOffsetMinutes === 'number' &&
        Number.isInteger(body.timezoneOffsetMinutes) &&
        body.timezoneOffsetMinutes >= -840 &&
        body.timezoneOffsetMinutes <= 840
          ? body.timezoneOffsetMinutes
          : -120;

      const fcmToken =
        typeof body.fcmToken === 'string' ? body.fcmToken.trim().slice(0, 512) : '';

      const p = body.prayers || {};
      const saved = await upsertPushSubscription({
        subscriptionId,
        deviceKey,
        fcmToken,
        enabled: Boolean(body.enabled),
        selectedCity: city,
        calcMethod,
        lang,
        advanceMinutes,
        soundEnabled: body.soundEnabled !== false,
        timezoneOffsetMinutes,
        platform: typeof body.platform === 'string' ? body.platform.slice(0, 32) : 'web',
        prayers: {
          fajr: p.fajr !== false,
          chourouk: Boolean(p.chourouk),
          dhouhr: p.dhouhr !== false,
          asr: p.asr !== false,
          maghrib: p.maghrib !== false,
          isha: p.isha !== false,
        },
      });

      const nextReminder = saved.enabled
        ? computeNextReminderForSubscription(saved)
        : null;

      res.status(200).json({
        ok: true,
        subscriptionId: saved.subscriptionId,
        hasFcmToken: Boolean(saved.fcmToken),
        fcmConfigured: isFcmDispatcherConfigured(),
        nextReminder,
      });
    } catch (err: unknown) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to save push subscription',
      });
    }
  });

  router.post('/unsubscribe', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as { subscriptionId?: string; deviceKey?: string };
      const subscriptionId = (body.subscriptionId || '').trim();
      const deviceKey = (body.deviceKey || '').trim();
      if (!subscriptionId) {
        res.status(400).json({ error: 'missing_subscription_id' });
        return;
      }
      const disabled = await disablePushSubscription(subscriptionId, deviceKey || undefined);
      res.json({ ok: true, disabled });
    } catch (err: unknown) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to unsubscribe',
      });
    }
  });

  router.post('/test', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        subscriptionId?: string;
        fcmToken?: string;
        lang?: SupportedLang;
      };
      const lang = VALID_LANGS.has(body.lang as SupportedLang) ? body.lang! : 'fr';

      let token = typeof body.fcmToken === 'string' ? body.fcmToken.trim() : '';
      if (!token && body.subscriptionId) {
        const sub = await getSubscriptionById(body.subscriptionId.trim());
        token = sub?.fcmToken || '';
      }

      const title =
        lang === 'ar'
          ? '🕌 إشعار فوري من Firebase Messaging'
          : lang === 'en'
            ? '🕌 Real-Time Firebase Push Alert'
            : '🕌 Notification Push Firebase en Temps Réel';

      const messageBody =
        lang === 'ar'
          ? 'تم تفعيل تذكيرات مواقيت الصلاة الفورية بنجاح على جهازك.'
          : lang === 'en'
            ? 'Real-time prayer time push reminders are active on this device.'
            : 'Les rappels push des horaires de prière en temps réel sont actifs sur votre appareil.';

      if (!token || !isFcmDispatcherConfigured()) {
        res.json({
          ok: true,
          fcmDispatched: false,
          reason: !isFcmDispatcherConfigured()
            ? 'fcm_server_credentials_missing'
            : 'fcm_token_missing',
        });
        return;
      }

      const result = await sendFcmPushToToken({
        token,
        title,
        body: messageBody,
        data: {
          tag: 'prayer-test-fcm',
          type: 'test',
          url: '/#prayers',
        },
      });

      res.json({
        ok: result.ok,
        fcmDispatched: result.ok,
        messageId: result.messageId,
        error: result.error,
      });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        fcmDispatched: false,
        error: err instanceof Error ? err.message : 'Test push failed',
      });
    }
  });

  router.get('/admin/stats', requireAdminAuth, async (_req: Request, res: Response) => {
    const stats = await getPushStatsSummary();
    res.json({
      fcmConfigured: isFcmDispatcherConfigured(),
      vapidConfigured: Boolean(getVapidPublicKey()),
      ...stats,
    });
  });

  router.post('/admin/broadcast', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as { title?: string; body?: string };
      const title = (body.title || '').trim();
      const messageBody = (body.body || '').trim();
      if (!title || !messageBody) {
        res.status(400).json({ error: 'title_and_body_required' });
        return;
      }
      if (!isFcmDispatcherConfigured()) {
        res.status(503).json({ error: 'fcm_service_account_not_configured' });
        return;
      }
      const report = await broadcastFcmToActiveSubscribers({ title, body: messageBody });
      res.json({ ok: true, ...report });
    } catch (err: unknown) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Broadcast failed',
      });
    }
  });

  return router;
}
