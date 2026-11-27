import { useEffect, useState } from 'react';
import { Download, Share, PlusSquare, Smartphone, Laptop, X, CheckCircle2 } from 'lucide-react';
import { Language } from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'navbar' | 'mobile-drawer' | 'banner';
  onActionComplete?: () => void;
}

const DISMISS_STORAGE_KEY = 'pwa_install_banner_dismissed_at_v1';
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function isBannerDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < DISMISS_TTL_MS;
  } catch {
    return false;
  }
}

export default function PWAInstallButton({
  lang,
  variant = 'navbar',
  onActionComplete,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isMacSafari, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(() => isBannerDismissed());
  const [bannerReady, setBannerReady] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);

  const isAr = lang === 'ar';

  useEffect(() => {
    if (variant !== 'banner') return;
    const timer = setTimeout(() => setBannerReady(true), 3500);
    return () => clearTimeout(timer);
  }, [variant]);

  useEffect(() => {
    if (!showGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  // Never show install UI if app is already installed in standalone mode
  if (isInstalled && !installSuccess) {
    return null;
  }

  const labels = {
    fr: {
      shortBtn: 'Installer',
      fullBtn: "Installer l'application",
      bannerTitle: 'Installer Islam avec Aboubakar',
      bannerDesc: 'Accédez rapidement au Coran, aux horaires de prières et aux Hadiths comme une application.',
      bannerCta: "Installer l'application",
      close: 'Fermer',
      installedMsg: 'Application installée',
      modalTitleIOS: 'Installer sur iPhone / iPad',
      modalTitleMac: 'Installer sur Mac (Safari)',
      modalTitleDesktop: "Installer l'application",
      iosStep1Title: '1. Appuyez sur Partager',
      iosStep1Desc: "Dans la barre Safari en bas (ou en haut sur iPad), touchez l'icône de partage.",
      iosStep2Title: "2. Choisissez « Sur l'écran d'accueil »",
      iosStep2Desc: "Faites défiler les options et appuyez sur « Sur l'écran d'accueil ».",
      iosStep3Title: '3. Confirmez avec « Ajouter »',
      iosStep3Desc: "L'application s'ouvrira ensuite en plein écran depuis votre écran d'accueil.",
      macStep1Title: '1. Ouvrez le menu Fichier de Safari',
      macStep1Desc: "Dans la barre de menu macOS, cliquez sur « Fichier » puis « Ajouter au Dock… ».",
      macStep2Title: '2. Cliquez sur Ajouter',
      macStep2Desc: "L'application apparaîtra directement dans votre Dock macOS.",
      desktopStep1Title: isAndroid
        ? '1. Ouvrez le menu du navigateur (⋮)'
        : "1. Cliquez sur l'icône d'installation",
      desktopStep1Desc: isAndroid
        ? "Touchez le menu ⋮ en haut à droite de Chrome ou Edge, puis choisissez « Installer l'application » ou « Ajouter à l'écran d'accueil »."
        : "Dans la barre d'adresse de Chrome ou Edge (à droite), cliquez sur l'icône d'installation d'application ou ouvrez le menu ⋮ → « Installer Islam avec Aboubakar ».",
      desktopStep2Title: '2. Confirmez Installation',
      desktopStep2Desc: "L'application s'ouvrira dans sa propre fenêtre, sans barre d'adresse.",
      understood: "J'ai compris",
    },
    en: {
      shortBtn: 'Install',
      fullBtn: 'Install App',
      bannerTitle: 'Install Islam avec Aboubakar',
      bannerDesc: 'Quick access to Quran audio, daily prayer times, and Hadiths in a standalone app.',
      bannerCta: 'Install App',
      close: 'Close',
      installedMsg: 'App installed',
      modalTitleIOS: 'Install on iPhone / iPad',
      modalTitleMac: 'Install on Mac (Safari)',
      modalTitleDesktop: 'Install Application',
      iosStep1Title: '1. Tap the Share button',
      iosStep1Desc: 'In the Safari toolbar (bottom on iPhone, top on iPad), tap the Share icon.',
      iosStep2Title: '2. Select "Add to Home Screen"',
      iosStep2Desc: 'Scroll down the share sheet and tap "Add to Home Screen".',
      iosStep3Title: '3. Tap "Add"',
      iosStep3Desc: 'The app will launch full-screen directly from your home screen.',
      macStep1Title: '1. Open the Safari File menu',
      macStep1Desc: 'In the macOS menu bar, click "File" then "Add to Dock…".',
      macStep2Title: '2. Click Add',
      macStep2Desc: 'The app will open directly from your macOS Dock.',
      desktopStep1Title: isAndroid
        ? '1. Open the browser menu (⋮)'
        : '1. Click the Install icon',
      desktopStep1Desc: isAndroid
        ? 'Tap the ⋮ menu at the top right of Chrome or Edge, then choose "Install app" or "Add to Home screen".'
        : 'In Chrome or Edge, click the Install icon on the right side of the address bar, or open menu ⋮ → "Install Islam avec Aboubakar".',
      desktopStep2Title: '2. Confirm installation',
      desktopStep2Desc: 'The app will launch in its own clean standalone window.',
      understood: 'Got it',
    },
    ar: {
      shortBtn: 'تثبيت',
      fullBtn: 'تثبيت التطبيق',
      bannerTitle: 'تثبيت تطبيق الإسلام مع أبو بكر',
      bannerDesc: 'وصول سريع للقرآن الكريم، مواقيت الصلاة والأحاديث كتطبيق مستقل على جهازك.',
      bannerCta: 'تثبيت التطبيق',
      close: 'إغلاق',
      installedMsg: 'تم التثبيت بنجاح',
      modalTitleIOS: 'التثبيت على iPhone / iPad',
      modalTitleMac: 'التثبيت على Mac (Safari)',
      modalTitleDesktop: 'تثبيت التطبيق',
      iosStep1Title: '١. اضغط على زر المشاركة',
      iosStep1Desc: 'في شريط متصفح Safari اضغط على أيقونة المشاركة (Share).',
      iosStep2Title: '٢. اختر «إضافة إلى الشاشة الرئيسية»',
      iosStep2Desc: 'مرر للأسفل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).',
      iosStep3Title: '٣. اضغط على «إضافة»',
      iosStep3Desc: 'سيعمل التطبيق بملء الشاشة مباشرة من شاشتك الرئيسية.',
      macStep1Title: '١. افتح قائمة ملف (File) في Safari',
      macStep1Desc: 'اختر «إضافة إلى شريط Dock» (Add to Dock).',
      macStep2Title: '٢. اضغط على إضافة',
      macStep2Desc: 'سيظهر التطبيق مباشرة في شريط Dock.',
      desktopStep1Title: isAndroid
        ? '١. افتح قائمة المتصفح (⋮)'
        : '١. اضغط على أيقونة التثبيت في شريط العنوان',
      desktopStep1Desc: isAndroid
        ? 'اضغط على القائمة ⋮ في Chrome أو Edge ثم اختر «تثبيت التطبيق».'
        : 'في Chrome أو Edge اضغط على أيقونة التثبيت بجانب الرابط أو اختر من القائمة «تثبيت التطبيق».',
      desktopStep2Title: '٢. تأكيد التثبيت',
      desktopStep2Desc: 'سيفتح التطبيق في نافذة مستقلة بدون شريط المتصفح.',
      understood: 'فهمت',
    },
  }[lang];

  const handleInstallClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') {
        setInstallSuccess(true);
        setTimeout(() => setInstallSuccess(false), 4000);
        onActionComplete?.();
      }
      return;
    }

    // Native prompt unavailable (iOS Safari, macOS Safari, or prompt not yet fired): show clear guide
    setShowGuide(true);
  };

  const handleDismissBanner = () => {
    setBannerDismissed(true);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  };

  const modalTitle = isIOS
    ? labels.modalTitleIOS
    : isMacSafari
      ? labels.modalTitleMac
      : labels.modalTitleDesktop;

  const guideModal = showGuide ? (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-guide-title"
      onClick={() => setShowGuide(false)}
    >
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-[#1A1209] border border-gold-main/40 text-white p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Islam avec Aboubakar"
              className="w-12 h-12 rounded-2xl border border-gold-main/40 shrink-0"
            />
            <div>
              <h3
                id="pwa-install-guide-title"
                className="text-lg font-serif font-bold text-gold-light leading-tight"
              >
                {modalTitle}
              </h3>
              <p className="text-xs text-stone-400 mt-0.5">Islam avec Aboubakar</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            aria-label={labels.close}
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-sm">
          {isIOS ? (
            <>
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
                <span className="p-2 rounded-xl bg-emerald-main/25 text-gold-light shrink-0">
                  <Share className="w-4 h-4" />
                </span>
                <div>
                  <p className="font-semibold text-white text-xs sm:text-sm">{labels.iosStep1Title}</p>
                  <p className="text-xs text-stone-300 mt-0.5 leading-relaxed">{labels.iosStep1Desc}</p>
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
                <span className="p-2 rounded-xl bg-emerald-main/25 text-gold-light shrink-0">
                  <PlusSquare className="w-4 h-4" />
                </span>
                <div>
                  <p className="font-semibold text-white text-xs sm:text-sm">{labels.iosStep2Title}</p>
                  <p className="text-xs text-stone-300 mt-0.5 leading-relaxed">{labels.iosStep2Desc}</p>
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
                <span className="p-2 rounded-xl bg-emerald-main/25 text-gold-light shrink-0">
                  <Smartphone className="w-4 h-4" />
                </span>
                <div>
                  <p className="font-semibold text-white text-xs sm:text-sm">{labels.iosStep3Title}</p>
                  <p className="text-xs text-stone-300 mt-0.5 leading-relaxed">{labels.iosStep3Desc}</p>
                </div>
              </div>
            </>
          ) : isMacSafari ? (
            <>
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
                <span className="p-2 rounded-xl bg-emerald-main/25 text-gold-light shrink-0">
                  <Laptop className="w-4 h-4" />
                </span>
                <div>
                  <p className="font-semibold text-white text-xs sm:text-sm">{labels.macStep1Title}</p>
                  <p className="text-xs text-stone-300 mt-0.5 leading-relaxed">{labels.macStep1Desc}</p>
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
                <span className="p-2 rounded-xl bg-emerald-main/25 text-gold-light shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <div>
                  <p className="font-semibold text-white text-xs sm:text-sm">{labels.macStep2Title}</p>
                  <p className="text-xs text-stone-300 mt-0.5 leading-relaxed">{labels.macStep2Desc}</p>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
                <span className="p-2 rounded-xl bg-emerald-main/25 text-gold-light shrink-0">
                  <Download className="w-4 h-4" />
                </span>
                <div>
                  <p className="font-semibold text-white text-xs sm:text-sm">{labels.desktopStep1Title}</p>
                  <p className="text-xs text-stone-300 mt-0.5 leading-relaxed">{labels.desktopStep1Desc}</p>
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
                <span className="p-2 rounded-xl bg-emerald-main/25 text-gold-light shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <div>
                  <p className="font-semibold text-white text-xs sm:text-sm">{labels.desktopStep2Title}</p>
                  <p className="text-xs text-stone-300 mt-0.5 leading-relaxed">{labels.desktopStep2Desc}</p>
                </div>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowGuide(false)}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-gold-main hover:bg-gold-light text-ink font-bold text-sm transition-colors cursor-pointer"
        >
          {labels.understood}
        </button>
      </div>
    </div>
  ) : null;

  if (variant === 'banner') {
    // Only auto-show floating banner when native prompt is ready OR on iOS Safari, and not dismissed
    if ((!isInstallable && !isIOS) || bannerDismissed || !bannerReady || isInstalled) {
      return guideModal;
    }

    return (
      <>
        <aside
          dir={isAr ? 'rtl' : 'ltr'}
          aria-label={labels.bannerTitle}
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-[75] rounded-2xl bg-[#1A1209]/95 border border-gold-main/40 text-white p-4 shadow-2xl backdrop-blur-md"
        >
          <div className="flex items-start gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Islam avec Aboubakar"
              className="w-11 h-11 rounded-xl border border-gold-main/40 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-serif font-bold text-gold-light leading-snug">
                  {labels.bannerTitle}
                </p>
                <button
                  type="button"
                  onClick={handleDismissBanner}
                  aria-label={labels.close}
                  className="p-1 text-stone-400 hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-stone-300 mt-1 leading-relaxed">{labels.bannerDesc}</p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="min-h-[40px] flex-1 px-3.5 py-2 rounded-xl bg-gold-main hover:bg-gold-light text-ink font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{labels.bannerCta}</span>
                </button>
              </div>
            </div>
          </div>
        </aside>
        {guideModal}
      </>
    );
  }

  if (variant === 'mobile-drawer') {
    return (
      <>
        <button
          id="mobile-pwa-install-btn"
          type="button"
          onClick={handleInstallClick}
          className="mt-3 min-h-[46px] w-full px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-main to-emerald-med border border-gold-main/40 text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md cursor-pointer touch-manipulation"
        >
          <Download className="w-4 h-4 text-gold-light shrink-0" />
          <span>{labels.fullBtn}</span>
        </button>
        {guideModal}
      </>
    );
  }

  // Default: compact Navbar button
  return (
    <>
      <button
        id="nav-pwa-install-btn"
        type="button"
        onClick={handleInstallClick}
        title={labels.fullBtn}
        aria-label={labels.fullBtn}
        className="px-2.5 py-1.5 rounded-xl border border-gold-main/45 bg-emerald-main/80 hover:bg-emerald-med text-gold-light hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-main touch-manipulation min-h-[36px]"
      >
        {installSuccess ? (
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 text-gold-main shrink-0" />
        )}
        <span className="hidden sm:inline text-[11px] font-bold tracking-wide">
          {installSuccess ? labels.installedMsg : labels.shortBtn}
        </span>
      </button>
      {guideModal}
    </>
  );
}
