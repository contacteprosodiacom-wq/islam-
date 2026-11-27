import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BellRing, X } from 'lucide-react';
import { Language, Route } from './types';
import { translations } from './data/translations';

// Components
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import PersistentQuranPlayer from './components/PersistentQuranPlayer';
import IslamicGlossaryDrawer from './components/IslamicGlossaryDrawer';
import PWAInstallButton from './components/PWAInstallButton';
import PWAStatusBanner from './components/PWAStatusBanner';
import { QuranAudioProvider } from './lib/quran-audio-context';
import {
  checkPrayerNotifications,
  getNotificationPermission,
  loadNotificationSettings,
  playPrayerChime,
} from './lib/prayer-notification-service';
import { testFirestoreConnection } from './lib/firebase';
import {
  subscribeToForegroundFcmMessages,
  syncFirebasePushSubscription,
  type ForegroundPrayerNotification,
} from './lib/firebase-messaging';

// Pages
import Home from './pages/Home';
import Coran from './pages/Coran';
import Hadiths from './pages/Hadiths';
import Prayers from './pages/Prayers';
import Prophets from './pages/Prophets';
import Islam from './pages/Islam';
import Medias from './pages/Medias';
import Dons from './pages/Dons';
import Ebooks from './pages/Ebooks';
import Blog from './pages/Blog';
import Videos from './pages/Videos';
import Quiz from './pages/Quiz';
import Contact from './pages/Contact';
import About from './pages/About';
import Zakat from './pages/Zakat';
import Admin from './pages/Admin';

export default function App() {
  const [currentLang, setCurrentLang] = useState<Language>('fr');
  const [currentRoute, setCurrentRoute] = useState<Route>('home');
  const [navParams, setNavParams] = useState<any>(null);
  const [hasSubscribed, setHasSubscribed] = useState(false);
  const [foregroundAlert, setForegroundAlert] = useState<ForegroundPrayerNotification | null>(null);

  // Synced hash navigation wrapper for browser backward/forward support
  useEffect(() => {
    const handleHashChange = () => {
      const pathname = window.location.pathname.replace(/^\/+|\/+$/g, '');
      const hash = window.location.hash.substring(1);

      if (pathname === 'admin' || hash === 'admin' || hash.startsWith('admin?')) {
        setCurrentRoute('admin');
        return;
      }

      if (hash) {
        // Simple hash router query (e.g., #coran?reciterId=al-afasy)
        const [routeStr, paramStr] = hash.split('?');
        const r = routeStr as Route;
        
        // Validate route
        const validRoutes: Route[] = ['home', 'coran', 'hadiths', 'prayers', 'prophets', 'islam', 'medias', 'dons', 'zakat', 'ebooks', 'blog', 'videos', 'quiz', 'contact', 'about', 'admin'];
        if (validRoutes.includes(r)) {
          setCurrentRoute(r);
          
          if (paramStr) {
            const params: any = {};
            const urlParams = new URLSearchParams(paramStr);
            urlParams.forEach((value, key) => {
              params[key] = value;
            });
            setNavParams(params);
          } else {
            setNavParams(null);
          }
        }
      } else {
        setCurrentRoute('home');
        setNavParams(null);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    // Initial check on load
    handleHashChange();

    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  // RTL alignment side-effect when Arabic is enabled
  useEffect(() => {
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = currentLang;
    
    // Inject custom Google font dynamic styling
    if (currentLang === 'ar') {
      document.body.style.fontFamily = '"Amiri", "DM Sans", sans-serif';
    } else {
      document.body.style.fontFamily = '"DM Sans", "Inter", sans-serif';
    }
  }, [currentLang]);

  // Boot Firestore health check, FCM token refresh & foreground Firebase Cloud Messaging listener
  useEffect(() => {
    testFirestoreConnection();
    let dismissTimer: ReturnType<typeof setTimeout> | null = null;

    const initialSettings = loadNotificationSettings();
    if (initialSettings.enabled && getNotificationPermission() === 'granted') {
      void syncFirebasePushSubscription(initialSettings, currentLang);
    }

    const unsubscribe = subscribeToForegroundFcmMessages((msg) => {
      const settings = loadNotificationSettings();
      if (settings.soundEnabled) {
        playPrayerChime();
      }
      setForegroundAlert(msg);
      if (dismissTimer) clearTimeout(dismissTimer);
      dismissTimer = setTimeout(() => {
        setForegroundAlert(null);
      }, 10000);
    });

    return () => {
      unsubscribe();
      if (dismissTimer) clearTimeout(dismissTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Periodic local check for prayer notifications when app is open
  useEffect(() => {
    const runCheck = () => {
      const settings = loadNotificationSettings();
      if (settings && settings.enabled) {
        checkPrayerNotifications(settings, currentLang);
      }
    };

    runCheck();
    const interval = setInterval(runCheck, 30000);
    return () => clearInterval(interval);
  }, [currentLang]);

  const handleNavigate = (route: Route, params?: any) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    // Build path parameters string
    let path = `#${route}`;
    if (params) {
      const search = new URLSearchParams(params).toString();
      path += `?${search}`;
    }
    
    // Set URL hash which triggers the listener above
    window.location.hash = path;
  };

  const handleLangChange = (lang: Language) => {
    setCurrentLang(lang);
  };

  const handleSubscribeNewsletter = (email: string) => {
    console.log("Subscribed email to newsletter:", email);
    setHasSubscribed(true);
    setTimeout(() => {
      setHasSubscribed(false);
    }, 7000);
  };

  const handleDonateSubmit = (amount: number) => {
    console.log(`Donation of ${amount}€ submitted for cleaner wells.`);
  };

  // Render correct page
  const renderPage = () => {
    switch (currentRoute) {
      case 'home':
        return (
          <Home
            lang={currentLang}
            onNavigate={handleNavigate}
            onSubscribeNewsletter={handleSubscribeNewsletter}
            hasSubscribed={hasSubscribed}
          />
        );
      case 'coran':
        return (
          <Coran
            lang={currentLang}
            preselectedReciterId={navParams?.reciterId}
            preselectedSurahNumber={navParams?.surahNumber}
          />
        );
      case 'hadiths':
        return <Hadiths lang={currentLang} />;
      case 'prayers':
        return <Prayers lang={currentLang} />;
      case 'prophets':
        return <Prophets lang={currentLang} />;
      case 'islam':
        return <Islam lang={currentLang} />;
      case 'medias':
        return <Medias lang={currentLang} />;
      case 'dons':
        return (
          <Dons
            lang={currentLang}
            onDonateSubmit={handleDonateSubmit}
            resumeOrderId={navParams?.saspay_order || null}
          />
        );
      case 'ebooks':
        return (
          <Ebooks
            lang={currentLang}
            resumeOrderId={navParams?.saspay_order || null}
            preselectedBookId={navParams?.bookId || null}
            onNavigate={handleNavigate}
          />
        );
      case 'blog':
        return (
          <Blog
            lang={currentLang}
            preselectedArticleId={navParams?.articleId}
          />
        );
      case 'videos':
        return (
          <Videos
            lang={currentLang}
            preselectedVideoId={navParams?.videoId || null}
            onNavigate={handleNavigate}
          />
        );
      case 'quiz':
        return (
          <Quiz
            lang={currentLang}
            preselectedQuizId={navParams?.quizId}
            preselectedChallengeCode={navParams?.challenge || null}
          />
        );
      case 'contact':
        return <Contact lang={currentLang} />;
      case 'about':
        return <About lang={currentLang} />;
      case 'zakat':
        return <Zakat lang={currentLang} onNavigate={handleNavigate} />;
      default:
        return (
          <Home
            lang={currentLang}
            onNavigate={handleNavigate}
            onSubscribeNewsletter={handleSubscribeNewsletter}
            hasSubscribed={hasSubscribed}
          />
        );
    }
  };

  if (currentRoute === 'admin') {
    return <Admin lang={currentLang} />;
  }

  return (
    <QuranAudioProvider>
      <div className="min-h-screen flex flex-col justify-between">
        <div>
          {/* Multilingual standard Navbar */}
          <Navbar
            lang={currentLang}
            onLangChange={handleLangChange}
            currentRoute={currentRoute}
            onNavigate={(r) => handleNavigate(r)}
          />

          {/* Animated Page Main viewport */}
          <main className="flex-grow">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentRoute + '-' + currentLang}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35, ease: 'easeInOut' }}
              >
                {renderPage()}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Multilingual standard Footer */}
        <Footer
          lang={currentLang}
          onNavigate={(r) => handleNavigate(r)}
        />

        {/* Persistent bottom audio player for the Quran */}
        <PersistentQuranPlayer
          lang={currentLang}
          onNavigate={handleNavigate}
        />

        {/* Global interactive Islamic Glossary side panel */}
        <IslamicGlossaryDrawer lang={currentLang} />

        {/* PWA Install Banner & Service Worker Update / Offline Status */}
        <PWAInstallButton lang={currentLang} variant="banner" />
        <PWAStatusBanner lang={currentLang} />

        {/* Real-time Firebase Messaging Foreground Prayer Alert */}
        <AnimatePresence>
          {foregroundAlert && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="fixed top-20 right-4 z-[90] max-w-sm w-[calc(100vw-2rem)] bg-[#1A1209] border border-gold-main/50 text-white rounded-2xl p-4 shadow-2xl flex items-start gap-3"
              role="status"
              aria-live="polite"
            >
              <span className="p-2 rounded-xl bg-gold-main/20 text-gold-main shrink-0">
                <BellRing className="w-5 h-5" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-serif font-bold text-gold-light leading-snug">
                  {foregroundAlert.title}
                </p>
                <p className="text-xs text-stone-300 mt-1 leading-relaxed">
                  {foregroundAlert.body}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setForegroundAlert(null);
                    handleNavigate('prayers');
                  }}
                  className="mt-2 text-[11px] font-bold uppercase tracking-wider text-gold-main hover:text-gold-light cursor-pointer"
                >
                  {currentLang === 'ar'
                    ? 'عرض المواقيت'
                    : currentLang === 'en'
                      ? 'View prayer times'
                      : 'Voir les horaires'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setForegroundAlert(null)}
                className="p-1 text-stone-400 hover:text-white cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </QuranAudioProvider>
  );
}
