import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, 
  RotateCcw, RotateCw, Repeat, X, ChevronUp, ChevronDown, Music, BookOpen, 
  Sparkles, Loader2, Heart, Trash2, Plus, Check, History, Clock, Share2, Copy, ExternalLink
} from 'lucide-react';
import { useQuranAudio, ListeningHistoryItem } from '../lib/quran-audio-context';
import { useContentStore } from '../lib/content-store';
import { all114Surahs } from '../data/all-114-surahs';
import { Language, Route, Surah, Reciter } from '../types';
import AudioProgressBar from './AudioProgressBar';

interface PersistentQuranPlayerProps {
  lang: Language;
  onNavigate?: (route: Route, params?: any) => void;
}

export default function PersistentQuranPlayer({ lang, onNavigate }: PersistentQuranPlayerProps) {
  const {
    currentSurah,
    currentReciter,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    bufferedTime,
    volume,
    isMuted,
    isLooping,
    playbackRate,
    isPlayerVisible,
    isMinimized,
    audioNotice,

    // Favorites (persisted via localStorage)
    favoriteSurahs,
    isFavoriteSurah,
    toggleFavoriteSurah,
    clearFavoriteSurahs,

    // Listening History (last 5 surahs persisted via localStorage)
    listeningHistory,
    removeFromHistory,
    clearHistory,

    playSurah,
    togglePlay,
    nextSurah,
    prevSurah,
    seekTo,
    skipBy,
    setVolume,
    toggleMute,
    toggleLoop,
    setPlaybackRate,
    setReciter,
    closePlayer,
    toggleMinimize,
    formatTime
  } = useQuranAudio();

  const { reciters } = useContentStore();
  const [showReciterMenu, setShowReciterMenu] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showFavoritesMenu, setShowFavoritesMenu] = useState(false);
  const [confirmClearFavorites, setConfirmClearFavorites] = useState(false);
  const [showHistoryMenu, setShowHistoryMenu] = useState(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [copiedShareUrl, setCopiedShareUrl] = useState(false);
  const [favoriteFeedback, setFavoriteFeedback] = useState<{
    action:
      | 'added'
      | 'removed'
      | 'cleared'
      | 'history_resumed'
      | 'history_removed'
      | 'history_cleared'
      | 'share_success'
      | 'share_copied';
    surahLabel?: string;
    positionLabel?: string;
  } | null>(null);

  const playerContainerRef = useRef<HTMLElement | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  const isAr = lang === 'ar';
  const isEn = lang === 'en';

  const surahLookup = useMemo(() => {
    const map = new Map<number, Surah>();
    for (const surah of all114Surahs) {
      map.set(surah.number, surah);
    }
    return map;
  }, []);

  // Show most recently favorited Surahs first for immediate visibility
  const favoriteSurahObjects = useMemo(() => {
    return [...favoriteSurahs]
      .reverse()
      .map((num) => surahLookup.get(num))
      .filter((s): s is Surah => Boolean(s));
  }, [favoriteSurahs, surahLookup]);

  // Last 5 listened Surahs stored in localStorage
  const recentHistory = useMemo(() => listeningHistory.slice(0, 5), [listeningHistory]);

  const reciterLookup = useMemo(() => {
    const map = new Map<string, Reciter>();
    for (const r of reciters) {
      map.set(r.id, r);
    }
    return map;
  }, [reciters]);

  const isCurrentFavorite = isFavoriteSurah(currentSurah.number);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        playerContainerRef.current &&
        !playerContainerRef.current.contains(event.target as Node)
      ) {
        setShowReciterMenu(false);
        setShowSpeedMenu(false);
        setShowFavoritesMenu(false);
        setConfirmClearFavorites(false);
        setShowHistoryMenu(false);
        setConfirmClearHistory(false);
        setShowShareMenu(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowReciterMenu(false);
        setShowSpeedMenu(false);
        setShowFavoritesMenu(false);
        setConfirmClearFavorites(false);
        setShowHistoryMenu(false);
        setConfirmClearHistory(false);
        setShowShareMenu(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  if (!isPlayerVisible) {
    return null;
  }

  const showFeedbackToast = (
    action:
      | 'added'
      | 'removed'
      | 'cleared'
      | 'history_resumed'
      | 'history_removed'
      | 'history_cleared'
      | 'share_success'
      | 'share_copied',
    surahLabel?: string,
    positionLabel?: string
  ) => {
    setFavoriteFeedback({ action, surahLabel, positionLabel });
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFavoriteFeedback(null);
      feedbackTimerRef.current = null;
    }, 2400);
  };

  const formatRelativeTime = (timestamp: number) => {
    if (!timestamp || !Number.isFinite(timestamp)) return '';
    const diffMs = Math.max(0, Date.now() - timestamp);
    const mins = Math.floor(diffMs / 60000);
    const hours = Math.floor(diffMs / 3600000);
    const days = Math.floor(diffMs / 86400000);

    if (isAr) {
      if (mins < 2) return 'الآن';
      if (mins < 60) return `منذ ${mins} د`;
      if (hours < 24) return `منذ ${hours} س`;
      if (days === 1) return 'أمس';
      return `منذ ${days} ي`;
    }
    if (isEn) {
      if (mins < 2) return 'Just now';
      if (mins < 60) return `${mins}m ago`;
      if (hours < 24) return `${hours}h ago`;
      if (days === 1) return 'Yesterday';
      return `${days}d ago`;
    }
    if (mins < 2) return 'À l’instant';
    if (mins < 60) return `Il y a ${mins} min`;
    if (hours < 24) return `Il y a ${hours} h`;
    if (days === 1) return 'Hier';
    return `Il y a ${days} j`;
  };

  const handleToggleFavorite = (surah: Surah) => {
    const wasFavorite = isFavoriteSurah(surah.number);
    toggleFavoriteSurah(surah.number);
    const label = isAr ? surah.name : surah.englishName;
    showFeedbackToast(wasFavorite ? 'removed' : 'added', label);
  };

  const handlePlayFavorite = (surah: Surah) => {
    if (currentSurah.number === surah.number) {
      togglePlay();
    } else {
      playSurah(surah, currentReciter);
    }
  };

  const handleClearFavorites = () => {
    if (!confirmClearFavorites) {
      setConfirmClearFavorites(true);
      return;
    }
    clearFavoriteSurahs();
    setConfirmClearFavorites(false);
    showFeedbackToast('cleared');
  };

  const handleResumeHistoryItem = (item: ListeningHistoryItem) => {
    const targetSurah =
      surahLookup.get(item.surahNumber) ||
      ({
        number: item.surahNumber,
        name: item.surahNameArabic,
        englishName: item.surahName,
        englishNameTranslation: item.surahName,
        frenchName: item.frenchName,
        numberOfAyahs: item.numberOfAyahs,
        revelationType: item.revelationType
      } as Surah);
    const targetReciter = reciterLookup.get(item.reciterId) || currentReciter;

    if (currentSurah.number === item.surahNumber && currentReciter.id === targetReciter.id) {
      togglePlay();
      return;
    }

    const canResumeAtPosition =
      typeof item.lastPosition === 'number' &&
      item.lastPosition > 3 &&
      (!item.duration || item.lastPosition < item.duration - 5);
    const startAt = canResumeAtPosition ? item.lastPosition : 0;

    playSurah(targetSurah, targetReciter, startAt);
    setShowHistoryMenu(false);
    setConfirmClearHistory(false);

    if (startAt && startAt > 0) {
      const label = isAr ? targetSurah.name : targetSurah.englishName;
      showFeedbackToast('history_resumed', label, formatTime(startAt));
    }
  };

  const handleRemoveHistoryItem = (item: ListeningHistoryItem) => {
    removeFromHistory(item.surahNumber);
    const label = isAr ? item.surahNameArabic : item.surahName;
    showFeedbackToast('history_removed', label);
  };

  const handleClearHistory = () => {
    if (!confirmClearHistory) {
      setConfirmClearHistory(true);
      return;
    }
    clearHistory();
    setConfirmClearHistory(false);
    showFeedbackToast('history_cleared');
  };

  const getSharePayload = () => {
    const baseUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '';
    const url = `${baseUrl}#coran?surahNumber=${currentSurah.number}&reciterId=${encodeURIComponent(
      currentReciter.id
    )}`;

    const title = isAr
      ? `سورة ${currentSurah.name} (${currentSurah.number})`
      : isEn
        ? `Surah ${currentSurah.number}. ${currentSurah.englishName} (${currentSurah.name})`
        : `Sourate ${currentSurah.number}. ${currentSurah.englishName} (${currentSurah.name})`;

    const text = isAr
      ? `أستمع الآن إلى سورة ${currentSurah.name} بصوت القارئ ${currentReciter.localName || currentReciter.name}.`
      : isEn
        ? `Listening to Surah ${currentSurah.englishName} (${currentSurah.englishNameTranslation}) recited by ${currentReciter.name}.`
        : `J’écoute la sourate ${currentSurah.englishName} (${currentSurah.frenchName}) récitée par ${currentReciter.name}.`;

    return { title, text, url };
  };

  const handleCopyShareLink = async () => {
    const { url } = getSharePayload();
    let copied = false;

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedShareUrl(true);
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedShareUrl(false);
        copiedTimerRef.current = null;
      }, 2200);
      const label = isAr ? currentSurah.name : currentSurah.englishName;
      showFeedbackToast('share_copied', label);
    }
  };

  const handleShareSurah = async () => {
    const payload = getSharePayload();
    const label = isAr ? currentSurah.name : currentSurah.englishName;

    setShowFavoritesMenu(false);
    setShowHistoryMenu(false);
    setShowReciterMenu(false);
    setShowSpeedMenu(false);
    setConfirmClearFavorites(false);
    setConfirmClearHistory(false);

    // Primary path: native Web Share API
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const canShare =
          typeof navigator.canShare === 'function' ? navigator.canShare(payload) : true;
        if (canShare) {
          await navigator.share(payload);
          setShowShareMenu(false);
          showFeedbackToast('share_success', label);
          return;
        }
      } catch (err) {
        // Silent exit when the user cancels the native share sheet
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
        // Any other error (e.g., NotAllowedError in embedded iframe) falls back to the share sheet popover
      }
    }

    // Graceful fallback when Web Share API is unavailable or restricted
    setShowShareMenu((prev) => !prev);
  };

  const openFavoritesMenu = () => {
    setShowFavoritesMenu((prev) => !prev);
    setShowHistoryMenu(false);
    setShowShareMenu(false);
    setShowReciterMenu(false);
    setShowSpeedMenu(false);
    setConfirmClearFavorites(false);
    setConfirmClearHistory(false);
  };

  const openHistoryMenu = () => {
    setShowHistoryMenu((prev) => !prev);
    setShowFavoritesMenu(false);
    setShowShareMenu(false);
    setShowReciterMenu(false);
    setShowSpeedMenu(false);
    setConfirmClearFavorites(false);
    setConfirmClearHistory(false);
  };

  const openReciterMenu = () => {
    setShowReciterMenu((prev) => !prev);
    setShowSpeedMenu(false);
    setShowFavoritesMenu(false);
    setShowHistoryMenu(false);
    setShowShareMenu(false);
    setConfirmClearFavorites(false);
    setConfirmClearHistory(false);
  };

  const openSpeedMenu = () => {
    setShowSpeedMenu((prev) => !prev);
    setShowReciterMenu(false);
    setShowFavoritesMenu(false);
    setShowHistoryMenu(false);
    setShowShareMenu(false);
    setConfirmClearFavorites(false);
    setConfirmClearHistory(false);
  };

  const getFeedbackMessage = () => {
    if (!favoriteFeedback) return '';
    if (favoriteFeedback.action === 'cleared') {
      return isAr
        ? 'تم مسح قائمة السور المفضلة'
        : isEn
          ? 'Favorite surahs list cleared'
          : 'Liste des sourates favorites vidée';
    }
    if (favoriteFeedback.action === 'added') {
      return isAr
        ? `تمت إضافة سورة ${favoriteFeedback.surahLabel} إلى المفضلة`
        : isEn
          ? `${favoriteFeedback.surahLabel} added to favorites`
          : `${favoriteFeedback.surahLabel} ajoutée aux favoris`;
    }
    if (favoriteFeedback.action === 'history_resumed') {
      return isAr
        ? `استئناف سورة ${favoriteFeedback.surahLabel} من ${favoriteFeedback.positionLabel}`
        : isEn
          ? `Resuming ${favoriteFeedback.surahLabel} at ${favoriteFeedback.positionLabel}`
          : `Reprise de ${favoriteFeedback.surahLabel} à ${favoriteFeedback.positionLabel}`;
    }
    if (favoriteFeedback.action === 'history_removed') {
      return isAr
        ? `تمت إزالة ${favoriteFeedback.surahLabel} من السجل`
        : isEn
          ? `${favoriteFeedback.surahLabel} removed from history`
          : `${favoriteFeedback.surahLabel} retirée de l’historique`;
    }
    if (favoriteFeedback.action === 'history_cleared') {
      return isAr
        ? 'تم مسح سجل الاستماع'
        : isEn
          ? 'Listening history cleared'
          : 'Historique de lecture vidé';
    }
    if (favoriteFeedback.action === 'share_success') {
      return isAr
        ? `تمت مشاركة رابط سورة ${favoriteFeedback.surahLabel}`
        : isEn
          ? `Shared link for ${favoriteFeedback.surahLabel}`
          : `Lien de ${favoriteFeedback.surahLabel} partagé`;
    }
    if (favoriteFeedback.action === 'share_copied') {
      return isAr
        ? `تم نسخ رابط سورة ${favoriteFeedback.surahLabel}`
        : isEn
          ? `Link copied for ${favoriteFeedback.surahLabel}`
          : `Lien de ${favoriteFeedback.surahLabel} copié`;
    }
    return isAr
      ? `تمت إزالة سورة ${favoriteFeedback.surahLabel} من المفضلة`
      : isEn
        ? `${favoriteFeedback.surahLabel} removed from favorites`
        : `${favoriteFeedback.surahLabel} retirée des favoris`;
  };

  // Quick navigation to Coran full page with selected reciter & surah
  const handleOpenFullQuran = () => {
    if (onNavigate) {
      onNavigate('coran', { reciterId: currentReciter.id, surahNumber: currentSurah.number });
    }
  };

  const speedOptions = [0.75, 1, 1.25, 1.5];

  const renderFavoritesPopover = (positionClasses: string) => (
    <AnimatePresence>
      {showFavoritesMenu && (
        <motion.div
          role="dialog"
          aria-label={isAr ? 'السور المفضلة' : isEn ? 'Favorite Surahs' : 'Sourates favorites'}
          dir={isAr ? 'rtl' : 'ltr'}
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.97 }}
          transition={{ duration: 0.18 }}
          className={`absolute ${positionClasses} w-[min(24rem,calc(100vw-1.5rem))] bg-[#1A140E]/98 border border-gold-main/35 rounded-2xl shadow-2xl backdrop-blur-xl z-50 overflow-hidden text-white`}
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-white/10 bg-gradient-to-r from-emerald-950/60 via-[#1A140E] to-[#1A140E] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-xl bg-red-500/15 border border-red-400/30 flex items-center justify-center shrink-0">
                <Heart className="w-3.5 h-3.5 text-red-400 fill-current" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-sm font-serif font-bold text-gold-light truncate">
                    {isAr ? 'السور المفضلة' : isEn ? 'Favorite Surahs' : 'Sourates favorites'}
                  </h3>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-gold-main/20 text-gold-light border border-gold-main/30">
                    {favoriteSurahObjects.length}
                  </span>
                </div>
                <p className="text-[10px] text-stone-400 font-sans truncate">
                  {isAr
                    ? 'محفوظة تلقائياً على هذا الجهاز'
                    : isEn
                      ? 'Saved locally on this device'
                      : 'Sauvegardées localement sur cet appareil'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowFavoritesMenu(false);
                setConfirmClearFavorites(false);
              }}
              className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              aria-label={isAr ? 'إغلاق' : isEn ? 'Close' : 'Fermer'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick-save current surah banner if not yet saved */}
          {!isCurrentFavorite && (
            <div className="px-3.5 py-2 bg-emerald-950/50 border-b border-emerald-500/20 flex items-center justify-between gap-2">
              <div className="min-w-0 text-xs text-emerald-100/90 truncate">
                <span className="text-stone-400 mr-1">
                  {isAr ? 'قيد التشغيل:' : isEn ? 'Now playing:' : 'En cours :'}
                </span>
                <span className="font-semibold text-gold-light">
                  {currentSurah.number}. {isAr ? currentSurah.name : currentSurah.englishName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleToggleFavorite(currentSurah)}
                className="px-2.5 py-1 rounded-lg bg-gold-main hover:bg-gold-light text-ink text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>{isAr ? 'حفظ' : isEn ? 'Save' : 'Ajouter'}</span>
              </button>
            </div>
          )}

          {/* List of Saved Favorite Surahs */}
          <div className="max-h-64 overflow-y-auto divide-y divide-white/5 p-2 space-y-1">
            {favoriteSurahObjects.length === 0 ? (
              <div className="py-7 px-4 text-center flex flex-col items-center gap-2.5">
                <div className="w-11 h-11 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-stone-400">
                  <Heart className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-stone-200">
                    {isAr
                      ? 'لا توجد سور مفضلة بعد'
                      : isEn
                        ? 'No favorite surahs yet'
                        : 'Aucune sourate favorite enregistrée'}
                  </p>
                  <p className="text-[11px] text-stone-400 max-w-[240px] mx-auto">
                    {isAr
                      ? 'اضغط على أيقونة القلب لحفظ سورك المفضلة والعودة إليها بسهولة.'
                      : isEn
                        ? 'Tap the heart icon on any surah to bookmark it for quick listening.'
                        : 'Cliquez sur le cœur pour sauvegarder vos sourates préférées et les retrouver instantanément.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleFavorite(currentSurah)}
                  className="mt-1 px-3 py-1.5 rounded-xl bg-gold-main hover:bg-gold-light text-ink text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  <span>
                    {isAr
                      ? `إضافة ${currentSurah.name}`
                      : isEn
                        ? `Save ${currentSurah.englishName}`
                        : `Ajouter ${currentSurah.englishName}`}
                  </span>
                </button>
              </div>
            ) : (
              favoriteSurahObjects.map((surah) => {
                const isActive = currentSurah.number === surah.number;
                const isActivePlaying = isActive && isPlaying;
                return (
                  <div
                    key={surah.number}
                    className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl transition-colors ${
                      isActive
                        ? 'bg-gold-main/15 border border-gold-main/35'
                        : 'hover:bg-white/8 border border-transparent'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handlePlayFavorite(surah)}
                      className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      {/* Surah Number / Play indicator */}
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-serif font-bold transition-colors ${
                          isActive
                            ? 'bg-gold-main text-ink shadow-sm'
                            : 'bg-white/10 text-gold-light group-hover:bg-gold-main/25'
                        }`}
                      >
                        {isActivePlaying ? (
                          <Pause className="w-3.5 h-3.5 fill-current" />
                        ) : isActive ? (
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        ) : (
                          surah.number
                        )}
                      </span>

                      {/* Surah Title & Metadata */}
                      <div className={`min-w-0 flex-1 ${isAr ? 'text-right' : 'text-left'}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-bold truncate ${
                              isActive ? 'text-gold-light' : 'text-stone-100'
                            }`}
                          >
                            {isAr ? surah.name : surah.englishName}
                          </span>
                          {!isAr && (
                            <span className="text-xs font-amiri text-gold-light/85 shrink-0">
                              {surah.name}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-stone-400 font-sans truncate">
                          {!isAr && (
                            <>
                              <span className="truncate">
                                {isEn ? surah.englishNameTranslation : surah.frenchName}
                              </span>
                              <span>•</span>
                            </>
                          )}
                          <span className="shrink-0">
                            {surah.numberOfAyahs}{' '}
                            {isAr ? 'آية' : isEn ? 'ayahs' : 'versets'}
                          </span>
                        </div>
                      </div>
                    </button>

                    {/* Remove favorite button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavorite(surah);
                      }}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                      title={
                        isAr
                          ? 'إزالة من المفضلة'
                          : isEn
                            ? 'Remove from favorites'
                            : 'Retirer des favoris'
                      }
                      aria-label={
                        isAr
                          ? `إزالة سورة ${surah.name} من المفضلة`
                          : isEn
                            ? `Remove ${surah.englishName} from favorites`
                            : `Retirer ${surah.englishName} des favoris`
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer with Clear All confirmation */}
          {favoriteSurahObjects.length > 0 && (
            <div className="px-3.5 py-2 border-t border-white/10 bg-black/25 flex items-center justify-between gap-2">
              <span className="text-[10px] text-stone-400 font-sans">
                {isAr
                  ? 'اضغط على سورة للاستماع فوراً'
                  : isEn
                    ? 'Tap any surah to play immediately'
                    : 'Cliquez sur une sourate pour l\'écouter'}
              </span>

              <div className="flex items-center gap-1.5">
                {confirmClearFavorites && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearFavorites(false)}
                    className="px-2 py-1 rounded-lg text-[10px] text-stone-300 hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : isEn ? 'Cancel' : 'Annuler'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClearFavorites}
                  className={`px-2 py-1 rounded-lg text-[10px] font-medium transition-colors cursor-pointer ${
                    confirmClearFavorites
                      ? 'bg-red-500/20 text-red-300 border border-red-400/40 hover:bg-red-500/30'
                      : 'text-stone-400 hover:text-red-300 hover:bg-white/5'
                  }`}
                >
                  {confirmClearFavorites
                    ? isAr
                      ? 'تأكيد المسح؟'
                      : isEn
                        ? 'Confirm clear?'
                        : 'Confirmer ?'
                    : isAr
                      ? 'مسح الكل'
                      : isEn
                        ? 'Clear all'
                        : 'Tout effacer'}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  const renderHistoryPopover = (positionClasses: string) => (
    <AnimatePresence>
      {showHistoryMenu && (
        <motion.div
          role="dialog"
          aria-label={
            isAr ? 'سجل الاستماع' : isEn ? 'Listening History' : 'Historique de lecture'
          }
          dir={isAr ? 'rtl' : 'ltr'}
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.97 }}
          transition={{ duration: 0.18 }}
          className={`absolute ${positionClasses} w-[min(25rem,calc(100vw-1.5rem))] bg-[#1A140E]/98 border border-gold-main/35 rounded-2xl shadow-2xl backdrop-blur-xl z-50 overflow-hidden text-white`}
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-white/10 bg-gradient-to-r from-emerald-950/70 via-[#1A140E] to-[#1A140E] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
                <History className="w-3.5 h-3.5 text-emerald-300" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-sm font-serif font-bold text-gold-light truncate">
                    {isAr
                      ? 'سجل الاستماع'
                      : isEn
                        ? 'Listening History'
                        : 'Historique de lecture'}
                  </h3>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-200 border border-emerald-400/30 shrink-0">
                    {recentHistory.length}/5
                  </span>
                </div>
                <p className="text-[10px] text-stone-400 font-sans truncate">
                  {isAr
                    ? 'آخر ٥ سور استمعت إليها للاستئناف السريع'
                    : isEn
                      ? 'Last 5 listened surahs saved locally'
                      : '5 dernières sourates écoutées (reprise rapide)'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowHistoryMenu(false);
                setConfirmClearHistory(false);
              }}
              className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              aria-label={isAr ? 'إغلاق' : isEn ? 'Close' : 'Fermer'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* List of up to 5 recent Surahs */}
          <div className="max-h-72 overflow-y-auto divide-y divide-white/5 p-2 space-y-1">
            {recentHistory.length === 0 ? (
              <div className="py-7 px-4 text-center flex flex-col items-center gap-2.5">
                <div className="w-11 h-11 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-stone-400">
                  <History className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-stone-200">
                    {isAr
                      ? 'لا يوجد سجل استماع بعد'
                      : isEn
                        ? 'No listening history yet'
                        : 'Aucun historique de lecture'}
                  </p>
                  <p className="text-[11px] text-stone-400 max-w-[250px] mx-auto">
                    {isAr
                      ? 'سيتم حفظ آخر ٥ سور تستمع إليها تلقائياً هنا لتستأنف تلاوتك بنقرة واحدة.'
                      : isEn
                        ? 'Your last 5 listened surahs will automatically be saved here for instant resume.'
                        : 'Les 5 dernières sourates que vous écoutez seront enregistrées ici pour reprendre instantanément.'}
                  </p>
                </div>
              </div>
            ) : (
              recentHistory.map((item) => {
                const isActive =
                  currentSurah.number === item.surahNumber &&
                  currentReciter.id === item.reciterId;
                const isActivePlaying = isActive && isPlaying;

                const effectivePosition = isActive
                  ? currentTime
                  : item.lastPosition ?? 0;
                const effectiveDuration = isActive
                  ? duration || item.duration || 0
                  : item.duration || 0;
                const hasSavedProgress =
                  effectivePosition > 3 &&
                  (effectiveDuration <= 0 || effectivePosition < effectiveDuration - 5);
                const progressPct =
                  effectiveDuration > 0
                    ? Math.min(100, Math.max(0, (effectivePosition / effectiveDuration) * 100))
                    : 0;

                return (
                  <div
                    key={`${item.surahNumber}-${item.reciterId}`}
                    className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl transition-colors ${
                      isActive
                        ? 'bg-emerald-950/75 border border-gold-main/40'
                        : 'hover:bg-white/8 border border-transparent'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleResumeHistoryItem(item)}
                      className="flex items-start gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      {/* Surah Number / Quick Resume indicator */}
                      <span
                        className={`w-8 h-8 mt-0.5 rounded-xl flex items-center justify-center shrink-0 text-xs font-serif font-bold transition-colors ${
                          isActive
                            ? 'bg-gold-main text-ink shadow-sm'
                            : 'bg-white/10 text-gold-light group-hover:bg-gold-main group-hover:text-ink'
                        }`}
                      >
                        {isActivePlaying ? (
                          <Pause className="w-3.5 h-3.5 fill-current" />
                        ) : isActive ? (
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        ) : (
                          <>
                            <span className="group-hover:hidden">{item.surahNumber}</span>
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5 hidden group-hover:block" />
                          </>
                        )}
                      </span>

                      {/* Surah Info, Reciter, Relative Time & Resume Progress */}
                      <div className={`min-w-0 flex-1 ${isAr ? 'text-right' : 'text-left'}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-bold truncate ${
                              isActive ? 'text-gold-light' : 'text-stone-100'
                            }`}
                          >
                            {isAr
                              ? item.surahNameArabic
                              : isEn
                                ? item.surahName
                                : item.surahName}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {!isAr && (
                              <span className="text-xs font-amiri text-gold-light/85">
                                {item.surahNameArabic}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[10px] text-stone-400 font-sans mt-0.5">
                          <span className="truncate">{item.reciterName}</span>
                          <span className="inline-flex items-center gap-1 text-stone-400 shrink-0 font-mono">
                            <Clock className="w-2.5 h-2.5 text-gold-main/80" />
                            <span>{formatRelativeTime(item.timestamp)}</span>
                          </span>
                        </div>

                        {hasSavedProgress && (
                          <div className="mt-1.5 space-y-1">
                            <div className="flex items-center justify-between text-[10px] font-mono">
                              <span className="text-emerald-300 font-sans font-medium">
                                {isActivePlaying
                                  ? isAr
                                    ? 'قيد التشغيل'
                                    : isEn
                                      ? 'Playing now'
                                      : 'En cours'
                                  : isAr
                                    ? `استئناف عند ${formatTime(effectivePosition)}`
                                    : isEn
                                      ? `Resume at ${formatTime(effectivePosition)}`
                                      : `Reprendre à ${formatTime(effectivePosition)}`}
                              </span>
                              {effectiveDuration > 0 && (
                                <span className="text-stone-400 tabular-nums" dir="ltr">
                                  {formatTime(effectivePosition)} / {formatTime(effectiveDuration)}
                                </span>
                              )}
                            </div>
                            {effectiveDuration > 0 && (
                              <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-gold-main transition-all"
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </button>

                    {/* Remove single item from history */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveHistoryItem(item);
                      }}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0 self-center"
                      title={
                        isAr
                          ? 'إزالة من السجل'
                          : isEn
                            ? 'Remove from history'
                            : 'Retirer de l’historique'
                      }
                      aria-label={
                        isAr
                          ? `إزالة سورة ${item.surahNameArabic} من السجل`
                          : isEn
                            ? `Remove ${item.surahName} from history`
                            : `Retirer ${item.surahName} de l’historique`
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer with Two-Step Clear History Confirmation */}
          {recentHistory.length > 0 && (
            <div className="px-3.5 py-2 border-t border-white/10 bg-black/25 flex items-center justify-between gap-2">
              <span className="text-[10px] text-stone-400 font-sans">
                {isAr
                  ? 'اضغط على سورة للاستئناف فوراً'
                  : isEn
                    ? 'Tap any surah to resume quickly'
                    : 'Cliquez pour reprendre rapidement'}
              </span>

              <div className="flex items-center gap-1.5">
                {confirmClearHistory && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearHistory(false)}
                    className="px-2 py-1 rounded-lg text-[10px] text-stone-300 hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : isEn ? 'Cancel' : 'Annuler'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className={`px-2 py-1 rounded-lg text-[10px] font-medium transition-colors cursor-pointer ${
                    confirmClearHistory
                      ? 'bg-red-500/20 text-red-300 border border-red-400/40 hover:bg-red-500/30'
                      : 'text-stone-400 hover:text-red-300 hover:bg-white/5'
                  }`}
                >
                  {confirmClearHistory
                    ? isAr
                      ? 'تأكيد المسح؟'
                      : isEn
                        ? 'Confirm clear?'
                        : 'Confirmer ?'
                    : isAr
                      ? 'مسح السجل'
                      : isEn
                        ? 'Clear history'
                        : 'Tout effacer'}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  const renderSharePopover = (positionClasses: string) => {
    const { title, text, url } = getSharePayload();
    const encodedUrl = encodeURIComponent(url);
    const encodedText = encodeURIComponent(`${text} `);
    const encodedFull = encodeURIComponent(`${text}\n${url}`);

    const socialLinks = [
      {
        id: 'whatsapp',
        label: 'WhatsApp',
        href: `https://wa.me/?text=${encodedFull}`,
        badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30 hover:bg-emerald-500/25'
      },
      {
        id: 'x',
        label: 'X / Twitter',
        href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
        badgeClass: 'bg-white/10 text-stone-100 border-white/15 hover:bg-white/20'
      },
      {
        id: 'facebook',
        label: 'Facebook',
        href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
        badgeClass: 'bg-blue-500/15 text-blue-200 border-blue-400/30 hover:bg-blue-500/25'
      },
      {
        id: 'telegram',
        label: 'Telegram',
        href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
        badgeClass: 'bg-sky-500/15 text-sky-200 border-sky-400/30 hover:bg-sky-500/25'
      }
    ];

    return (
      <AnimatePresence>
        {showShareMenu && (
          <motion.div
            role="dialog"
            aria-label={isAr ? 'مشاركة السورة' : isEn ? 'Share Surah' : 'Partager la sourate'}
            dir={isAr ? 'rtl' : 'ltr'}
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className={`absolute ${positionClasses} w-[min(23rem,calc(100vw-1.5rem))] bg-[#1A140E]/98 border border-gold-main/35 rounded-2xl shadow-2xl backdrop-blur-xl z-50 overflow-hidden text-white`}
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-white/10 bg-gradient-to-r from-emerald-950/70 via-[#1A140E] to-[#1A140E] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-xl bg-gold-main/15 border border-gold-main/35 flex items-center justify-center shrink-0">
                  <Share2 className="w-3.5 h-3.5 text-gold-light" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-serif font-bold text-gold-light truncate">
                    {isAr
                      ? 'مشاركة السورة'
                      : isEn
                        ? 'Share Surah'
                        : 'Partager la sourate'}
                  </h3>
                  <p className="text-[10px] text-stone-400 font-sans truncate">
                    {title}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowShareMenu(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                aria-label={isAr ? 'إغلاق' : isEn ? 'Close' : 'Fermer'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Social Network Links & Copy URL */}
            <div className="p-3.5 space-y-3">
              <p className="text-[11px] text-stone-300 leading-relaxed">
                {text}
              </p>

              <div className="grid grid-cols-2 gap-2">
                {socialLinks.map((net) => (
                  <a
                    key={net.id}
                    href={net.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setShowShareMenu(false)}
                    className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 transition-colors ${net.badgeClass}`}
                  >
                    <span className="truncate">{net.label}</span>
                    <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
                  </a>
                ))}
              </div>

              {/* Direct Link Copy Box */}
              <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-black/40 border border-white/10">
                <span
                  className="text-[11px] font-mono text-stone-300 truncate flex-1 px-2 select-all"
                  dir="ltr"
                >
                  {url}
                </span>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                    copiedShareUrl
                      ? 'bg-emerald-500 text-ink'
                      : 'bg-gold-main hover:bg-gold-light text-ink'
                  }`}
                >
                  {copiedShareUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تم النسخ' : isEn ? 'Copied' : 'Copié'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{isAr ? 'نسخ' : isEn ? 'Copy' : 'Copier'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  };

  // MINI BANNER WHEN MINIMIZED (with compact interactive progress bar, favorites, history & share popovers)
  if (isMinimized) {
    return (
      <aside
        ref={playerContainerRef}
        aria-label={lang === 'ar' ? 'مشغل القرآن الصوتي' : 'Lecteur audio du Coran'}
        className="fixed bottom-4 right-4 z-50 max-w-[calc(100vw-2rem)] print:hidden"
      >
        {/* Favorites, Listening History & Share Popovers anchored above mini player */}
        {renderFavoritesPopover('bottom-full right-0 mb-2.5')}
        {renderHistoryPopover('bottom-full right-0 mb-2.5')}
        {renderSharePopover('bottom-full right-0 mb-2.5')}

        {/* Subtle Feedback Pill above mini player */}
        <AnimatePresence>
          {favoriteFeedback && !showFavoritesMenu && !showHistoryMenu && !showShareMenu && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="mb-2 px-3 py-1.5 rounded-xl bg-[#1A140E]/95 border border-gold-main/35 text-[11px] text-gold-light shadow-xl flex items-center justify-center gap-1.5 backdrop-blur-md"
            >
              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">{getFeedbackMessage()}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="bg-gradient-to-r from-ink via-emerald-950 to-ink text-white border border-gold-main/40 rounded-2xl px-3.5 pt-2.5 pb-2 shadow-2xl backdrop-blur-md flex flex-col gap-1.5 min-w-[270px] sm:min-w-[320px]"
        >
          <div className="flex items-center justify-between gap-2">
            {/* Pulsing audio wave icon */}
            <div className="relative flex items-center justify-center shrink-0">
              <span className={`w-8 h-8 rounded-full bg-gold-main/20 flex items-center justify-center text-gold-light ${isPlaying ? 'animate-pulse' : ''}`}>
                <Music className="w-4 h-4 text-gold-main" />
              </span>
              {isPlaying && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-ink animate-ping" />
              )}
            </div>

            {/* Surah, Reciter & Live time */}
            <div className="text-left cursor-pointer flex-1 min-w-0" onClick={toggleMinimize}>
              <p className="text-xs font-serif font-bold text-gold-light leading-tight truncate">
                {currentSurah.number}. {lang === 'ar' ? currentSurah.name : currentSurah.englishName}
              </p>
              <div className="flex items-center gap-2 text-[10px] text-stone-300 font-sans">
                <span className="truncate max-w-[105px]">{currentReciter.name}</span>
                <span className="text-gold-light/80 font-mono tabular-nums shrink-0" dir="ltr">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>
            </div>

            {/* Quick Favorite Toggle */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleToggleFavorite(currentSurah);
              }}
              aria-pressed={isCurrentFavorite}
              className={`p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer shrink-0 ${
                isCurrentFavorite
                  ? 'text-red-400'
                  : 'text-stone-400 hover:text-white'
              }`}
              title={
                isCurrentFavorite
                  ? (isAr ? 'إزالة من المفضلة' : isEn ? 'Remove from favorites' : 'Retirer des favoris')
                  : (isAr ? 'إضافة للمفضلة' : isEn ? 'Add to favorites' : 'Ajouter aux favoris')
              }
              aria-label={isAr ? 'تبديل المفضلة' : isEn ? 'Toggle favorite' : 'Ajouter ou retirer des favoris'}
            >
              <Heart className={`w-3.5 h-3.5 transition-transform active:scale-125 ${isCurrentFavorite ? 'fill-current text-red-500' : ''}`} />
            </button>

            {/* Open Favorites Drawer */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openFavoritesMenu();
              }}
              aria-expanded={showFavoritesMenu}
              className={`px-1.5 py-1 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0 border ${
                showFavoritesMenu
                  ? 'bg-gold-main text-ink border-gold-main'
                  : 'bg-white/10 hover:bg-white/15 text-gold-light border-white/10'
              }`}
              title={isAr ? 'عرض السور المفضلة' : isEn ? 'View favorite surahs' : 'Afficher mes sourates favorites'}
              aria-label={isAr ? 'السور المفضلة' : isEn ? 'Favorite surahs' : 'Sourates favorites'}
            >
              <span>{favoriteSurahObjects.length}</span>
            </button>

            {/* Open Listening History Drawer */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openHistoryMenu();
              }}
              aria-expanded={showHistoryMenu}
              className={`px-1.5 py-1 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0 border ${
                showHistoryMenu
                  ? 'bg-gold-main text-ink border-gold-main'
                  : 'bg-white/10 hover:bg-white/15 text-emerald-200 border-white/10'
              }`}
              title={
                isAr
                  ? 'سجل الاستماع (آخر ٥ سور)'
                  : isEn
                    ? 'Listening history (last 5 surahs)'
                    : 'Historique de lecture (5 dernières sourates)'
              }
              aria-label={
                isAr ? 'سجل الاستماع' : isEn ? 'Listening history' : 'Historique de lecture'
              }
            >
              <History className="w-3 h-3" />
              <span>{recentHistory.length}</span>
            </button>

            {/* Quick Share Current Surah (Web Share API) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleShareSurah();
              }}
              aria-expanded={showShareMenu}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 border ${
                showShareMenu
                  ? 'bg-gold-main text-ink border-gold-main'
                  : 'bg-white/10 hover:bg-white/15 text-gold-light border-white/10'
              }`}
              title={
                isAr
                  ? 'مشاركة السورة'
                  : isEn
                    ? 'Share current surah'
                    : 'Partager la sourate en cours'
              }
              aria-label={
                isAr
                  ? 'مشاركة السورة'
                  : isEn
                    ? 'Share current surah'
                    : 'Partager la sourate en cours'
              }
            >
              <Share2 className="w-3 h-3" />
            </button>

            {/* Quick Play/Pause */}
            <button
              type="button"
              onClick={togglePlay}
              className="w-8 h-8 rounded-full bg-gold-main hover:bg-gold-light text-ink flex items-center justify-center transition-all cursor-pointer shadow-md shrink-0"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            {/* Expand Button */}
            <button
              type="button"
              onClick={toggleMinimize}
              className="p-1.5 rounded-full hover:bg-white/10 text-stone-300 hover:text-white transition-colors cursor-pointer shrink-0"
              title={lang === 'ar' ? 'توسيع المشغل' : 'Agrandir le lecteur'}
              aria-label={lang === 'ar' ? 'توسيع المشغل' : 'Agrandir le lecteur'}
            >
              <ChevronUp className="w-4 h-4" />
            </button>
          </div>

          {/* Interactive Compact Progress Bar */}
          <AudioProgressBar
            currentTime={currentTime}
            duration={duration}
            bufferedTime={bufferedTime}
            isLoading={isLoading}
            isPlaying={isPlaying}
            compact
            onChange={(val) => seekTo(val)}
            formatTime={formatTime}
            ariaLabel={
              lang === 'ar'
                ? 'شريط التقدم الصوتي للقرآن'
                : lang === 'en'
                  ? 'Quran audio progress bar'
                  : 'Barre de progression audio du Coran'
            }
          />
        </motion.div>
      </aside>
    );
  }

  return (
    <aside
      ref={playerContainerRef}
      aria-label={lang === 'ar' ? 'مشغل القرآن الصوتي المستمر' : 'Lecteur audio persistant du Coran'}
      className="fixed bottom-0 left-0 right-0 z-50 print:hidden"
    >
      {/* Popovers Mes Sourates Favorites, Historique de lecture & Partage */}
      {renderFavoritesPopover('bottom-full right-3 sm:right-6 lg:right-8 mb-2.5')}
      {renderHistoryPopover('bottom-full right-3 sm:right-6 lg:right-8 mb-2.5')}
      {renderSharePopover('bottom-full right-3 sm:right-6 lg:right-8 mb-2.5')}

      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="w-full bg-[#120E0A]/95 text-white border-t border-gold-main/30 backdrop-blur-xl shadow-[0_-8px_30px_rgba(0,0,0,0.6)]"
      >
        {/* LIGNE FINE ARABESQUE DORÉE */}
        <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-gold-main to-transparent opacity-80" />

        {/* NOTIFICATION D'ÉTAT TEMPORAIRE (ex: serveur alternatif ou confirmation favoris) */}
        {audioNotice && (
          <div className="bg-emerald-950/90 border-b border-emerald-500/30 px-4 py-1 text-center text-xs text-emerald-200 flex items-center justify-center gap-2 animate-fadeIn">
            <Sparkles className="w-3.5 h-3.5 text-gold-main" />
            <span>{audioNotice}</span>
          </div>
        )}

        <AnimatePresence>
          {favoriteFeedback && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden bg-gold-main/15 border-b border-gold-main/25"
            >
              <div className="px-4 py-1 text-center text-xs text-gold-light flex items-center justify-center gap-2">
                {favoriteFeedback.action.startsWith('share_') ? (
                  <Share2 className="w-3.5 h-3.5 text-gold-light" />
                ) : favoriteFeedback.action.startsWith('history_') ? (
                  <History className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      favoriteFeedback.action === 'added'
                        ? 'text-red-400 fill-current'
                        : 'text-stone-300'
                    }`}
                  />
                )}
                <span>{getFeedbackMessage()}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3">
          
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
            
            {/* GAUCHE : INFOS SOURATE & RÉCITATEUR */}
            <div className="flex items-center justify-between lg:justify-start gap-3 min-w-[240px]">
              
              <div className="flex items-center gap-3">
                {/* Icône du disque Coran */}
                <div 
                  onClick={handleOpenFullQuran}
                  className="relative group w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-gold-main/30 via-emerald-950/60 to-black/80 border border-gold-main/40 flex items-center justify-center shrink-0 cursor-pointer overflow-hidden shadow-inner"
                  title={lang === 'ar' ? 'فتح صفحة القراءة الكاملة' : 'Ouvrir la page complète du Coran'}
                >
                  <span className={`text-base font-serif font-bold text-gold-light select-none ${isPlaying ? 'animate-pulse' : ''}`}>
                    {currentSurah.number}
                  </span>
                  <div className="absolute inset-0 bg-gold-main/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <BookOpen className="w-4 h-4 text-white" />
                  </div>
                </div>

                {/* Titres de la sourate */}
                <div className="text-left select-none">
                  <div className="flex items-center gap-2">
                    <span 
                      onClick={handleOpenFullQuran}
                      className="font-serif font-bold text-sm sm:text-base text-gold-light hover:text-gold-main transition-colors cursor-pointer leading-tight flex items-center gap-1.5"
                    >
                      <span>{currentSurah.number}.</span>
                      <span>{lang === 'ar' ? currentSurah.name : currentSurah.englishName}</span>
                    </span>

                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-stone-300 font-sans uppercase">
                      {currentSurah.revelationType === 'Meccan' ? (lang === 'ar' ? 'مكية' : 'Mecquoise') : (lang === 'ar' ? 'مدنية' : 'Médinoise')}
                    </span>

                    {/* Bouton Favori Sourate */}
                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(currentSurah)}
                      aria-pressed={isCurrentFavorite}
                      className={`p-1 rounded-full hover:bg-white/10 transition-colors cursor-pointer ${
                        isCurrentFavorite
                          ? 'text-red-400'
                          : 'text-stone-400 hover:text-white'
                      }`}
                      title={
                        isCurrentFavorite
                          ? (isAr ? 'إزالة السورة من المفضلة' : isEn ? 'Remove from favorites' : 'Retirer des favoris')
                          : (isAr ? 'إضافة السورة إلى المفضلة' : isEn ? 'Add to favorites' : 'Ajouter aux favoris')
                      }
                      aria-label={
                        isCurrentFavorite
                          ? (isAr ? 'إزالة السورة من المفضلة' : isEn ? 'Remove surah from favorites' : 'Retirer la sourate des favoris')
                          : (isAr ? 'إضافة السورة إلى المفضلة' : isEn ? 'Add surah to favorites' : 'Ajouter la sourate aux favoris')
                      }
                    >
                      <Heart className={`w-3.5 h-3.5 transition-transform active:scale-125 ${isCurrentFavorite ? 'fill-current text-red-500' : ''}`} />
                    </button>
                  </div>

                  {/* Sélecteur de Récitateur en popover */}
                  <div className="relative mt-0.5">
                    <button
                      type="button"
                      onClick={openReciterMenu}
                      className="text-xs text-stone-300 hover:text-gold-light transition-colors flex items-center gap-1 cursor-pointer font-sans"
                    >
                      <span>🎙️ {currentReciter.name}</span>
                      <ChevronDown className="w-3 h-3 text-gold-main" />
                    </button>

                    {/* Popover choix récitateur */}
                    {showReciterMenu && (
                      <div className="absolute bottom-full left-0 mb-2 w-64 bg-[#1A140E] border border-gold-main/30 rounded-2xl p-2 shadow-2xl z-50 space-y-1 backdrop-blur-md">
                        <div className="px-2 py-1 text-[10px] uppercase font-bold text-stone-400 border-b border-white/10 mb-1 flex items-center justify-between">
                          <span>{lang === 'ar' ? 'اختر القارئ' : 'Choisir le Récitateur'}</span>
                          <span className="text-gold-main font-mono">114 Sourates</span>
                        </div>
                        {reciters.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              setReciter(r);
                              setShowReciterMenu(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                              r.id === currentReciter.id 
                                ? 'bg-gold-main text-ink font-bold' 
                                : 'text-stone-300 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span className="truncate">{r.name}</span>
                            <span className="text-[10px] opacity-75 font-amiri">{r.localName}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Boutons d'action pour écran mobile (Partager / Historique / Favoris / Réduire / Fermer) */}
              <div className="flex lg:hidden items-center gap-1">
                <button
                  type="button"
                  onClick={handleShareSurah}
                  aria-expanded={showShareMenu}
                  className={`p-1.5 rounded-lg transition-colors flex items-center justify-center cursor-pointer border ${
                    showShareMenu
                      ? 'bg-gold-main text-ink border-gold-main'
                      : 'bg-white/10 text-gold-light hover:bg-white/15 border-white/10'
                  }`}
                  title={
                    isAr
                      ? 'مشاركة السورة'
                      : isEn
                        ? 'Share surah'
                        : 'Partager la sourate'
                  }
                  aria-label={
                    isAr
                      ? 'مشاركة السورة'
                      : isEn
                        ? 'Share surah'
                        : 'Partager la sourate'
                  }
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={openHistoryMenu}
                  aria-expanded={showHistoryMenu}
                  className={`px-2 py-1.5 rounded-lg transition-colors flex items-center gap-1 text-xs font-medium cursor-pointer border ${
                    showHistoryMenu
                      ? 'bg-gold-main text-ink border-gold-main font-bold'
                      : 'bg-white/10 text-emerald-200 hover:bg-white/15 border-white/10'
                  }`}
                  title={
                    isAr
                      ? 'سجل الاستماع'
                      : isEn
                        ? 'Listening history'
                        : 'Historique de lecture'
                  }
                  aria-label={
                    isAr
                      ? 'سجل الاستماع'
                      : isEn
                        ? 'Listening history'
                        : 'Historique de lecture'
                  }
                >
                  <History className="w-3.5 h-3.5" />
                  <span className="font-mono text-[11px]">{recentHistory.length}</span>
                </button>
                <button
                  type="button"
                  onClick={openFavoritesMenu}
                  aria-expanded={showFavoritesMenu}
                  className={`px-2 py-1.5 rounded-lg transition-colors flex items-center gap-1 text-xs font-medium cursor-pointer border ${
                    showFavoritesMenu
                      ? 'bg-gold-main text-ink border-gold-main font-bold'
                      : 'bg-white/10 text-gold-light hover:bg-white/15 border-white/10'
                  }`}
                  title={isAr ? 'السور المفضلة' : isEn ? 'Favorite surahs' : 'Mes sourates favorites'}
                  aria-label={isAr ? 'السور المفضلة' : isEn ? 'Favorite surahs' : 'Mes sourates favorites'}
                >
                  <Heart className={`w-3.5 h-3.5 ${showFavoritesMenu ? 'fill-current' : 'text-red-400 fill-current'}`} />
                  <span className="font-mono text-[11px]">{favoriteSurahObjects.length}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleMinimize}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-white transition-colors"
                  title={lang === 'ar' ? 'تصغير' : 'Réduire'}
                  aria-label={lang === 'ar' ? 'تصغير' : 'Réduire'}
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={closePlayer}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-red-300 transition-colors"
                  title={lang === 'ar' ? 'إغلاق' : 'Fermer le lecteur'}
                  aria-label={lang === 'ar' ? 'إغلاق' : 'Fermer le lecteur'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

            </div>

            {/* CENTRE : BOUTONS DE LECTURE (Précédent, -10s, Play/Pause, +10s, Suivant) & BARRE DE PROGRESSION */}
            <div className="flex-1 max-w-2xl mx-auto w-full flex flex-col items-center gap-1">
              
              {/* Commandes Playback */}
              <div className="flex items-center gap-2 sm:gap-4">
                
                {/* Boucle / Loop */}
                <button
                  type="button"
                  onClick={toggleLoop}
                  className={`p-2 rounded-xl transition-all cursor-pointer ${
                    isLooping 
                      ? 'bg-gold-main/20 text-gold-light border border-gold-main/40' 
                      : 'text-stone-400 hover:text-white'
                  }`}
                  title={isLooping ? (lang === 'ar' ? 'تكرار السورة مفعل' : 'Répétition activée') : (lang === 'ar' ? 'تكرار السورة' : 'Répéter la sourate')}
                  aria-label={isLooping ? 'Désactiver la boucle' : 'Activer la boucle'}
                >
                  <Repeat className="w-4 h-4" />
                </button>

                {/* Sourate Précédente */}
                <button
                  type="button"
                  onClick={prevSurah}
                  className="p-2 rounded-xl hover:bg-white/10 text-stone-300 hover:text-white transition-all cursor-pointer"
                  title={lang === 'ar' ? 'السورة السابقة' : 'Sourate précédente'}
                  aria-label={lang === 'ar' ? 'السورة السابقة' : 'Sourate précédente'}
                >
                  <SkipBack className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
                </button>

                {/* Reculer de 10 secondes */}
                <button
                  type="button"
                  onClick={() => skipBy(-10)}
                  disabled={duration <= 0}
                  className="px-2 py-1.5 rounded-xl hover:bg-white/10 text-stone-300 hover:text-gold-light transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-0.5 text-[10px] font-mono font-bold"
                  title={lang === 'ar' ? 'تراجع ١٠ ثوانٍ' : lang === 'en' ? 'Rewind 10s' : 'Reculer de 10 s'}
                  aria-label={lang === 'ar' ? 'تراجع ١٠ ثوانٍ' : lang === 'en' ? 'Rewind 10 seconds' : 'Reculer de 10 secondes'}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>10</span>
                </button>

                {/* Bouton Principal PLAY / PAUSE */}
                <button
                  type="button"
                  onClick={togglePlay}
                  disabled={isLoading}
                  className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-r from-gold-main to-gold-light hover:from-gold-light hover:to-gold-main text-ink flex items-center justify-center transition-all cursor-pointer shadow-lg shadow-gold-main/20 active:scale-95 disabled:opacity-50"
                  aria-label={isPlaying ? 'Pause' : 'Lecture'}
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-5 h-5 fill-current" />
                  ) : (
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  )}
                </button>

                {/* Avancer de 10 secondes */}
                <button
                  type="button"
                  onClick={() => skipBy(10)}
                  disabled={duration <= 0}
                  className="px-2 py-1.5 rounded-xl hover:bg-white/10 text-stone-300 hover:text-gold-light transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-0.5 text-[10px] font-mono font-bold"
                  title={lang === 'ar' ? 'تقديم ١٠ ثوانٍ' : lang === 'en' ? 'Forward 10s' : 'Avancer de 10 s'}
                  aria-label={lang === 'ar' ? 'تقديم ١٠ ثوانٍ' : lang === 'en' ? 'Forward 10 seconds' : 'Avancer de 10 secondes'}
                >
                  <span>10</span>
                  <RotateCw className="w-3.5 h-3.5" />
                </button>

                {/* Sourate Suivante */}
                <button
                  type="button"
                  onClick={nextSurah}
                  className="p-2 rounded-xl hover:bg-white/10 text-stone-300 hover:text-white transition-all cursor-pointer"
                  title={lang === 'ar' ? 'السورة التالية' : 'Sourate suivante'}
                  aria-label={lang === 'ar' ? 'السورة التالية' : 'Sourate suivante'}
                >
                  <SkipForward className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
                </button>

                {/* Vitesse de lecture Popover */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={openSpeedMenu}
                    className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-mono text-stone-300 hover:text-gold-light transition-colors cursor-pointer border border-white/10 flex items-center gap-1"
                    title={lang === 'ar' ? 'سرعة التلاوة' : 'Vitesse de récitation'}
                  >
                    <span>{playbackRate}x</span>
                  </button>

                  {showSpeedMenu && (
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-[#1A140E] border border-gold-main/30 rounded-xl p-1 shadow-xl z-50 flex gap-1">
                      {speedOptions.map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => {
                            setPlaybackRate(rate);
                            setShowSpeedMenu(false);
                          }}
                          className={`px-2 py-1 rounded-lg text-xs font-mono transition-colors ${
                            playbackRate === rate ? 'bg-gold-main text-ink font-bold' : 'text-stone-300 hover:bg-white/10'
                          }`}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  )}
                </div>

              </div>

              {/* Barre de progression interactive avec mise en mémoire tampon, infobulle & minuteur */}
              <div className="w-full">
                <AudioProgressBar
                  currentTime={currentTime}
                  duration={duration}
                  bufferedTime={bufferedTime}
                  isLoading={isLoading}
                  isPlaying={isPlaying}
                  onChange={(val) => seekTo(val)}
                  formatTime={formatTime}
                  ariaLabel={
                    lang === 'ar'
                      ? 'شريط التقدم الصوتي للقرآن'
                      : lang === 'en'
                        ? 'Quran audio progress bar'
                        : 'Barre de progression audio du Coran'
                  }
                />
              </div>

            </div>

            {/* DROITE : CONTRÔLE DU VOLUME, LIEN CORAN COMPLET & FENÊTRE */}
            <div className="hidden lg:flex items-center justify-end gap-3 min-w-[240px]">
              
              {/* Slider de Volume */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="p-1.5 text-stone-400 hover:text-white transition-colors cursor-pointer"
                  title={isMuted ? 'Activer le son' : 'Couper le son'}
                  aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-red-400" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-stone-300" />
                  )}
                </button>

                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="w-20 h-1.5 rounded-full accent-gold-main bg-white/20 cursor-pointer"
                  title={`Volume: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
                  aria-label="Volume"
                />
              </div>

              <div className="h-5 w-[1px] bg-white/15 mx-1" />

              {/* Accès rapide à l'historique de lecture (5 dernières sourates) */}
              <button
                type="button"
                onClick={openHistoryMenu}
                aria-expanded={showHistoryMenu}
                className={`py-1.5 px-2.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer border ${
                  showHistoryMenu
                    ? 'bg-gold-main text-ink border-gold-main font-bold shadow-md shadow-gold-main/20'
                    : 'bg-white/10 hover:bg-emerald-500/20 text-emerald-100 hover:text-white border-white/10'
                }`}
                title={
                  isAr
                    ? 'عرض سجل الاستماع (آخر ٥ سور)'
                    : isEn
                      ? 'View listening history (last 5 surahs)'
                      : 'Afficher l’historique de lecture (5 dernières sourates)'
                }
                aria-label={
                  isAr ? 'سجل الاستماع' : isEn ? 'Listening history' : 'Historique de lecture'
                }
              >
                <History
                  className={`w-3.5 h-3.5 ${
                    showHistoryMenu ? 'text-ink' : 'text-emerald-300'
                  }`}
                />
                <span className="hidden xl:inline">
                  {isAr ? 'السجل' : isEn ? 'History' : 'Historique'}
                </span>
                <span
                  className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                    showHistoryMenu
                      ? 'bg-ink/20 text-ink'
                      : 'bg-emerald-500/20 text-emerald-200'
                  }`}
                >
                  {recentHistory.length}
                </span>
              </button>

              {/* Accès rapide aux sourates favorites (localStorage) */}
              <button
                type="button"
                onClick={openFavoritesMenu}
                aria-expanded={showFavoritesMenu}
                className={`py-1.5 px-2.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer border ${
                  showFavoritesMenu
                    ? 'bg-gold-main text-ink border-gold-main font-bold shadow-md shadow-gold-main/20'
                    : 'bg-white/10 hover:bg-gold-main/20 text-gold-light hover:text-white border-white/10'
                }`}
                title={isAr ? 'عرض السور المفضلة' : isEn ? 'View favorite surahs' : 'Afficher mes sourates favorites'}
                aria-label={isAr ? 'السور المفضلة' : isEn ? 'Favorite surahs' : 'Sourates favorites'}
              >
                <Heart className={`w-3.5 h-3.5 ${showFavoritesMenu ? 'fill-current text-ink' : 'fill-current text-red-400'}`} />
                <span className="hidden xl:inline">{isAr ? 'المفضلة' : isEn ? 'Favorites' : 'Favoris'}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                    showFavoritesMenu
                      ? 'bg-ink/20 text-ink'
                      : 'bg-gold-main/20 text-gold-light'
                  }`}
                >
                  {favoriteSurahObjects.length}
                </span>
              </button>

              {/* Partager la sourate en cours (API Web Share native + fallback) */}
              <button
                type="button"
                onClick={handleShareSurah}
                aria-expanded={showShareMenu}
                className={`py-1.5 px-2.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer border ${
                  showShareMenu
                    ? 'bg-gold-main text-ink border-gold-main font-bold shadow-md shadow-gold-main/20'
                    : 'bg-white/10 hover:bg-gold-main/20 text-gold-light hover:text-white border-white/10'
                }`}
                title={
                  isAr
                    ? 'مشاركة رابط السورة'
                    : isEn
                      ? 'Share surah link'
                      : 'Partager le lien de la sourate'
                }
                aria-label={
                  isAr
                    ? 'مشاركة رابط السورة'
                    : isEn
                      ? 'Share surah link'
                      : 'Partager le lien de la sourate'
                }
              >
                <Share2
                  className={`w-3.5 h-3.5 ${
                    showShareMenu ? 'text-ink' : 'text-gold-main'
                  }`}
                />
                <span className="hidden xl:inline">
                  {isAr ? 'مشاركة' : isEn ? 'Share' : 'Partager'}
                </span>
              </button>

              {/* Accès complet à la page Coran avec versets et tafsir */}
              <button
                type="button"
                onClick={handleOpenFullQuran}
                className="py-1.5 px-2.5 rounded-xl bg-white/10 hover:bg-gold-main/20 text-gold-light hover:text-white text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer border border-white/10"
                title={lang === 'ar' ? 'فتح صفحة تلاوة الآيات' : 'Ouvrir la lecture intégrale des versets'}
              >
                <BookOpen className="w-3.5 h-3.5 text-gold-main" />
                <span className="hidden xl:inline">{lang === 'ar' ? 'المصحف' : 'Versets'}</span>
              </button>

              {/* Réduire le lecteur en pastille flottante */}
              <button
                type="button"
                onClick={toggleMinimize}
                className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title={lang === 'ar' ? 'تصغير المشغل' : 'Réduire en bas de l\'écran'}
                aria-label={lang === 'ar' ? 'تصغير المشغل' : 'Réduire le lecteur'}
              >
                <ChevronDown className="w-4 h-4" />
              </button>

              {/* Fermer le lecteur */}
              <button
                type="button"
                onClick={closePlayer}
                className="p-2 rounded-xl text-stone-400 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
                title={lang === 'ar' ? 'إغلاق المشغل' : 'Fermer le lecteur'}
                aria-label={lang === 'ar' ? 'إغلاق المشغل' : 'Fermer le lecteur'}
              >
                <X className="w-4 h-4" />
              </button>

            </div>

          </div>

        </div>
      </motion.div>
    </aside>
  );
}
