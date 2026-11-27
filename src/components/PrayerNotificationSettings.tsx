import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Check,
  CheckCircle2,
  AlertCircle,
  Volume2,
  VolumeX,
  Clock,
  ShieldCheck,
  Play,
  Loader2,
  RefreshCw,
  CalendarClock,
  Smartphone,
} from 'lucide-react';
import { Language } from '../types';
import {
  PrayerNotificationSettings as SettingsType,
  loadNotificationSettings,
  saveNotificationSettings,
  getNotificationPermission,
  requestNotificationPermission,
  playPrayerChime,
  calculatePrayerTimes,
  getNextScheduledPrayerReminder,
  prayerCitiesData,
} from '../lib/prayer-notification-service';
import {
  disableFirebasePushSubscription,
  dispatchRealtimeTestPush,
  fetchPushServerConfig,
  getCachedFcmToken,
  getMessagingServiceWorkerStatus,
  syncFirebasePushSubscription,
} from '../lib/firebase-messaging';

interface PrayerNotificationSettingsProps {
  lang: Language;
  selectedCity?: string;
  calcMethod?: 'uoif' | 'mwl' | 'egypt';
  onSettingsChange?: (settings: SettingsType) => void;
  className?: string;
}

type PrayerToggleKey = 'fajr' | 'chourouk' | 'dhouhr' | 'asr' | 'maghrib' | 'isha';

export default function PrayerNotificationSettings({
  lang,
  selectedCity = 'paris',
  calcMethod = 'mwl',
  onSettingsChange,
  className = '',
}: PrayerNotificationSettingsProps) {
  const [settings, setSettings] = useState<SettingsType>(() => loadNotificationSettings());
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [swRegistered, setSwRegistered] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testStatus, setTestStatus] = useState<'success' | 'failed' | null>(null);
  const [testViaFcm, setTestViaFcm] = useState(false);
  const [isPlayingChime, setIsPlayingChime] = useState(false);
  const [isSyncingPush, setIsSyncingPush] = useState(false);
  const [fcmReady, setFcmReady] = useState(() => Boolean(getCachedFcmToken()));
  const [vapidConfigured, setVapidConfigured] = useState(false);
  const [serverPushEnabled, setServerPushEnabled] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const isAr = lang === 'ar';

  const syncWithFirebasePush = useCallback(
    async (nextSettings: SettingsType) => {
      setIsSyncingPush(true);
      try {
        if (nextSettings.enabled) {
          const res = await syncFirebasePushSubscription(nextSettings, lang);
          setFcmReady(res.fcmReady);
          setSwRegistered(res.swRegistered);
          setVapidConfigured(res.vapidConfigured);
          setServerPushEnabled(res.serverFcmConfigured);
        } else {
          await disableFirebasePushSubscription(nextSettings, lang);
          setFcmReady(false);
        }
      } finally {
        setIsSyncingPush(false);
      }
    },
    [lang],
  );

  // Check permission, Service Worker, and server FCM capabilities on mount
  useEffect(() => {
    setPermission(getNotificationPermission());
    fetchPushServerConfig().then((cfg) => {
      setServerPushEnabled(cfg.fcmConfigured);
      setVapidConfigured(cfg.vapidConfigured);
    });
    getMessagingServiceWorkerStatus().then((sw) => {
      setSwRegistered(sw.registered);
    });
  }, []);

  // Keep next-reminder countdown fresh every 30s
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  // Keep Firebase push subscription synced when parent updates city/method while active
  useEffect(() => {
    setSettings((prev) => {
      if (prev.selectedCity !== selectedCity || prev.calcMethod !== calcMethod) {
        const next = { ...prev, selectedCity, calcMethod };
        saveNotificationSettings(next);
        if (next.enabled) {
          void syncWithFirebasePush(next);
        }
        return next;
      }
      return prev;
    });
  }, [selectedCity, calcMethod, syncWithFirebasePush]);

  // Initial sync if user already had notifications enabled
  useEffect(() => {
    if (settings.enabled && getNotificationPermission() === 'granted') {
      void syncWithFirebasePush(settings);
    }
    // Run only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleMaster = async () => {
    if (!settings.enabled) {
      if (permission !== 'granted') {
        const res = await requestNotificationPermission();
        setPermission(res);
        if (res !== 'granted') {
          return;
        }
      }
    }

    const next = { ...settings, enabled: !settings.enabled };
    setSettings(next);
    saveNotificationSettings(next);
    onSettingsChange?.(next);
    await syncWithFirebasePush(next);
  };

  const handleTogglePrayer = (key: PrayerToggleKey) => {
    const next = { ...settings, [key]: !settings[key] };
    setSettings(next);
    saveNotificationSettings(next);
    onSettingsChange?.(next);
    if (next.enabled) void syncWithFirebasePush(next);
  };

  const handleAdvanceChange = (minutes: number) => {
    const next = { ...settings, advanceMinutes: minutes };
    setSettings(next);
    saveNotificationSettings(next);
    onSettingsChange?.(next);
    if (next.enabled) void syncWithFirebasePush(next);
  };

  const handleToggleSound = () => {
    const next = { ...settings, soundEnabled: !settings.soundEnabled };
    setSettings(next);
    saveNotificationSettings(next);
    onSettingsChange?.(next);
    if (next.enabled) void syncWithFirebasePush(next);
  };

  const handleTestSound = () => {
    setIsPlayingChime(true);
    playPrayerChime();
    setTimeout(() => setIsPlayingChime(false), 2000);
  };

  const handleTestNotification = async () => {
    setIsTesting(true);
    setTestStatus(null);
    setTestViaFcm(false);
    const result = await dispatchRealtimeTestPush(lang, settings);
    setPermission(getNotificationPermission());
    const sw = await getMessagingServiceWorkerStatus();
    setSwRegistered(sw.registered);
    setIsTesting(false);
    setTestViaFcm(result.viaFcm);
    setTestStatus(result.ok ? 'success' : 'failed');
    setTimeout(() => setTestStatus(null), 5000);
  };

  const handleRequestPermission = async () => {
    const res = await requestNotificationPermission();
    setPermission(res);
    if (res === 'granted') {
      const next = { ...settings, enabled: true };
      setSettings(next);
      saveNotificationSettings(next);
      onSettingsChange?.(next);
      await syncWithFirebasePush(next);
    }
  };

  const currentTimes = useMemo(
    () => calculatePrayerTimes(selectedCity, calcMethod),
    [selectedCity, calcMethod],
  );

  const nextReminder = useMemo(
    () => getNextScheduledPrayerReminder(settings, lang, new Date(nowTick)),
    [settings, lang, nowTick],
  );

  const enabledCount = useMemo(() => {
    const keys: PrayerToggleKey[] = ['fajr', 'chourouk', 'dhouhr', 'asr', 'maghrib', 'isha'];
    return keys.filter((k) => settings[k]).length;
  }, [settings]);

  const formatRemaining = (totalMins: number) => {
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    if (lang === 'ar') {
      return h > 0 ? `بعد ${h} س ${m} د` : `بعد ${m} دقيقة`;
    }
    if (lang === 'en') {
      return h > 0 ? `in ${h}h ${String(m).padStart(2, '0')}m` : `in ${m} min`;
    }
    return h > 0 ? `dans ${h}h ${String(m).padStart(2, '0')}m` : `dans ${m} min`;
  };

  const prayersList: Array<{
    key: PrayerToggleKey;
    labelFr: string;
    labelEn: string;
    labelAr: string;
    time: string;
  }> = [
    { key: 'fajr', labelFr: 'Fajr', labelEn: 'Fajr', labelAr: 'الفجر', time: currentTimes.fajr },
    { key: 'chourouk', labelFr: 'Chourouk', labelEn: 'Sunrise', labelAr: 'الشروق', time: currentTimes.chourouk },
    { key: 'dhouhr', labelFr: 'Dhouhr', labelEn: 'Dhuhr', labelAr: 'الظهر', time: currentTimes.dhouhr },
    { key: 'asr', labelFr: 'Asr', labelEn: 'Asr', labelAr: 'العصر', time: currentTimes.asr },
    { key: 'maghrib', labelFr: 'Maghrib', labelEn: 'Maghrib', labelAr: 'المغرب', time: currentTimes.maghrib },
    { key: 'isha', labelFr: 'Isha', labelEn: 'Isha', labelAr: 'العشاء', time: currentTimes.isha },
  ];

  const advanceOptions = [
    { value: 0, labelFr: "À l'heure exacte", labelEn: 'At exact time', labelAr: 'في الوقت المحدد' },
    { value: 5, labelFr: '5 min avant', labelEn: '5 min before', labelAr: 'قبل ٥ دقائق' },
    { value: 10, labelFr: '10 min avant', labelEn: '10 min before', labelAr: 'قبل ١٠ دقائق' },
    { value: 15, labelFr: '15 min avant', labelEn: '15 min before', labelAr: 'قبل ١٥ دقيقة' },
  ];

  const cityName = prayerCitiesData[selectedCity]?.names[lang] || selectedCity;

  return (
    <section
      dir={isAr ? 'rtl' : 'ltr'}
      aria-label={
        lang === 'ar'
          ? 'إعدادات إشعارات مواقيت الصلاة'
          : lang === 'en'
            ? 'Prayer Push Notification Settings'
            : 'Paramètres des notifications push des prières'
      }
      className={`rounded-3xl bg-[#120E0A]/95 border border-gold-main/30 text-white p-5 sm:p-7 shadow-2xl backdrop-blur-xl ${className}`}
    >
      {/* HEADER & MASTER SWITCH */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5 mb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-gold-main/15 text-gold-light border border-gold-main/30 shrink-0">
              <BellRing className="w-4 h-4 text-gold-main" />
            </span>
            <h3 className="text-lg sm:text-xl font-serif font-bold text-white">
              {lang === 'ar'
                ? 'إشعارات الدفع الفورية لمواقيت الصلاة (FCM)'
                : lang === 'en'
                  ? 'Daily Prayer Web Push Notifications (FCM)'
                  : 'Notifications Push Web des Prières (FCM)'}
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-stone-400 font-sans leading-relaxed">
            {lang === 'ar'
              ? 'فعّل تذكيرات مواقيت الصلاة اليومية عبر Firebase Cloud Messaging مع مزامنة التفضيلات تلقائياً.'
              : lang === 'en'
                ? 'Receive daily prayer reminders powered by Firebase Cloud Messaging with automatic preference sync.'
                : 'Recevez vos rappels quotidiens aux horaires de prière via Firebase Cloud Messaging, synchronisés sur votre appareil.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
          {isSyncingPush && <Loader2 className="w-4 h-4 text-gold-main animate-spin" />}
          <span className="text-xs font-semibold text-stone-200">
            {settings.enabled
              ? lang === 'ar'
                ? 'التنبيهات مفعلة'
                : lang === 'en'
                  ? 'Reminders active'
                  : 'Rappels actifs'
              : lang === 'ar'
                ? 'التنبيهات معطلة'
                : lang === 'en'
                  ? 'Reminders off'
                  : 'Rappels désactivés'}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={settings.enabled}
            aria-label={
              lang === 'ar'
                ? 'تفعيل أو تعطيل تذكيرات الصلاة'
                : lang === 'en'
                  ? 'Toggle daily prayer reminders'
                  : 'Activer ou désactiver les rappels de prière'
            }
            onClick={handleToggleMaster}
            className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gold-main ${
              settings.enabled ? 'bg-gold-main' : 'bg-white/20'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-ink shadow-md transition duration-200 ${
                settings.enabled
                  ? isAr
                    ? '-translate-x-6'
                    : 'translate-x-6'
                  : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* PERMISSION & DELIVERY STATUS */}
      <div className="space-y-3 mb-6">
        {permission === 'unsupported' ? (
          <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/30 text-amber-200 text-xs sm:text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              {lang === 'ar'
                ? 'متصفحك الحالي لا يدعم واجهة إشعارات الويب (Web Push).'
                : lang === 'en'
                  ? 'Your current browser does not support Web Push notifications.'
                  : 'Votre navigateur actuel ne prend pas en charge les notifications Push Web.'}
            </span>
          </div>
        ) : permission === 'denied' ? (
          <div className="p-4 rounded-2xl bg-red-950/40 border border-red-500/30 text-red-200 text-xs sm:text-sm flex items-start gap-2.5">
            <BellOff className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>
              {lang === 'ar'
                ? 'تم حظر الإشعارات في إعدادات المتصفح. انقر على أيقونة القفل بجانب الرابط واسمح بالإشعارات ثم أعد المحاولة.'
                : lang === 'en'
                  ? 'Notifications are blocked in your browser settings. Click the padlock icon in the address bar to allow them.'
                  : "Les notifications sont bloquées dans votre navigateur. Cliquez sur l'icône de cadenas dans la barre d'adresse pour les autoriser."}
            </span>
          </div>
        ) : permission === 'granted' ? (
          <div className="p-4 rounded-2xl bg-emerald-950/35 border border-emerald-500/30 text-emerald-100 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-white">
                  {fcmReady && serverPushEnabled
                    ? lang === 'ar'
                      ? 'إشعارات Firebase Cloud Messaging نشطة (في الواجهة والخلفية)'
                      : lang === 'en'
                        ? 'Firebase Cloud Messaging Web Push active (foreground & background)'
                        : 'Push Web Firebase Cloud Messaging actif (premier plan et arrière-plan)'
                    : lang === 'ar'
                      ? 'إشعارات المتصفح و Service Worker نشطة ومزامنة مع Firebase'
                      : lang === 'en'
                        ? 'Browser & Service Worker reminders active and synced with Firebase'
                        : 'Rappels navigateur et Service Worker actifs, synchronisés avec Firebase'}
                </p>
                <p className="text-[11px] text-emerald-200/80">
                  {fcmReady && serverPushEnabled
                    ? lang === 'ar'
                      ? 'تم تسجيل رمز FCM الخاص بجهازك في السحابة لإرسال التذكيرات التلقائية.'
                      : lang === 'en'
                        ? 'Device FCM token is registered for automated daily prayer push delivery.'
                        : 'Jeton FCM enregistré sur votre appareil pour la livraison automatique des rappels quotidiens.'
                    : lang === 'ar'
                      ? 'تعمل التنبيهات عبر Service Worker حالياً. لتفعيل الإرسال السحابي في الخلفية عند إغلاق التبويب، أضف مفاتيح FCM في إعدادات الخادم.'
                      : lang === 'en'
                        ? 'Active via Service Worker while the app is open. Server-side background FCM push enables automatically once VAPID and service account keys are set.'
                        : "Actif via le Service Worker lorsque l'application est ouverte. L'envoi push en arrière-plan s'active automatiquement dès que les clés serveur FCM sont configurées."}
                </p>
              </div>
            </div>

            {settings.enabled && (
              <button
                type="button"
                onClick={() => void syncWithFirebasePush(settings)}
                disabled={isSyncingPush}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-emerald-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingPush ? 'animate-spin' : ''}`} />
                <span>
                  {lang === 'ar' ? 'تحديث المزامنة' : lang === 'en' ? 'Sync token' : 'Synchroniser'}
                </span>
              </button>
            )}
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-gold-main/10 border border-gold-main/30 text-gold-light text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-gold-main shrink-0 mt-0.5" />
              <span>
                {lang === 'ar'
                  ? 'اسمح بإذن الإشعارات في المتصفح لتسجيل جهازك في تذكيرات مواقيت الصلاة اليومية.'
                  : lang === 'en'
                    ? 'Grant browser notification permission to register this device for daily prayer reminders.'
                    : 'Autorisez les notifications du navigateur pour inscrire cet appareil aux rappels quotidiens des prières.'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleRequestPermission}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-gold-main hover:bg-gold-light text-ink font-bold text-xs transition-colors cursor-pointer shrink-0 shadow-md"
            >
              {lang === 'ar' ? 'تفعيل الإشعارات' : lang === 'en' ? 'Enable notifications' : 'Autoriser les rappels'}
            </button>
          </div>
        )}

        {/* NEXT SCHEDULED REMINDER SUMMARY */}
        {settings.enabled && nextReminder && (
          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-emerald-main/20 text-emerald-light border border-emerald-main/30 shrink-0">
                <CalendarClock className="w-4 h-4" />
              </span>
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-stone-400">
                  {lang === 'ar'
                    ? 'التذكير القادم المجدول'
                    : lang === 'en'
                      ? 'Next scheduled reminder'
                      : 'Prochain rappel programmé'}
                </p>
                <p className="text-sm font-serif font-bold text-white">
                  {nextReminder.prayerLabel}{' '}
                  <span className="font-mono tabular-nums text-gold-light">
                    ({nextReminder.prayerTime})
                  </span>
                  {settings.advanceMinutes > 0 && (
                    <span className="text-xs font-sans font-normal text-stone-300 ms-2">
                      {lang === 'ar'
                        ? `التنبيه عند ${nextReminder.alertTime}`
                        : lang === 'en'
                          ? `Alert at ${nextReminder.alertTime}`
                          : `Alerte à ${nextReminder.alertTime}`}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="text-xs font-mono tabular-nums text-emerald-light font-semibold sm:text-end">
              {formatRemaining(nextReminder.minutesRemaining)}
            </div>
          </div>
        )}
      </div>

      {/* DETAILED SETTINGS */}
      <div className="space-y-6">
        {/* Step 1: Prayer selection */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-serif font-bold uppercase tracking-wider text-stone-300">
              {lang === 'ar'
                ? '١. اختيار الصلوات المراد التذكير بها :'
                : lang === 'en'
                  ? '1. Select prayers to notify:'
                  : '1. Choisir les prières à notifier :'}
            </span>
            <span className="text-xs font-mono tabular-nums text-stone-400">
              {enabledCount}/6
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {prayersList.map((p) => {
              const isChecked = settings[p.key];
              return (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={isChecked}
                  onClick={() => handleTogglePrayer(p.key)}
                  className={`min-h-[80px] p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between text-start focus:outline-none focus:ring-2 focus:ring-gold-main ${
                    isChecked
                      ? 'bg-gradient-to-b from-gold-main/20 via-emerald-950/35 to-black/40 border-gold-main shadow-md'
                      : 'bg-white/5 border-white/10 opacity-65 hover:opacity-100'
                  }`}
                >
                  <div className="w-full flex items-center justify-between mb-1.5">
                    <span className="font-mono tabular-nums text-xs font-bold text-gold-light">
                      {p.time}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center ${
                        isChecked ? 'bg-gold-main text-ink' : 'bg-white/10 text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-serif font-bold text-white leading-tight">
                      {lang === 'ar' ? p.labelAr : lang === 'en' ? p.labelEn : p.labelFr}
                    </p>
                    <p className="text-[11px] text-stone-400 font-amiri" dir="rtl">
                      {p.labelAr}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2 & 3: Advance Timing & Sound Alert */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
          <div>
            <div className="text-xs font-serif font-bold uppercase tracking-wider text-stone-300 mb-2.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-gold-main" />
              <span>
                {lang === 'ar'
                  ? '٢. وقت التذكير بالصلاة :'
                  : lang === 'en'
                    ? '2. Reminder timing:'
                    : '2. Moment du rappel :'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {advanceOptions.map((opt) => {
                const isSelected = settings.advanceMinutes === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleAdvanceChange(opt.value)}
                    className={`min-h-[44px] py-2 px-3 rounded-xl border text-xs font-sans transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gold-main text-ink font-bold border-gold-main shadow-md'
                        : 'bg-white/5 hover:bg-white/10 text-stone-300 border-white/10'
                    }`}
                  >
                    {lang === 'ar' ? opt.labelAr : lang === 'en' ? opt.labelEn : opt.labelFr}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-serif font-bold uppercase tracking-wider text-stone-300 mb-2.5 flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-gold-main" />
              <span>
                {lang === 'ar'
                  ? '٣. التنبيه الصوتي :'
                  : lang === 'en'
                    ? '3. Alert chime:'
                    : '3. Signal sonore :'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-white/10 min-h-[68px]">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleSound}
                  aria-label={
                    lang === 'ar'
                      ? 'تبديل الصوت'
                      : lang === 'en'
                        ? 'Toggle chime sound'
                        : 'Activer ou couper le carillon'
                  }
                  className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    settings.soundEnabled
                      ? 'bg-gold-main/20 text-gold-light'
                      : 'bg-white/10 text-stone-400'
                  }`}
                >
                  {settings.soundEnabled ? (
                    <Volume2 className="w-4 h-4" />
                  ) : (
                    <VolumeX className="w-4 h-4" />
                  )}
                </button>
                <div>
                  <p className="text-xs font-bold text-white">
                    {settings.soundEnabled
                      ? lang === 'ar'
                        ? 'الصوت مفعّل'
                        : lang === 'en'
                          ? 'Chime enabled'
                          : 'Signal sonore actif'
                      : lang === 'ar'
                        ? 'وضع صامت'
                        : lang === 'en'
                          ? 'Silent mode'
                          : 'Mode silencieux'}
                  </p>
                  <p className="text-[11px] text-stone-400">
                    {lang === 'ar'
                      ? 'نغمة هادئة عند التذكير'
                      : lang === 'en'
                        ? 'Gentle chime on foreground alert'
                        : 'Carillon apaisant intégré'}
                  </p>
                </div>
              </div>

              {settings.soundEnabled && (
                <button
                  type="button"
                  onClick={handleTestSound}
                  disabled={isPlayingChime}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-stone-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  <Play className={`w-3 h-3 ${isPlayingChime ? 'animate-spin' : ''}`} />
                  <span>{lang === 'ar' ? 'تجربة' : lang === 'en' ? 'Preview' : 'Écouter'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* BOTTOM FOOTER: DEVICE SUMMARY + TEST NOTIFICATION ACTION */}
        <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-stone-400 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-gold-main" />
              <span>
                {lang === 'ar'
                  ? `المدينة: ${cityName}`
                  : lang === 'en'
                    ? `City: ${cityName}`
                    : `Ville : ${cityName}`}
              </span>
            </span>
            <span className="text-stone-500">
              {swRegistered
                ? lang === 'ar'
                  ? 'Service Worker جاهز'
                  : lang === 'en'
                    ? 'Service Worker ready'
                    : 'Service Worker prêt'
                : vapidConfigured
                  ? lang === 'ar'
                    ? 'بانتظار التفعيل'
                    : lang === 'en'
                      ? 'Ready to activate'
                      : 'Prêt à activer'
                  : lang === 'ar'
                    ? 'الوضع المحلي + Firebase'
                    : lang === 'en'
                      ? 'Local + Firebase sync'
                      : 'Synchronisation Firebase active'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            {testStatus === 'success' && (
              <span className="text-xs text-emerald-400 font-semibold flex items-center justify-center gap-1">
                <Check className="w-4 h-4" />
                <span>
                  {testViaFcm
                    ? lang === 'ar'
                      ? 'تم إرسال إشعار Firebase !'
                      : lang === 'en'
                        ? 'Firebase push sent!'
                        : 'Push Firebase envoyé !'
                    : lang === 'ar'
                      ? 'تم إرسال التنبيه التجريبي !'
                      : lang === 'en'
                        ? 'Test notification sent!'
                        : 'Notification test envoyée !'}
                </span>
              </span>
            )}
            {testStatus === 'failed' && (
              <span className="text-xs text-red-400 font-semibold flex items-center justify-center gap-1">
                <AlertCircle className="w-4 h-4" />
                <span>
                  {lang === 'ar'
                    ? 'تعذر الإرسال (تحقق من إذن الإشعارات)'
                    : lang === 'en'
                      ? 'Failed (check notification permission)'
                      : 'Échec (vérifiez les permissions)'}
                </span>
              </span>
            )}

            <button
              type="button"
              onClick={handleTestNotification}
              disabled={isTesting || permission === 'unsupported' || permission === 'denied'}
              className="min-h-[44px] w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-gold-main to-gold-light hover:from-gold-light hover:to-gold-main text-ink font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md active:scale-95 disabled:opacity-50"
            >
              {isTesting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Bell className="w-3.5 h-3.5 fill-current" />
              )}
              <span>
                {isTesting
                  ? lang === 'ar'
                    ? 'جاري الإرسال...'
                    : lang === 'en'
                      ? 'Sending...'
                      : 'Envoi...'
                  : lang === 'ar'
                    ? 'إرسال إشعار تجريبي'
                    : lang === 'en'
                      ? 'Send test notification'
                      : 'Tester une notification'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
