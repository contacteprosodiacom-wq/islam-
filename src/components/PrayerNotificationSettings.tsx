import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bell, BellOff, BellRing, Check, CheckCircle2, AlertCircle, 
  Volume2, VolumeX, Sparkles, Clock, ShieldCheck, Play, Loader2, Radio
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
  prayerCitiesData
} from '../lib/prayer-notification-service';
import {
  disableFirebasePushSubscription,
  dispatchRealtimeTestPush,
  fetchPushServerConfig,
  getCachedFcmToken,
  syncFirebasePushSubscription,
} from '../lib/firebase-messaging';

interface PrayerNotificationSettingsProps {
  lang: Language;
  selectedCity?: string;
  calcMethod?: 'uoif' | 'mwl' | 'egypt';
  onSettingsChange?: (settings: SettingsType) => void;
  className?: string;
}

export default function PrayerNotificationSettings({
  lang,
  selectedCity = 'paris',
  calcMethod = 'mwl',
  onSettingsChange,
  className = ''
}: PrayerNotificationSettingsProps) {
  const [settings, setSettings] = useState<SettingsType>(() => loadNotificationSettings());
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [isTesting, setIsTesting] = useState(false);
  const [testStatus, setTestStatus] = useState<'success' | 'failed' | null>(null);
  const [testViaFcm, setTestViaFcm] = useState(false);
  const [isPlayingChime, setIsPlayingChime] = useState(false);
  const [isSyncingPush, setIsSyncingPush] = useState(false);
  const [fcmReady, setFcmReady] = useState(() => Boolean(getCachedFcmToken()));
  const [serverPushEnabled, setServerPushEnabled] = useState(false);

  const syncWithFirebasePush = useCallback(
    async (nextSettings: SettingsType) => {
      setIsSyncingPush(true);
      try {
        if (nextSettings.enabled) {
          const res = await syncFirebasePushSubscription(nextSettings, lang);
          setFcmReady(res.fcmReady);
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

  // Check permission and server push capabilities on mount
  useEffect(() => {
    setPermission(getNotificationPermission());
    fetchPushServerConfig().then((cfg) => {
      setServerPushEnabled(cfg.fcmConfigured);
    });
  }, []);

  // Keep Firebase push subscription synced when parent updates city/method while active
  useEffect(() => {
    setSettings((prev) => {
      if (prev.selectedCity !== selectedCity || prev.calcMethod !== calcMethod) {
        const next = { ...prev, selectedCity, calcMethod };
        saveNotificationSettings(next);
        if (next.enabled) {
          syncWithFirebasePush(next);
        }
        return next;
      }
      return prev;
    });
  }, [selectedCity, calcMethod, syncWithFirebasePush]);

  // Ensure initial sync if user already had notifications enabled
  useEffect(() => {
    if (settings.enabled && getNotificationPermission() === 'granted') {
      syncWithFirebasePush(settings);
    }
    // Run only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle master toggle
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
    if (onSettingsChange) onSettingsChange(next);
    await syncWithFirebasePush(next);
  };

  // Toggle single prayer
  const handleTogglePrayer = (key: 'fajr' | 'chourouk' | 'dhouhr' | 'asr' | 'maghrib' | 'isha') => {
    const next = { ...settings, [key]: !settings[key] };
    setSettings(next);
    saveNotificationSettings(next);
    if (onSettingsChange) onSettingsChange(next);
    if (next.enabled) syncWithFirebasePush(next);
  };

  // Change advance minutes
  const handleAdvanceChange = (minutes: number) => {
    const next = { ...settings, advanceMinutes: minutes };
    setSettings(next);
    saveNotificationSettings(next);
    if (onSettingsChange) onSettingsChange(next);
    if (next.enabled) syncWithFirebasePush(next);
  };

  // Toggle sound
  const handleToggleSound = () => {
    const next = { ...settings, soundEnabled: !settings.soundEnabled };
    setSettings(next);
    saveNotificationSettings(next);
    if (onSettingsChange) onSettingsChange(next);
    if (next.enabled) syncWithFirebasePush(next);
  };

  // Preview sound
  const handleTestSound = () => {
    setIsPlayingChime(true);
    playPrayerChime();
    setTimeout(() => setIsPlayingChime(false), 2000);
  };

  // Send real-time FCM push / browser test notification
  const handleTestNotification = async () => {
    setIsTesting(true);
    setTestStatus(null);
    setTestViaFcm(false);
    const result = await dispatchRealtimeTestPush(lang, settings);
    setPermission(getNotificationPermission());
    setIsTesting(false);
    setTestViaFcm(result.viaFcm);
    setTestStatus(result.ok ? 'success' : 'failed');
    setTimeout(() => setTestStatus(null), 4000);
  };

  // Request browser permission explicitly and register FCM push subscription
  const handleRequestPermission = async () => {
    const res = await requestNotificationPermission();
    setPermission(res);
    if (res === 'granted') {
      const next = { ...settings, enabled: true };
      setSettings(next);
      saveNotificationSettings(next);
      if (onSettingsChange) onSettingsChange(next);
      await syncWithFirebasePush(next);
    }
  };

  // Computed prayer times for display in settings
  const currentTimes = calculatePrayerTimes(selectedCity, calcMethod);

  const prayersList: Array<{ key: 'fajr' | 'chourouk' | 'dhouhr' | 'asr' | 'maghrib' | 'isha'; labelFr: string; labelEn: string; labelAr: string; time: string }> = [
    { key: 'fajr', labelFr: 'Fajr (Aube)', labelEn: 'Fajr (Dawn)', labelAr: 'الفجر', time: currentTimes.fajr },
    { key: 'chourouk', labelFr: 'Chourouk (Lever du soleil)', labelEn: 'Sunrise', labelAr: 'الشروق', time: currentTimes.chourouk },
    { key: 'dhouhr', labelFr: 'Dhouhr (Midi)', labelEn: 'Dhuhr (Noon)', labelAr: 'الظهر', time: currentTimes.dhouhr },
    { key: 'asr', labelFr: 'Asr (Après-midi)', labelEn: 'Asr (Afternoon)', labelAr: 'العصر', time: currentTimes.asr },
    { key: 'maghrib', labelFr: 'Maghrib (Coucher)', labelEn: 'Maghrib (Sunset)', labelAr: 'المغرب', time: currentTimes.maghrib },
    { key: 'isha', labelFr: 'Isha (Nuit)', labelEn: 'Isha (Night)', labelAr: 'العشاء', time: currentTimes.isha }
  ];

  const advanceOptions = [
    { value: 0, labelFr: "À l'heure exacte", labelEn: "At exact time", labelAr: "في الوقت المحدد" },
    { value: 5, labelFr: "5 min avant", labelEn: "5 min before", labelAr: "قبل ٥ دقائق" },
    { value: 10, labelFr: "10 min avant", labelEn: "10 min before", labelAr: "قبل ١٠ دقائق" },
    { value: 15, labelFr: "15 min avant", labelEn: "15 min before", labelAr: "قبل ١٥ دقيقة" }
  ];

  return (
    <div className={`rounded-3xl bg-[#120E0A]/90 border border-gold-main/30 text-white p-5 sm:p-7 shadow-2xl backdrop-blur-xl ${className}`}>
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-2 rounded-xl bg-gold-main/20 text-gold-light border border-gold-main/30">
              <BellRing className="w-4 h-4 text-gold-main" />
            </span>
            <h3 className="text-lg sm:text-xl font-serif font-bold text-white">
              {lang === 'ar' ? 'إشعارات الدفع الفورية لمواقيت الصلاة' : lang === 'en' ? 'Real-Time Prayer Push Notifications' : 'Notifications Push & Rappels des Prières'}
            </h3>
          </div>
          <p className="text-xs text-stone-400 font-sans">
            {lang === 'ar'
              ? 'تلقي تذكيرات فورية عبر Firebase Messaging عند دخول أوقات الصلاة المختارة'
              : lang === 'en'
                ? 'Receive real-time Firebase Messaging push alerts when your selected prayer times arrive'
                : 'Recevez des rappels push en temps réel via Firebase Messaging aux horaires de prière choisis'}
          </p>
        </div>

        {/* MASTER SWITCH */}
        <div className="flex items-center gap-3 shrink-0">
          {isSyncingPush && <Loader2 className="w-4 h-4 text-gold-main animate-spin" />}
          <span className="text-xs font-semibold text-stone-300">
            {settings.enabled
              ? (lang === 'ar' ? 'التنبيهات مفعلة' : lang === 'en' ? 'Reminders active' : 'Rappels actifs')
              : (lang === 'ar' ? 'التنبيهات معطلة' : lang === 'en' ? 'Reminders off' : 'Rappels désactivés')}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={settings.enabled}
            onClick={handleToggleMaster}
            className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-gold-main ${
              settings.enabled ? 'bg-gold-main' : 'bg-white/20'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-ink shadow-lg ring-0 transition duration-200 ease-in-out ${
                settings.enabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* PERMISSION & FIREBASE MESSAGING STATUS BANNER */}
      <div className="mb-6">
        {permission === 'unsupported' ? (
          <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/30 text-amber-200 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              {lang === 'ar'
                ? 'متصفحك الحالي لا يدعم إشعارات الدفع الفورية.'
                : lang === 'en'
                  ? 'Your current browser does not support push notifications.'
                  : 'Votre navigateur actuel ne supporte pas les notifications push.'}
            </span>
          </div>
        ) : permission === 'denied' ? (
          <div className="p-3.5 rounded-2xl bg-red-950/40 border border-red-500/30 text-red-200 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <BellOff className="w-4 h-4 text-red-400 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'تم حظر الإشعارات في إعدادات المتصفح. يرجى النقر على قفل شريط العنوان والسماح بالإشعارات.'
                  : lang === 'en'
                    ? 'Notifications are blocked by your browser. Click the padlock icon in the address bar to allow notifications.'
                    : 'Notifications bloquées par votre navigateur. Cliquez sur le cadenas à côté de l\'URL pour autoriser les notifications.'}
              </span>
            </div>
          </div>
        ) : permission === 'granted' ? (
          <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {fcmReady && serverPushEnabled
                  ? (lang === 'ar'
                      ? 'إشعارات Firebase Push الفورية مفعلة وجاهزة حتى في الخلفية.'
                      : lang === 'en'
                        ? 'Firebase Messaging real-time push is active (foreground & background).'
                        : 'Push Firebase Messaging actif en temps réel (premier plan et arrière-plan).')
                  : (lang === 'ar'
                      ? 'تم تفعيل الإشعارات على جهازك مع مزامنة التفضيلات في السحابة.'
                      : lang === 'en'
                        ? 'Browser alerts granted and preferences synced with Firebase.'
                        : 'Autorisation accordée : vos rappels temps réel sont synchronisés avec Firebase.')}
              </span>
            </div>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-mono px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1">
              <Radio className="w-3 h-3" />
              {fcmReady ? 'FCM PUSH ACTIF' : 'TEMPS RÉEL ACTIF'}
            </span>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-gold-main/10 border border-gold-main/30 text-gold-light text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-gold-main shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'يتطلب المتصفح إذنك لتفعيل إشعارات الدفع الفورية لأوقات الصلاة.'
                  : lang === 'en'
                    ? 'Allow browser permission to receive real-time push prayer reminders.'
                    : 'Autorisez les notifications pour activer les rappels push Firebase en temps réel.'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleRequestPermission}
              className="px-3 py-1.5 rounded-xl bg-gold-main hover:bg-gold-light text-ink font-bold text-xs transition-colors cursor-pointer shrink-0 shadow-md"
            >
              {lang === 'ar' ? 'تفعيل الإشعارات' : lang === 'en' ? 'Allow' : 'Autoriser'}
            </button>
          </div>
        )}
      </div>

      {/* DETAILED PRAYERS TOGGLES GRID */}
      <div className="space-y-6">
        
        {/* Step 1: Prayer selection */}
        <div>
          <label className="block text-xs font-serif font-bold uppercase tracking-wider text-stone-300 mb-3">
            {lang === 'ar' ? '١. اختيار الصلوات المراد التذكير بها :' : '1. Choisir les prières à notifier :'}
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {prayersList.map((p) => {
              const isChecked = settings[p.key];
              return (
                <div
                  key={p.key}
                  onClick={() => handleTogglePrayer(p.key)}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    isChecked
                      ? 'bg-gradient-to-b from-gold-main/20 via-emerald-950/30 to-black/40 border-gold-main shadow-md'
                      : 'bg-white/5 border-white/10 opacity-60 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-bold text-gold-light">
                      {p.time}
                    </span>
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                      isChecked ? 'bg-gold-main text-ink font-bold' : 'bg-white/10 text-transparent'
                    }`}>
                      ✓
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-serif font-bold text-white leading-tight">
                      {lang === 'ar' ? p.labelAr : lang === 'en' ? p.labelEn : p.labelFr.split(' ')[0]}
                    </p>
                    <p className="text-[10px] text-stone-400 font-amiri" dir="rtl">
                      {p.labelAr}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step 2: Reminder Advance Timing */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-white/10">
          
          <div>
            <label className="block text-xs font-serif font-bold uppercase tracking-wider text-stone-300 mb-2.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-gold-main" />
              <span>{lang === 'ar' ? '٢. وقت التذكير بالصلاة :' : '2. Moment du rappel :'}</span>
            </label>

            <div className="grid grid-cols-2 gap-2">
              {advanceOptions.map((opt) => {
                const isSelected = settings.advanceMinutes === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleAdvanceChange(opt.value)}
                    className={`py-2 px-3 rounded-xl border text-xs font-sans transition-all cursor-pointer ${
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

          {/* Step 3: Sound Alert Settings */}
          <div>
            <label className="block text-xs font-serif font-bold uppercase tracking-wider text-stone-300 mb-2.5 flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-gold-main" />
              <span>{lang === 'ar' ? '٣. التنبيه الصوتي (أذان / نغمة هادئة) :' : '3. Signal sonore :'}</span>
            </label>

            <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleSound}
                  className={`p-2 rounded-lg transition-colors cursor-pointer ${
                    settings.soundEnabled ? 'bg-gold-main/20 text-gold-light' : 'bg-white/10 text-stone-400'
                  }`}
                >
                  {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <div>
                  <p className="text-xs font-bold text-white">
                    {settings.soundEnabled
                      ? (lang === 'ar' ? 'الصوت مفعّل' : 'Signal sonore actif')
                      : (lang === 'ar' ? 'وضع صامت' : 'Mode silencieux')}
                  </p>
                  <p className="text-[11px] text-stone-400">
                    {lang === 'ar' ? 'نغمة هادئة ومريحة' : 'Carillon apaisant sans fichier lourd'}
                  </p>
                </div>
              </div>

              {settings.soundEnabled && (
                <button
                  type="button"
                  onClick={handleTestSound}
                  disabled={isPlayingChime}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-stone-200 text-xs flex items-center gap-1 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                  title="Écouter le carillon"
                >
                  <Play className={`w-3 h-3 ${isPlayingChime ? 'animate-spin' : ''}`} />
                  <span>{lang === 'ar' ? 'تجربة' : 'Tester'}</span>
                </button>
              )}
            </div>
          </div>

        </div>

        {/* BOTTOM ACTION: TEST NOTIFICATION BUTTON */}
        <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-stone-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-gold-main" />
            <span>
              {lang === 'ar'
                ? `المدينة المختارة: ${prayerCitiesData[selectedCity]?.names[lang] || selectedCity}`
                : `Ville configurée : ${prayerCitiesData[selectedCity]?.names[lang] || selectedCity}`}
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {testStatus === 'success' && (
              <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1 animate-fadeIn">
                <Check className="w-4 h-4" />
                <span>
                  {testViaFcm
                    ? lang === 'ar'
                      ? 'تم إرسال إشعار Firebase !'
                      : lang === 'en'
                        ? 'Firebase push sent!'
                        : 'Push Firebase envoyé !'
                    : lang === 'ar'
                      ? 'تم إرسال التنبيه !'
                      : lang === 'en'
                        ? 'Notification sent!'
                        : 'Notification envoyée !'}
                </span>
              </span>
            )}
            {testStatus === 'failed' && (
              <span className="text-xs text-red-400 font-semibold flex items-center gap-1 animate-fadeIn">
                <AlertCircle className="w-4 h-4" />
                <span>{lang === 'ar' ? 'فشل الإرسال (تحقق من الأذونات)' : 'Échec (vérifiez les permissions)'}</span>
              </span>
            )}

            <button
              type="button"
              onClick={handleTestNotification}
              disabled={isTesting}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-gold-main to-gold-light hover:from-gold-light hover:to-gold-main text-ink font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md active:scale-95 disabled:opacity-50"
            >
              <Bell className="w-3.5 h-3.5 fill-current" />
              <span>
                {isTesting
                  ? (lang === 'ar' ? 'جاري الإرسال...' : 'Envoi...')
                  : (lang === 'ar' ? 'إرسال إشعار تجريبي' : 'Tester une notification')}
              </span>
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
