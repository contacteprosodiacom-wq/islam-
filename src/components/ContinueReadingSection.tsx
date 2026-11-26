import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  FileText,
  Play,
  Pause,
  Sparkles,
  X
} from 'lucide-react';
import { Language, Route } from '../types';
import {
  clearReadingProgress,
  LastReadArticle,
  LastReadSurah,
  loadReadingProgress,
  READING_PROGRESS_EVENT,
  READING_PROGRESS_STORAGE_KEY,
  ReadingProgressState
} from '../lib/reading-progress';
import { useQuranAudio } from '../lib/quran-audio-context';
import { useContentStore } from '../lib/content-store';
import { all114Surahs } from '../data/all-114-surahs';

interface ContinueReadingSectionProps {
  lang: Language;
  onNavigate: (route: Route, params?: any) => void;
}

export default function ContinueReadingSection({
  lang,
  onNavigate
}: ContinueReadingSectionProps) {
  const [progress, setProgress] = useState<ReadingProgressState>(() =>
    loadReadingProgress()
  );
  const { reciters, articles } = useContentStore();
  const { currentSurah, currentReciter, isPlaying, playSurah, togglePlay } =
    useQuranAudio();

  const isAr = lang === 'ar';
  const isEn = lang === 'en';

  useEffect(() => {
    const syncProgress = () => {
      setProgress(loadReadingProgress());
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === READING_PROGRESS_STORAGE_KEY || event.key === null) {
        syncProgress();
      }
    };

    window.addEventListener(READING_PROGRESS_EVENT, syncProgress);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(READING_PROGRESS_EVENT, syncProgress);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const formatRelativeTime = (timestamp: number) => {
    if (!timestamp || !Number.isFinite(timestamp)) return '';
    const diffMs = Math.max(0, Date.now() - timestamp);
    const mins = Math.floor(diffMs / 60000);
    const hours = Math.floor(diffMs / 3600000);
    const days = Math.floor(diffMs / 86400000);

    if (isAr) {
      if (mins < 2) return 'الآن';
      if (mins < 60) return `منذ ${mins} دقيقة`;
      if (hours < 24) return `منذ ${hours} ساعة`;
      if (days === 1) return 'أمس';
      return `منذ ${days} أيام`;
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

  const openSurah = (item: LastReadSurah) => {
    onNavigate('coran', {
      surahNumber: item.surahNumber,
      ...(item.reciterId ? { reciterId: item.reciterId } : {})
    });
  };

  const openArticle = (item: LastReadArticle) => {
    onNavigate('blog', { articleId: item.articleId });
  };

  const handleQuickPlaySurah = (item: LastReadSurah) => {
    const targetSurah = all114Surahs.find((s) => s.number === item.surahNumber);
    if (!targetSurah) {
      openSurah(item);
      return;
    }
    const targetReciter =
      (item.reciterId ? reciters.find((r) => r.id === item.reciterId) : undefined) ||
      currentReciter;

    if (currentSurah.number === targetSurah.number && currentReciter.id === targetReciter.id) {
      togglePlay();
    } else {
      playSurah(targetSurah, targetReciter);
    }
  };

  const latest = progress.latest;

  // Resolve up-to-date article metadata if available in store
  const resolvedArticle =
    latest?.type === 'article'
      ? articles.find((a) => a.id === latest.articleId)
      : null;

  const secondaryItem =
    latest?.type === 'surah'
      ? progress.lastArticle
      : latest?.type === 'article'
        ? progress.lastSurah
        : null;

  return (
    <section
      aria-label={
        isAr ? 'متابعة القراءة' : isEn ? 'Continue Reading' : 'Continuer ma lecture'
      }
      className="pt-10 pb-2 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-white border border-gold-main/30 rounded-3xl shadow-sm overflow-hidden relative"
      >
        {/* Subtle top gold accent line */}
        <div className="h-1 w-full bg-gradient-to-r from-emerald-main via-gold-main to-emerald-main" />

        {latest ? (
          <div>
            <div
              className={`grid grid-cols-1 lg:grid-cols-12 items-stretch ${
                isAr ? 'text-right' : 'text-left'
              }`}
            >
              {/* LEFT VISUAL PANEL */}
              {latest.type === 'surah' ? (
                <div
                  onClick={() => openSurah(latest)}
                  className={`lg:col-span-4 bg-gradient-to-br from-ink via-emerald-950 to-ink text-white p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden cursor-pointer group ${
                    isAr ? 'lg:order-2' : ''
                  }`}
                >
                  <div
                    className="absolute -bottom-6 -right-4 select-none opacity-[0.07] text-gold-main font-amiri text-8xl pointer-events-none"
                    aria-hidden="true"
                  >
                    {latest.surahNameArabic}
                  </div>

                  <div
                    className={`flex items-center justify-between gap-2 relative z-10 ${
                      isAr ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gold-main/20 border border-gold-main/35 text-gold-light text-[11px] font-bold font-mono">
                      <BookOpen className="w-3.5 h-3.5 text-gold-main" />
                      <span>
                        {isAr
                          ? `سورة رقم ${latest.surahNumber}`
                          : isEn
                            ? `Surah #${latest.surahNumber}`
                            : `Sourate n°${latest.surahNumber}`}
                      </span>
                    </span>

                    <span className="text-[11px] px-2.5 py-0.5 rounded-lg bg-white/10 text-emerald-200 font-sans">
                      {latest.revelationType === 'Meccan'
                        ? isAr
                          ? 'مكية'
                          : isEn
                            ? 'Meccan'
                            : 'Mecquoise'
                        : isAr
                          ? 'مدنية'
                          : isEn
                            ? 'Medinan'
                            : 'Médinoise'}
                    </span>
                  </div>

                  <div className="my-5 relative z-10 text-center">
                    <p
                      className="font-amiri text-3xl sm:text-4xl text-gold-light leading-snug group-hover:scale-[1.02] transition-transform"
                      dir="rtl"
                    >
                      سُورَةُ {latest.surahNameArabic}
                    </p>
                    <p className="text-xs text-stone-300 font-sans mt-1.5">
                      {latest.numberOfAyahs}{' '}
                      {isAr ? 'آية' : isEn ? 'verses' : 'versets'}
                    </p>
                  </div>

                  <div
                    className={`text-[11px] text-emerald-200/90 font-sans flex items-center justify-between gap-2 border-t border-white/10 pt-3 relative z-10 ${
                      isAr ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <span className="truncate">
                      {latest.reciterName
                        ? latest.reciterName
                        : isAr
                          ? 'القرآن الكريم'
                          : isEn
                            ? 'Holy Quran'
                            : 'Saint Coran'}
                    </span>
                    <span className="font-mono text-gold-light/90 shrink-0">
                      {formatRelativeTime(latest.timestamp)}
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => openArticle(latest)}
                  className={`lg:col-span-4 relative min-h-[200px] lg:min-h-[220px] overflow-hidden cursor-pointer group ${
                    isAr ? 'lg:order-2' : ''
                  }`}
                >
                  <img
                    src={resolvedArticle?.image || latest.image}
                    alt={(resolvedArticle?.title || latest.title)[lang]}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent" />
                  <span
                    className={`absolute top-4 ${
                      isAr ? 'right-4' : 'left-4'
                    } bg-emerald-main text-white text-[11px] font-bold px-3 py-1 rounded-lg uppercase tracking-wide shadow`}
                  >
                    {(resolvedArticle?.category || latest.category)[lang]}
                  </span>
                  <div
                    className={`absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-xs text-white/90 font-mono ${
                      isAr ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <span>
                      {resolvedArticle?.readTime || latest.readTime}{' '}
                      {isAr ? 'قراءة' : isEn ? 'read' : 'de lecture'}
                    </span>
                    <span className="text-gold-light">
                      {formatRelativeTime(latest.timestamp)}
                    </span>
                  </div>
                </div>
              )}

              {/* RIGHT CONTENT PANEL */}
              <div
                className={`lg:col-span-8 p-6 sm:p-7 flex flex-col justify-between gap-5 ${
                  isAr ? 'lg:order-1' : ''
                }`}
              >
                <div className="space-y-3">
                  {/* Top metadata & dismiss */}
                  <div
                    className={`flex items-center justify-between gap-3 ${
                      isAr ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <div
                      className={`flex flex-wrap items-center gap-2 ${
                        isAr ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gold-main/15 text-gold-dark text-xs font-bold border border-gold-main/30">
                        <Sparkles className="w-3.5 h-3.5 text-gold-main" />
                        <span>
                          {isAr
                            ? 'متابعة القراءة'
                            : isEn
                              ? 'Continue Reading'
                              : 'Continuer ma lecture'}
                        </span>
                      </span>

                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cream-main text-emerald-med text-[11px] font-semibold border border-emerald-main/15">
                        {latest.type === 'surah' ? (
                          <>
                            <BookOpen className="w-3 h-3" />
                            <span>
                              {isAr ? 'آخر سورة' : isEn ? 'Last Surah' : 'Dernière sourate'}
                            </span>
                          </>
                        ) : (
                          <>
                            <FileText className="w-3 h-3" />
                            <span>
                              {isAr ? 'آخر مقال' : isEn ? 'Last Article' : 'Dernier article'}
                            </span>
                          </>
                        )}
                      </span>

                      <span className="inline-flex items-center gap-1 text-[11px] text-text-sec font-mono">
                        <Clock className="w-3 h-3 text-gold-dark" />
                        <span>{formatRelativeTime(latest.timestamp)}</span>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={clearReadingProgress}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-ink hover:bg-gray-100 transition-colors cursor-pointer shrink-0"
                      title={
                        isAr
                          ? 'إخفاء ومسح سجل القراءة'
                          : isEn
                            ? 'Clear last read'
                            : 'Effacer la dernière lecture'
                      }
                      aria-label={
                        isAr
                          ? 'مسح سجل القراءة'
                          : isEn
                            ? 'Clear last read'
                            : 'Effacer la dernière lecture'
                      }
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Title & Subtitle */}
                  {latest.type === 'surah' ? (
                    <div className="space-y-1.5">
                      <h2 className="text-xl sm:text-2xl font-serif font-bold text-ink tracking-tight">
                        {isAr
                          ? `سورة ${latest.surahNameArabic}`
                          : isEn
                            ? `Surah ${latest.surahNumber}. ${latest.surahName}`
                            : `Sourate ${latest.surahNumber}. ${latest.surahName}`}
                      </h2>
                      <p className="text-sm text-text-sec font-sans leading-relaxed">
                        {isAr
                          ? `تابِع قراءة وتدبر آيات سورة ${latest.surahNameArabic} (${latest.numberOfAyahs} آية) مع التفسير والمعجم التفاعلي.`
                          : isEn
                            ? `${latest.englishNameTranslation || latest.frenchName} — Resume reading the ${latest.numberOfAyahs} verses with translation and interactive word lexicon.`
                            : `${latest.frenchName} — Reprenez votre lecture des ${latest.numberOfAyahs} versets avec traduction et lexique interactif.`}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <h2 className="text-xl sm:text-2xl font-serif font-bold text-ink tracking-tight leading-snug">
                        {(resolvedArticle?.title || latest.title)[lang]}
                      </h2>
                      <p className="text-sm text-text-sec font-sans leading-relaxed line-clamp-2">
                        {(resolvedArticle?.excerpt || latest.excerpt)[lang]}
                      </p>
                    </div>
                  )}
                </div>

                {/* Actions Row */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-100 ${
                    isAr ? 'flex-row-reverse' : ''
                  }`}
                >
                  <div
                    className={`flex flex-wrap items-center gap-2.5 ${
                      isAr ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        latest.type === 'surah'
                          ? openSurah(latest)
                          : openArticle(latest)
                      }
                      className={`px-5 py-2.5 bg-emerald-main hover:bg-emerald-med text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer active:scale-95 ${
                        isAr ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>
                        {isAr
                          ? 'متابعة القراءة'
                          : isEn
                            ? 'Continue reading'
                            : 'Continuer ma lecture'}
                      </span>
                      <ArrowRight
                        className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`}
                      />
                    </button>

                    {latest.type === 'surah' && (
                      <button
                        type="button"
                        onClick={() => handleQuickPlaySurah(latest)}
                        className={`px-4 py-2.5 bg-gold-main/15 hover:bg-gold-main/25 text-ink border border-gold-main/40 text-xs sm:text-sm font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer active:scale-95 ${
                          isAr ? 'flex-row-reverse' : ''
                        }`}
                      >
                        {currentSurah.number === latest.surahNumber && isPlaying ? (
                          <>
                            <Pause className="w-3.5 h-3.5 fill-current text-emerald-main" />
                            <span>{isAr ? 'إيقاف' : isEn ? 'Pause' : 'Pause'}</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current text-emerald-main" />
                            <span>{isAr ? 'استماع' : isEn ? 'Listen' : 'Écouter'}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Secondary quick-switch link if user also read the other content type */}
                  {secondaryItem && (
                    <button
                      type="button"
                      onClick={() =>
                        secondaryItem.type === 'surah'
                          ? openSurah(secondaryItem)
                          : openArticle(secondaryItem)
                      }
                      className={`text-xs text-text-sec hover:text-emerald-med font-sans flex items-center gap-1.5 transition-colors cursor-pointer max-w-full ${
                        isAr ? 'flex-row-reverse' : ''
                      }`}
                    >
                      {secondaryItem.type === 'surah' ? (
                        <>
                          <BookOpen className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                          <span className="truncate">
                            {isAr
                              ? `آخر سورة: ${secondaryItem.surahNameArabic}`
                              : isEn
                                ? `Last Surah: ${secondaryItem.surahName}`
                                : `Dernière sourate : ${secondaryItem.surahName}`}
                          </span>
                        </>
                      ) : (
                        <>
                          <FileText className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                          <span className="truncate max-w-[240px]">
                            {isAr
                              ? `آخر مقال: ${secondaryItem.title.ar}`
                              : isEn
                                ? `Last article: ${secondaryItem.title.en}`
                                : `Dernier article : ${secondaryItem.title.fr}`}
                          </span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Empty state for first-time visitors before opening a Surah or Article */
          <div
            className={`p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-gradient-to-r from-white via-cream-main/40 to-white ${
              isAr ? 'md:flex-row-reverse text-right' : 'text-left'
            }`}
          >
            <div
              className={`flex items-center gap-3.5 ${
                isAr ? 'flex-row-reverse' : ''
              }`}
            >
              <div className="w-11 h-11 rounded-2xl bg-emerald-main/10 border border-emerald-main/20 flex items-center justify-center text-emerald-main shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <div
                  className={`flex items-center gap-2 ${
                    isAr ? 'flex-row-reverse' : ''
                  }`}
                >
                  <h2 className="text-base sm:text-lg font-serif font-bold text-ink">
                    {isAr
                      ? 'متابعة القراءة'
                      : isEn
                        ? 'Continue Reading'
                        : 'Continuer ma lecture'}
                  </h2>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md bg-gold-main/15 text-gold-dark border border-gold-main/30">
                    {isAr ? 'حفظ محلي' : isEn ? 'Local save' : 'Sauvegarde locale'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-text-sec font-sans mt-0.5">
                  {isAr
                    ? 'ستظهر هنا تلقائياً آخر سورة أو مقال قمت بقراءته لتتمكن من العودة إليه بنقرة واحدة.'
                    : isEn
                      ? 'Your last consulted Surah or Blog article will appear here automatically so you can pick up right where you left off.'
                      : 'Votre dernière sourate ou article consulté s’affichera ici automatiquement pour reprendre votre lecture en un clic.'}
                </p>
              </div>
            </div>

            <div
              className={`flex flex-wrap items-center gap-2.5 shrink-0 ${
                isAr ? 'flex-row-reverse' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => onNavigate('coran')}
                className="px-4 py-2 rounded-xl bg-emerald-main hover:bg-emerald-med text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  {isAr ? 'قراءة القرآن' : isEn ? 'Read Quran' : 'Lire le Coran'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('blog')}
                className="px-4 py-2 rounded-xl bg-cream-main hover:bg-gold-main/20 text-ink border border-gold-main/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-gold-dark" />
                <span>
                  {isAr ? 'تصفح المقالات' : isEn ? 'Browse articles' : 'Lire un article'}
                </span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </section>
  );
}
