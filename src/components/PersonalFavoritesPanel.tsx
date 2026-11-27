import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Download,
  Heart,
  Play,
  Search,
  ShoppingBag,
  Trash2,
  Video as VideoIcon,
  X,
} from 'lucide-react';
import { Ebook, Language, Route, Video } from '../types';
import { videos as allVideos } from '../data/videos';
import { ebooks as allEbooks } from '../data/ebooks';
import { useMediaFavorites } from '../lib/media-favorites';
import ExportStatsModal from './ExportStatsModal';

interface PersonalFavoritesPanelProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  initialTab?: 'all' | 'videos' | 'ebooks';
  onOpenVideo?: (video: Video) => void;
  onOpenEbook?: (ebook: Ebook) => void;
  onNavigate?: (route: Route, params?: Record<string, string>) => void;
}

type FavoritesTab = 'all' | 'videos' | 'ebooks';

interface UnifiedFavoriteItem {
  kind: 'video' | 'ebook';
  id: string;
  savedAt: string;
  video?: Video;
  ebook?: Ebook;
}

const COPY: Record<
  Language,
  {
    kicker: string;
    title: string;
    subtitle: string;
    closeAria: string;
    tabAll: string;
    tabVideos: string;
    tabEbooks: string;
    searchPlaceholder: string;
    typeVideo: string;
    typeEbook: string;
    freeLabel: string;
    watchAction: string;
    downloadAction: string;
    openAction: string;
    removeAria: string;
    savedOn: string;
    emptyTitle: string;
    emptyBody: string;
    emptySearchTitle: string;
    emptySearchBody: string;
    browseVideos: string;
    browseEbooks: string;
    clearAll: string;
    confirmClear: string;
    cancel: string;
    localNotice: string;
    exportBtn: string;
  }
> = {
  fr: {
    kicker: 'ESPACE PERSONNEL LOCAL',
    title: 'Mes Favoris',
    subtitle: 'Vos vidéos et ebooks sauvegardés sur cet appareil pour un accès instantané.',
    closeAria: 'Fermer mes favoris',
    tabAll: 'Tous',
    tabVideos: 'Vidéos',
    tabEbooks: 'Ebooks',
    searchPlaceholder: 'Filtrer dans vos favoris...',
    typeVideo: 'Vidéo',
    typeEbook: 'Ebook',
    freeLabel: 'Gratuit',
    watchAction: 'Regarder',
    downloadAction: 'Télécharger',
    openAction: 'Ouvrir',
    removeAria: 'Retirer des favoris',
    savedOn: 'Ajouté le',
    emptyTitle: 'Votre espace favoris est vide',
    emptyBody:
      'Cliquez sur l’icône cœur sur n’importe quelle vidéo ou ebook pour le retrouver ici à tout moment.',
    emptySearchTitle: 'Aucun favori correspondant',
    emptySearchBody: 'Essayez un autre mot-clé ou changez d’onglet.',
    browseVideos: 'Explorer les vidéos',
    browseEbooks: 'Explorer les ebooks',
    clearAll: 'Tout effacer',
    confirmClear: 'Confirmer la suppression ?',
    cancel: 'Annuler',
    localNotice: 'Sauvegardé localement dans votre navigateur',
    exportBtn: 'Exporter',
  },
  en: {
    kicker: 'PERSONAL LOCAL SPACE',
    title: 'My Favorites',
    subtitle: 'Your saved videos and ebooks stored locally on this device for quick access.',
    closeAria: 'Close favorites panel',
    tabAll: 'All',
    tabVideos: 'Videos',
    tabEbooks: 'Ebooks',
    searchPlaceholder: 'Filter your saved items...',
    typeVideo: 'Video',
    typeEbook: 'Ebook',
    freeLabel: 'Free',
    watchAction: 'Watch',
    downloadAction: 'Download',
    openAction: 'Open',
    removeAria: 'Remove from favorites',
    savedOn: 'Saved',
    emptyTitle: 'Your favorites space is empty',
    emptyBody:
      'Click the heart icon on any video or ebook to bookmark it here for quick local access.',
    emptySearchTitle: 'No matching favorites',
    emptySearchBody: 'Try another search keyword or switch tabs.',
    browseVideos: 'Browse Videos',
    browseEbooks: 'Browse Ebooks',
    clearAll: 'Clear all',
    confirmClear: 'Confirm clear?',
    cancel: 'Cancel',
    localNotice: 'Stored locally in your browser',
    exportBtn: 'Export',
  },
  ar: {
    kicker: 'مساحة شخصية محلية',
    title: 'مفضلتي',
    subtitle: 'الفيديوهات والكتب المحفوظة محلياً على هذا الجهاز للرجوع إليها بسهولة.',
    closeAria: 'إغلاق المفضلة',
    tabAll: 'الكل',
    tabVideos: 'الفيديوهات',
    tabEbooks: 'الكتب',
    searchPlaceholder: 'ابحث في مفضلتك...',
    typeVideo: 'فيديو',
    typeEbook: 'كتاب',
    freeLabel: 'مجاني',
    watchAction: 'مشاهدة',
    downloadAction: 'تحميل',
    openAction: 'فتح',
    removeAria: 'إزالة من المفضلة',
    savedOn: 'حُفظ في',
    emptyTitle: 'مساحة المفضلة فارغة حالياً',
    emptyBody: 'اضغط على أيقونة القلب في أي فيديو أو كتاب لحفظه هنا والوصول إليه في أي وقت.',
    emptySearchTitle: 'لا توجد عناصر مطابقة',
    emptySearchBody: 'جرّب كلمة أخرى أو بدّل التبويب.',
    browseVideos: 'تصفح الفيديوهات',
    browseEbooks: 'تصفح الكتب',
    clearAll: 'مسح الكل',
    confirmClear: 'تأكيد المسح؟',
    cancel: 'إلغاء',
    localNotice: 'محفوظة محلياً في متصفحك',
    exportBtn: 'تصدير',
  },
};

function formatSavedDate(iso: string | undefined, lang: Language): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const locale = lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR';
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export default function PersonalFavoritesPanel({
  isOpen,
  onClose,
  lang,
  initialTab = 'all',
  onOpenVideo,
  onOpenEbook,
  onNavigate,
}: PersonalFavoritesPanelProps) {
  const {
    videoIds,
    ebookIds,
    savedAt,
    totalCount,
    toggleVideo,
    toggleEbook,
    clear,
  } = useMediaFavorites();

  const [activeTab, setActiveTab] = useState<FavoritesTab>(initialTab);
  const [query, setQuery] = useState('');
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const isAr = lang === 'ar';
  const copy = COPY[lang];

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setQuery('');
      setConfirmingClear(false);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !showExportModal) {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, showExportModal]);

  const savedVideos = useMemo(() => {
    const map = new Map<string, Video>();
    for (const v of allVideos) map.set(v.id, v);
    return videoIds
      .map((id) => map.get(id))
      .filter((v): v is Video => Boolean(v));
  }, [videoIds]);

  const savedEbooks = useMemo(() => {
    const map = new Map<string, Ebook>();
    for (const b of allEbooks) map.set(b.id, b);
    return ebookIds
      .map((id) => map.get(id))
      .filter((b): b is Ebook => Boolean(b));
  }, [ebookIds]);

  const visibleItems = useMemo<UnifiedFavoriteItem[]>(() => {
    const list: UnifiedFavoriteItem[] = [];

    if (activeTab === 'all' || activeTab === 'videos') {
      for (const v of savedVideos) {
        list.push({
          kind: 'video',
          id: v.id,
          savedAt: savedAt[`video:${v.id}`] ?? '',
          video: v,
        });
      }
    }

    if (activeTab === 'all' || activeTab === 'ebooks') {
      for (const b of savedEbooks) {
        list.push({
          kind: 'ebook',
          id: b.id,
          savedAt: savedAt[`ebook:${b.id}`] ?? '',
          ebook: b,
        });
      }
    }

    list.sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''));

    const q = query.trim().toLowerCase();
    if (!q) return list;

    return list.filter((item) => {
      if (item.kind === 'video' && item.video) {
        return (
          item.video.title[lang].toLowerCase().includes(q) ||
          item.video.category.toLowerCase().includes(q)
        );
      }
      if (item.kind === 'ebook' && item.ebook) {
        return (
          item.ebook.title[lang].toLowerCase().includes(q) ||
          item.ebook.author.toLowerCase().includes(q) ||
          item.ebook.category.toLowerCase().includes(q)
        );
      }
      return false;
    });
  }, [activeTab, savedVideos, savedEbooks, savedAt, query, lang]);

  const handleOpenVideoItem = (video: Video) => {
    onClose();
    if (onOpenVideo) {
      onOpenVideo(video);
    } else if (onNavigate) {
      onNavigate('videos', { videoId: video.id });
    }
  };

  const handleOpenEbookItem = (ebook: Ebook) => {
    onClose();
    if (onOpenEbook) {
      onOpenEbook(ebook);
    } else if (onNavigate) {
      onNavigate('ebooks', { bookId: ebook.id });
    }
  };

  const handleClearScope = () => {
    if (!confirmingClear) {
      setConfirmingClear(true);
      return;
    }
    clear(activeTab);
    setConfirmingClear(false);
  };

  const tabCountForClear =
    activeTab === 'all'
      ? totalCount
      : activeTab === 'videos'
        ? savedVideos.length
        : savedEbooks.length;

  return (
    <>
      <AnimatePresence>
        {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[75] bg-ink/65 backdrop-blur-[2px]"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="personal-favorites-title"
            initial={{ x: isAr ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: isAr ? '-100%' : '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`fixed inset-y-0 ${
              isAr ? 'left-0 border-r' : 'right-0 border-l'
            } w-full max-w-lg bg-white border-[#E6DFD0] shadow-2xl flex flex-col overflow-hidden ${
              isAr ? 'text-right' : 'text-left'
            }`}
          >
            {/* HEADER */}
            <div className="bg-ink text-white px-5 sm:px-6 py-5 border-b border-gold-main/20 flex items-start justify-between gap-4 shrink-0">
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-mono tabular-nums uppercase tracking-[0.14em] text-gold-light/85">
                  {copy.kicker} · {totalCount}
                </p>
                <h2
                  id="personal-favorites-title"
                  className="text-xl sm:text-2xl font-serif font-bold text-white tracking-tight flex items-center gap-2.5"
                >
                  <Heart className="w-5 h-5 text-gold-main fill-gold-main shrink-0" />
                  <span>{copy.title}</span>
                </h2>
                <p className="text-xs text-stone-300 leading-relaxed">{copy.subtitle}</p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={copy.closeAria}
                className="w-11 h-11 rounded-xl border border-white/15 bg-white/5 hover:bg-white/15 text-white/80 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* SEGMENTED TABS & SEARCH */}
            <div className="bg-[#FAF7F0] border-b border-[#E6DFD0] px-5 sm:px-6 py-3.5 space-y-3 shrink-0">
              <div
                role="tablist"
                aria-label={copy.title}
                className="grid grid-cols-3 gap-1 p-1 bg-[#EFE9DC] rounded-xl"
              >
                {(
                  [
                    { id: 'all', label: copy.tabAll, count: totalCount },
                    { id: 'videos', label: copy.tabVideos, count: savedVideos.length },
                    { id: 'ebooks', label: copy.tabEbooks, count: savedEbooks.length },
                  ] as const
                ).map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setConfirmingClear(false);
                      }}
                      className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-white text-ink shadow-xs'
                          : 'text-text-sec hover:text-ink'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="font-mono tabular-nums text-[11px] text-text-sec">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {totalCount > 2 && (
                <div className="relative">
                  <Search
                    className={`w-4 h-4 text-text-sec absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                      isAr ? 'right-3.5' : 'left-3.5'
                    }`}
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={copy.searchPlaceholder}
                    className={`w-full min-h-[42px] bg-white border border-[#E6DFD0] focus:border-emerald-main rounded-xl text-sm text-ink placeholder:text-text-sec/70 outline-none transition-colors ${
                      isAr ? 'pr-10 pl-9' : 'pl-10 pr-9'
                    }`}
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label={copy.cancel}
                      className={`absolute top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-text-sec hover:text-ink cursor-pointer ${
                        isAr ? 'left-1' : 'right-1'
                      }`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* SAVED ITEMS LIST */}
            <div className="flex-1 overflow-y-auto overscroll-contain bg-white">
              {visibleItems.length === 0 ? (
                <div className="px-6 py-14 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#FAF7F0] border border-[#E6DFD0] flex items-center justify-center mx-auto text-gold-dark">
                    <Heart className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-base font-serif font-bold text-ink">
                      {query.trim() ? copy.emptySearchTitle : copy.emptyTitle}
                    </p>
                    <p className="text-sm text-text-sec max-w-xs mx-auto leading-relaxed">
                      {query.trim() ? copy.emptySearchBody : copy.emptyBody}
                    </p>
                  </div>

                  {!query.trim() && onNavigate && (
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigate('videos');
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-main hover:bg-emerald-med text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <VideoIcon className="w-4 h-4" />
                        <span>{copy.browseVideos}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigate('ebooks');
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DFD0] bg-[#FAF7F0] hover:border-gold-main text-ink text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 text-gold-dark" />
                        <span>{copy.browseEbooks}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <ul className="divide-y divide-[#E6DFD0]">
                  {visibleItems.map((item) => {
                    const savedLabel = formatSavedDate(item.savedAt, lang);

                    if (item.kind === 'video' && item.video) {
                      const vid = item.video;
                      return (
                        <li
                          key={`video-${vid.id}`}
                          className="px-5 sm:px-6 py-4 hover:bg-[#FAF7F0]/60 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex items-center flex-wrap gap-x-1.5 text-[11px] text-text-sec">
                                <span className="font-semibold text-emerald-main">
                                  {copy.typeVideo}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="capitalize">{vid.category}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{vid.duration}</span>
                                {savedLabel && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                      {copy.savedOn} {savedLabel}
                                    </span>
                                  </>
                                )}
                              </div>

                              <h3 className="text-sm sm:text-base font-serif font-bold text-ink leading-snug">
                                {vid.title[lang]}
                              </h3>

                              <div className="pt-1 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleOpenVideoItem(vid)}
                                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-main hover:bg-emerald-med text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Play className="w-3.5 h-3.5 fill-current" />
                                  <span>{copy.watchAction}</span>
                                </button>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleVideo(vid.id)}
                              aria-label={`${copy.removeAria}: ${vid.title[lang]}`}
                              title={copy.removeAria}
                              className="w-10 h-10 rounded-xl border border-transparent hover:border-red-200 hover:bg-red-50 text-text-sec hover:text-red-600 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </li>
                      );
                    }

                    if (item.kind === 'ebook' && item.ebook) {
                      const book = item.ebook;
                      return (
                        <li
                          key={`ebook-${book.id}`}
                          className="px-5 sm:px-6 py-4 hover:bg-[#FAF7F0]/60 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex items-center flex-wrap gap-x-1.5 text-[11px] text-text-sec">
                                <span className="font-semibold text-gold-dark">
                                  {copy.typeEbook}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{book.author}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {book.isFree ? copy.freeLabel : `${book.price} €`}
                                </span>
                                {savedLabel && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                      {copy.savedOn} {savedLabel}
                                    </span>
                                  </>
                                )}
                              </div>

                              <h3 className="text-sm sm:text-base font-serif font-bold text-ink leading-snug">
                                {book.title[lang]}
                              </h3>

                              <div className="pt-1 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEbookItem(book)}
                                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                                    book.isFree
                                      ? 'bg-emerald-main hover:bg-emerald-med text-white'
                                      : 'bg-gold-main hover:bg-gold-light text-ink'
                                  }`}
                                >
                                  {book.isFree ? (
                                    <>
                                      <Download className="w-3.5 h-3.5" />
                                      <span>{onOpenEbook ? copy.downloadAction : copy.openAction}</span>
                                    </>
                                  ) : (
                                    <>
                                      <ShoppingBag className="w-3.5 h-3.5" />
                                      <span>{copy.openAction}</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleEbook(book.id)}
                              aria-label={`${copy.removeAria}: ${book.title[lang]}`}
                              title={copy.removeAria}
                              className="w-10 h-10 rounded-xl border border-transparent hover:border-red-200 hover:bg-red-50 text-text-sec hover:text-red-600 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </li>
                      );
                    }

                    return null;
                  })}
                </ul>
              )}
            </div>

            {/* FOOTER */}
            <div className="px-5 sm:px-6 py-3.5 bg-[#FAF7F0] border-t border-[#E6DFD0] flex flex-wrap items-center justify-between gap-2.5 text-xs text-text-sec shrink-0">
              <span className="truncate min-w-0 flex-1">{copy.localNotice}</span>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowExportModal(true)}
                  className="min-h-[34px] px-3 py-1.5 rounded-lg border border-[#E6DFD0] bg-white hover:border-gold-main text-ink font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-gold-dark" />
                  <span>{copy.exportBtn}</span>
                </button>

                {tabCountForClear > 0 && (
                  <>
                    {confirmingClear && (
                      <button
                        type="button"
                        onClick={() => setConfirmingClear(false)}
                        className="px-2.5 py-1.5 rounded-lg text-text-sec hover:text-ink font-semibold cursor-pointer"
                      >
                        {copy.cancel}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleClearScope}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        confirmingClear
                          ? 'bg-red-600 text-white hover:bg-red-700'
                          : 'text-red-600 hover:bg-red-50'
                      }`}
                    >
                      {confirmingClear ? copy.confirmClear : copy.clearAll}
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
      </AnimatePresence>

      <ExportStatsModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        lang={lang}
      />
    </>
  );
}
