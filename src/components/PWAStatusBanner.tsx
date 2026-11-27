import { RefreshCw, WifiOff, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Language } from '../types';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAStatusBannerProps {
  lang: Language;
}

export default function PWAStatusBanner({ lang }: PWAStatusBannerProps) {
  const isOnline = useOnlineStatus();
  const isAr = lang === 'ar';

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Periodically check for a new version every hour
      setInterval(() => {
        registration.update().catch(() => {});
      }, 60 * 60 * 1000);
    },
    onRegisterError(error) {
      console.warn('PWA Service Worker registration warning:', error);
    },
  });

  const copy = {
    fr: {
      offlineTitle: 'Mode hors connexion',
      offlineDesc: 'Certaines données nécessitent Internet ; les ressources en cache restent disponibles.',
      updateTitle: 'Nouvelle version disponible',
      updateDesc: 'Actualisez pour profiter des dernières améliorations.',
      updateBtn: 'Mettre à jour',
      laterBtn: 'Plus tard',
    },
    en: {
      offlineTitle: 'Offline mode',
      offlineDesc: 'Live data requires an internet connection; cached pages remain available.',
      updateTitle: 'New version available',
      updateDesc: 'Reload to get the latest updates.',
      updateBtn: 'Update now',
      laterBtn: 'Later',
    },
    ar: {
      offlineTitle: 'وضع عدم الاتصال',
      offlineDesc: 'تتطلب البيانات المباشرة اتصالاً بالإنترنت؛ الموارد المحفوظة متاحة حالياً.',
      updateTitle: 'يتوفر تحديث جديد للتطبيق',
      updateDesc: 'أعد التحميل للحصول على أحدث التحسينات.',
      updateBtn: 'تحديث الآن',
      laterBtn: 'لاحقاً',
    },
  }[lang];

  return (
    <>
      {!isOnline && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 z-[85] max-w-xs sm:max-w-sm rounded-2xl bg-[#1A1209]/95 border border-amber-500/45 text-amber-100 px-4 py-3 shadow-2xl backdrop-blur-md flex items-start gap-3"
        >
          <WifiOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <p className="font-bold text-white">{copy.offlineTitle}</p>
            <p className="text-amber-200/85 mt-0.5">{copy.offlineDesc}</p>
          </div>
        </div>
      )}

      {needRefresh && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          role="alert"
          className="fixed bottom-4 right-4 z-[95] max-w-sm w-[calc(100vw-2rem)] rounded-2xl bg-[#1A1209]/95 border border-gold-main/50 text-white p-4 shadow-2xl backdrop-blur-md"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="p-2 rounded-xl bg-emerald-main/30 text-gold-light shrink-0">
                <RefreshCw className="w-4 h-4" />
              </span>
              <div>
                <p className="text-sm font-serif font-bold text-gold-light">{copy.updateTitle}</p>
                <p className="text-xs text-stone-300 mt-0.5">{copy.updateDesc}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              aria-label={copy.laterBtn}
              className="p-1 text-stone-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-stone-200 text-xs font-semibold cursor-pointer"
            >
              {copy.laterBtn}
            </button>
            <button
              type="button"
              onClick={() => void updateServiceWorker(true)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-gold-main hover:bg-gold-light text-ink text-xs font-bold cursor-pointer"
            >
              {copy.updateBtn}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
