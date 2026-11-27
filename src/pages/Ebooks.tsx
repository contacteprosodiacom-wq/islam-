import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  Award,
  Download,
  ShoppingBag,
  RefreshCw,
  ScrollText,
  CheckCircle,
  AlertTriangle,
  Heart,
} from 'lucide-react';
import { Language, Ebook, Route } from '../types';
import { translations } from '../data/translations';
import { ebooks } from '../data/ebooks';
import SasPayModal from '../components/SasPayModal';
import { PublicSasPayOrder, deliverSasPayOrder } from '../lib/saspay-api';
import { useMediaFavorites } from '../lib/media-favorites';
import PersonalFavoritesPanel from '../components/PersonalFavoritesPanel';

interface EbooksProps {
  lang: Language;
  resumeOrderId?: string | null;
  preselectedBookId?: string | null;
  onNavigate?: (route: Route, params?: Record<string, string>) => void;
}

function triggerFileDownload(fileName: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Ebooks({
  lang,
  resumeOrderId,
  preselectedBookId,
  onNavigate,
}: EbooksProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';

  const {
    ebookIds: favoriteEbookIds,
    totalCount: totalFavoritesCount,
    isEbookFavorite,
    toggleEbook,
  } = useMediaFavorites();

  const [activeFilter, setActiveFilter] = useState<
    'all' | 'favorites' | 'free' | 'paid' | 'coran' | 'fiqh' | 'histoire' | 'spiritualite'
  >('all');
  const [downloadingBookId, setDownloadingBookId] = useState<string | null>(null);
  const [downloadSuccessLogo, setDownloadSuccessLogo] = useState<string | null>(null);
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [showFavoritesPanel, setShowFavoritesPanel] = useState(false);
  const [highlightedBookId, setHighlightedBookId] = useState<string | null>(null);

  const [selectedPaidBook, setSelectedPaidBook] = useState<Ebook | null>(null);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [activeResumeOrderId, setActiveResumeOrderId] = useState<string | null>(
    resumeOrderId || null
  );

  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (resumeOrderId) {
      setSelectedPaidBook(ebooks[0]);
      setActiveResumeOrderId(resumeOrderId);
      setPayModalOpen(true);
    }
  }, [resumeOrderId]);

  // Support deep linking from Personal Favorites panel on other pages
  useEffect(() => {
    if (!preselectedBookId) return;
    setActiveFilter('all');
    setHighlightedBookId(preselectedBookId);

    const scrollTimer = window.setTimeout(() => {
      cardRefs.current[preselectedBookId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 140);

    const clearTimer = window.setTimeout(() => {
      setHighlightedBookId(null);
    }, 3200);

    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearTimer);
    };
  }, [preselectedBookId]);

  // Filters logic
  const filteredEbooks = ebooks.filter((eb) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'favorites') return isEbookFavorite(eb.id);
    if (activeFilter === 'free') return eb.isFree;
    if (activeFilter === 'paid') return !eb.isFree;
    return eb.category === activeFilter;
  });

  const handleDownload = (book: Ebook) => {
    setDeliveryError(null);
    if (!book.isFree) {
      setSelectedPaidBook(book);
      setActiveResumeOrderId(null);
      setPayModalOpen(true);
      return;
    }

    setDownloadingBookId(book.id);
    const freeContent = [
      'ISLAM AVEC ABOUBAKAR — EDITION GRATUITE',
      '==============================================================',
      `Titre : ${book.title[lang]}`,
      `Auteur : ${book.author}`,
      '',
      book.description[lang],
      '',
      'Qu Allah vous accorde une science utile.',
    ].join('\n');

    setTimeout(() => {
      triggerFileDownload(`${book.id}.txt`, freeContent);
      setDownloadingBookId(null);
      setDownloadSuccessLogo(book.title[lang]);
      setTimeout(() => {
        setDownloadSuccessLogo(null);
      }, 6000);
    }, 600);
  };

  const handleSasPaySuccess = async ({ order }: { order: PublicSasPayOrder }) => {
    setDeliveryError(null);
    try {
      const delivery = await deliverSasPayOrder(order.orderId);
      triggerFileDownload(delivery.fileName, delivery.content);
      setDownloadSuccessLogo(order.itemTitle);
      setTimeout(() => {
        setDownloadSuccessLogo(null);
      }, 7000);
    } catch (err) {
      setDeliveryError(
        err instanceof Error
          ? err.message
          : 'Impossible de finaliser la livraison unique de cet ouvrage.'
      );
    }
  };

  const favTabLabel =
    lang === 'ar'
      ? `المفضلة · ${favoriteEbookIds.length}`
      : lang === 'en'
        ? `Favorites · ${favoriteEbookIds.length}`
        : `Mes Favoris · ${favoriteEbookIds.length}`;

  const personalSpaceLabel =
    lang === 'ar'
      ? `مساحة المفضلة · ${totalFavoritesCount}`
      : lang === 'en'
        ? `My Favorites Space · ${totalFavoritesCount}`
        : `Mon espace Favoris · ${totalFavoritesCount}`;

  const categoriesFilters = [
    { id: 'all' as const, label: t.ebookFilteredAll },
    { id: 'favorites' as const, label: favTabLabel },
    { id: 'free' as const, label: t.ebookFilteredFree },
    { id: 'paid' as const, label: t.ebookFilteredPaid },
    {
      id: 'coran' as const,
      label: lang === 'fr' ? 'Coran' : lang === 'en' ? 'Quran' : 'القرآن الكريم',
    },
    {
      id: 'fiqh' as const,
      label: lang === 'fr' ? 'Fiqh / Pratique' : lang === 'en' ? 'Fiqh / Law' : 'الفقة الشريف',
    },
    {
      id: 'histoire' as const,
      label:
        lang === 'fr'
          ? 'Histoire islamique'
          : lang === 'en'
            ? 'Islamic History'
            : 'التاريخ والسير',
    },
    {
      id: 'spiritualite' as const,
      label:
        lang === 'fr'
          ? 'Spiritualité'
          : lang === 'en'
            ? 'Spirituality'
            : 'التزكية والروحي',
    },
  ];

  const featuredBook = ebooks[0];
  const isFeaturedSaved = isEbookFavorite(featuredBook.id);

  return (
    <div className={`islamic-pattern min-h-screen pb-20 ${isAr ? 'text-right' : 'text-left'}`}>
      {/* SECTION HERO */}
      <section className="bg-ink py-16 text-white relative border-b border-gold-main/20">
        <div className="absolute inset-0 bg-gold-main/2 opacity-5 select-none font-amiri text-8xl text-center">
          كتاب مفيد
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-2">
            <BookOpen className="w-6 h-6 text-gold-light" />
          </div>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-white tracking-tight">
            {t.ebooksTitle}
          </h1>
          <p className="text-xs sm:text-sm text-text-sec max-w-xl mx-auto leading-relaxed">
            {t.ebooksSubtitle}
          </p>
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => setShowFavoritesPanel(true)}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-gold-main/40 text-gold-light text-xs font-bold font-sans transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Heart className="w-4 h-4 text-gold-main fill-gold-main shrink-0" />
              <span className="tabular-nums">{personalSpaceLabel}</span>
            </button>
          </div>
        </div>
      </section>

      {/* DELIVERY ERROR BANNER */}
      {deliveryError && (
        <div className="max-w-xl mx-auto my-4 px-4">
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{deliveryError}</span>
          </div>
        </div>
      )}

      {/* SUCCESS TOAST */}
      <AnimatePresence>
        {downloadSuccessLogo && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="bg-emerald-main text-white py-4 px-6 rounded-2xl max-w-xl mx-auto my-6 shadow-xl border border-gold-main/20 flex items-start gap-3.5 z-40 relative"
          >
            <CheckCircle className="w-6 h-6 text-gold-light flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-serif font-bold text-gold-light">
                {lang === 'fr'
                  ? "Fichier Prêt Pour l'Apprenti"
                  : lang === 'en'
                    ? 'Ebook Ready for Download'
                    : 'الكتاب جاهز للمطالعة الآن'}
              </h4>
              <p className="text-xs text-slate-100 mt-1 font-sans">
                {t.ebookSuccessDownload} ({downloadSuccessLogo})
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FILTER BUTTONS ROW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div
          className={`flex flex-wrap gap-2 justify-center sm:justify-start ${
            isAr ? 'flex-row-reverse' : ''
          }`}
        >
          {categoriesFilters.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setActiveFilter(btn.id)}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeFilter === btn.id
                  ? 'bg-gold-main text-ink font-bold shadow-md'
                  : 'bg-white border border-gray-100 text-text-sec hover:border-gold-main/30 hover:bg-cream-main/20'
              }`}
            >
              {btn.id === 'favorites' && (
                <Heart
                  className={`w-3.5 h-3.5 shrink-0 ${
                    activeFilter === 'favorites'
                      ? 'text-ink fill-ink'
                      : 'text-gold-dark fill-gold-dark/20'
                  }`}
                />
              )}
              <span className="tabular-nums">{btn.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION EBOOK PHARE (FEATURED DETAILED HORIZONTAL CARD) */}
      {activeFilter !== 'favorites' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
          <div className="bg-emerald-main text-white rounded-3xl p-6 sm:p-10 relative overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border border-gold-main/20">
            <div className="absolute top-0 right-0 w-80 h-80 bg-gold-main/5 rounded-full blur-3xl"></div>

            <div className="lg:col-span-3 flex justify-center">
              <div className="w-48 h-64 bg-ink/85 rounded-r-2xl border-l-8 border-gold-main shadow-2xl p-5 flex flex-col justify-between relative group transform hover:rotate-3 transition-transform">
                <div className="absolute right-3 top-3 select-none text-white/5 font-amiri text-6xl">
                  أثر
                </div>
                <div>
                  <Award className="w-8 h-8 text-gold-light mb-3" />
                  <h3 className="text-sm font-serif font-bold text-gold-light tracking-wide leading-tight line-clamp-4">
                    {featuredBook.title[lang]}
                  </h3>
                </div>
                <div className="border-t border-white/10 pt-2 font-sans text-[11px] text-gray-400">
                  Aboubakar • Sunnah
                </div>
              </div>
            </div>

            <div className="lg:col-span-9 space-y-4">
              <span className="text-gold-main text-xs font-bold uppercase tracking-wider inline-block">
                {t.ebookFeaturedTitle}
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold leading-tight">
                {featuredBook.title[lang]}
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans max-w-3xl">
                {t.ebookFeaturedDesc}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <span className="text-gold-light text-2xl font-mono tabular-nums font-bold">
                  {featuredBook.price} €
                </span>
                <button
                  type="button"
                  onClick={() => handleDownload(featuredBook)}
                  disabled={downloadingBookId === featuredBook.id}
                  className="min-h-[44px] px-6 py-3 bg-gold-main hover:bg-gold-light active:bg-gold-dark text-ink font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow"
                >
                  {downloadingBookId === featuredBook.id ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Progression...</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>
                        {t.ebookBuy.replace('{price}', featuredBook.price?.toString() || '15')}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => toggleEbook(featuredBook.id)}
                  aria-pressed={isFeaturedSaved}
                  className={`min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                    isFeaturedSaved
                      ? 'bg-white text-ink border-white'
                      : 'bg-white/10 hover:bg-white/15 text-white border-white/20'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isFeaturedSaved ? 'text-gold-dark fill-gold-dark' : 'text-gold-light'
                    }`}
                  />
                  <span>
                    {isFeaturedSaved
                      ? lang === 'ar'
                        ? 'في المفضلة'
                        : lang === 'en'
                          ? 'In Favorites'
                          : 'Dans mes favoris'
                      : lang === 'ar'
                        ? 'إضافة للمفضلة'
                        : lang === 'en'
                          ? 'Save to Favorites'
                          : 'Ajouter aux favoris'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* CORE GRID ITEMS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        {filteredEbooks.length === 0 ? (
          <div className="bg-white border border-[#E6DFD0] rounded-2xl p-10 text-center max-w-lg mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF7F0] border border-[#E6DFD0] flex items-center justify-center mx-auto text-gold-dark">
              <Heart className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-serif font-bold text-ink">
              {lang === 'ar'
                ? 'لا توجد كتب في المفضلة بعد'
                : lang === 'en'
                  ? 'No favorite ebooks saved yet'
                  : 'Aucun ebook dans vos favoris'}
            </h3>
            <p className="text-sm text-text-sec leading-relaxed">
              {lang === 'ar'
                ? 'اضغط على أيقونة القلب على أي كتاب لحفظه في مساحتك الشخصية المحلية.'
                : lang === 'en'
                  ? 'Tap the heart icon on any ebook card to save it to your local personal space.'
                  : 'Cliquez sur le cœur d’un ouvrage pour le sauvegarder dans votre espace personnel local.'}
            </p>
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className="min-h-[44px] mt-1 px-5 py-2.5 rounded-xl bg-emerald-main hover:bg-emerald-med text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {lang === 'ar'
                ? 'عرض جميع الكتب'
                : lang === 'en'
                  ? 'Show all ebooks'
                  : 'Voir tous les ebooks'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredEbooks.map((book) => {
              const isDownloading = downloadingBookId === book.id;
              const saved = isEbookFavorite(book.id);
              const isHighlighted = highlightedBookId === book.id;
              const favActionLabel = saved
                ? lang === 'ar'
                  ? 'إزالة من المفضلة'
                  : lang === 'en'
                    ? 'Remove from favorites'
                    : 'Retirer des favoris'
                : lang === 'ar'
                  ? 'إضافة إلى المفضلة'
                  : lang === 'en'
                    ? 'Save to favorites'
                    : 'Ajouter aux favoris';

              return (
                <motion.div
                  key={book.id}
                  ref={(el) => {
                    cardRefs.current[book.id] = el;
                  }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`bg-white border hover:shadow-xl rounded-2xl p-6 relative group flex flex-col justify-between transition-all ${
                    isHighlighted
                      ? 'border-gold-main ring-2 ring-gold-main/35 shadow-xl'
                      : 'border-gray-100 hover:border-gold-main/40'
                  }`}
                >
                  {/* Gold thin top hover bar */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gold-main scale-x-0 group-hover:scale-x-100 transition-transform origin-left rounded-t-2xl"></div>

                  <div>
                    <div className="flex justify-between items-center gap-2 mb-4">
                      <div className="flex items-center gap-1.5 text-[11px] font-mono">
                        <span
                          className={`font-bold uppercase tracking-wider ${
                            book.isFree ? 'text-emerald-main' : 'text-gold-dark'
                          }`}
                        >
                          {book.badge[lang]}
                        </span>
                        <span aria-hidden="true" className="text-gray-300">
                          ·
                        </span>
                        <span className="text-gray-400 uppercase">{book.category}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleEbook(book.id)}
                        aria-pressed={saved}
                        aria-label={`${favActionLabel}: ${book.title[lang]}`}
                        title={favActionLabel}
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                          saved
                            ? 'bg-gold-main/15 border-gold-main text-gold-dark'
                            : 'bg-[#FAF7F0] border-[#E6DFD0] text-text-sec hover:text-gold-dark hover:border-gold-main/50'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${saved ? 'fill-gold-dark' : ''}`} />
                      </button>
                    </div>

                    {/* Pseudo book cover preview */}
                    <div className="w-full h-40 bg-cream-main/40 rounded-xl mb-4 flex items-center justify-center p-4 border border-dashed border-gray-100">
                      <div className="text-center space-y-2">
                        <ScrollText className="w-7 h-7 text-gold-dark mx-auto" />
                        <p className="text-xs font-serif font-bold text-ink line-clamp-2 max-w-[200px]">
                          {book.title[lang]}
                        </p>
                      </div>
                    </div>

                    <h3 className="text-base font-serif font-bold text-ink mb-1 group-hover:text-emerald-med transition-colors">
                      {book.title[lang]}
                    </h3>
                    <p className="text-xs text-text-sec font-sans leading-relaxed line-clamp-3 mb-4">
                      {book.description[lang]}
                    </p>
                  </div>

                  <div className="border-t border-gray-50 pt-4 flex items-center justify-between gap-2 mt-2">
                    <p className="text-[11px] text-gray-400 font-sans italic truncate">
                      {lang === 'ar' ? `المؤلف: ${book.author}` : `Auteur : ${book.author}`}
                    </p>

                    {book.isFree ? (
                      <button
                        type="button"
                        onClick={() => handleDownload(book)}
                        disabled={isDownloading}
                        className="min-h-[40px] px-4 py-2 bg-emerald-main text-white hover:bg-emerald-med rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isDownloading ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>{t.ebookDownload}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDownload(book)}
                        disabled={isDownloading}
                        className="min-h-[40px] px-4 py-2 bg-gold-main hover:bg-gold-light active:bg-gold-dark text-ink rounded-xl text-xs font-bold font-mono tabular-nums transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow"
                      >
                        {isDownloading ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ShoppingBag className="w-3.5 h-3.5" />
                        )}
                        <span>{book.price} €</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {selectedPaidBook && (
        <SasPayModal
          isOpen={payModalOpen}
          onClose={() => {
            setPayModalOpen(false);
            setActiveResumeOrderId(null);
          }}
          lang={lang}
          intentType="ebook"
          itemId={selectedPaidBook.id}
          itemTitle={selectedPaidBook.title[lang]}
          baseAmountEur={selectedPaidBook.price || 10}
          resumeOrderId={activeResumeOrderId}
          onPaymentSuccess={handleSasPaySuccess}
        />
      )}

      {/* PERSONAL LOCAL FAVORITES SPACE */}
      <PersonalFavoritesPanel
        isOpen={showFavoritesPanel}
        onClose={() => setShowFavoritesPanel(false)}
        lang={lang}
        initialTab="ebooks"
        onOpenEbook={(book) => handleDownload(book)}
        onNavigate={onNavigate}
      />
    </div>
  );
}
