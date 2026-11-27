import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookMarked, ChevronDown, Search, Volume2, X } from 'lucide-react';
import { Language } from '../types';
import {
  GlossaryCategoryKey,
  GlossaryTerm,
  getGlossaryDefinition,
  getGlossaryTranslation,
  islamicGlossaryData,
} from '../data/islamic-glossary';

interface IslamicGlossaryDrawerProps {
  lang: Language;
}

type DrawerCategoryFilter = 'all' | 'Ibadah' | 'Quran & Sunnah' | 'Aqidah' | 'Akhlaq' | 'Fiqh';

const UI_COPY: Record<
  Language,
  {
    triggerLabel: string;
    triggerAriaOpen: string;
    kicker: string;
    title: string;
    subtitle: string;
    closeAria: string;
    searchPlaceholder: string;
    clearSearchAria: string;
    categories: Record<DrawerCategoryFilter, string>;
    referenceLabel: string;
    rootLabel: string;
    relatedLabel: string;
    pronounceAria: string;
    emptyTitle: string;
    emptyBody: string;
    resetFilter: string;
    countLabel: (shown: number, total: number) => string;
    escHint: string;
  }
> = {
  fr: {
    triggerLabel: 'Glossaire',
    triggerAriaOpen: 'Ouvrir le glossaire islamique',
    kicker: 'GLOSSAIRE',
    title: 'Glossaire Islamique',
    subtitle: 'Repères clairs sur les termes essentiels du Coran, de la Sunna et de la pratique.',
    closeAria: 'Fermer le glossaire',
    searchPlaceholder: 'Rechercher un terme (ex. Zakat, Tafsir, Tawhid...)',
    clearSearchAria: 'Effacer la recherche',
    categories: {
      all: 'Tous',
      Ibadah: 'Adoration',
      'Quran & Sunnah': 'Coran & Sunna',
      Aqidah: 'Foi',
      Akhlaq: 'Éthique',
      Fiqh: 'Fiqh',
    },
    referenceLabel: 'Référence',
    rootLabel: 'Racine',
    relatedLabel: 'Voir aussi',
    pronounceAria: 'Écouter la prononciation arabe',
    emptyTitle: 'Aucun terme trouvé',
    emptyBody: 'Essayez un autre mot-clé ou réinitialisez les filtres.',
    resetFilter: 'Réinitialiser',
    countLabel: (shown, total) => `${shown} / ${total} termes`,
    escHint: 'Échap pour fermer',
  },
  en: {
    triggerLabel: 'Glossary',
    triggerAriaOpen: 'Open Islamic glossary',
    kicker: 'GLOSSARY',
    title: 'Islamic Glossary',
    subtitle: 'Clear explanations of key terms across the Quran, Sunnah, and daily practice.',
    closeAria: 'Close glossary',
    searchPlaceholder: 'Search a term (e.g. Zakat, Tafsir, Tawhid...)',
    clearSearchAria: 'Clear search',
    categories: {
      all: 'All',
      Ibadah: 'Worship',
      'Quran & Sunnah': 'Quran & Sunnah',
      Aqidah: 'Creed',
      Akhlaq: 'Ethics',
      Fiqh: 'Fiqh',
    },
    referenceLabel: 'Reference',
    rootLabel: 'Root',
    relatedLabel: 'See also',
    pronounceAria: 'Listen to Arabic pronunciation',
    emptyTitle: 'No matching terms',
    emptyBody: 'Try another keyword or reset your filters.',
    resetFilter: 'Reset filters',
    countLabel: (shown, total) => `${shown} / ${total} terms`,
    escHint: 'Esc to close',
  },
  ar: {
    triggerLabel: 'المعجم',
    triggerAriaOpen: 'فتح المعجم الإسلامي',
    kicker: 'المعجم',
    title: 'المعجم الإسلامي',
    subtitle: 'شروح ميسّرة لأبرز المصطلحات الشرعية في القرآن والسنة والعبادات.',
    closeAria: 'إغلاق المعجم',
    searchPlaceholder: 'ابحث عن مصطلح (مثل: الزكاة، التفسير، التوحيد...)',
    clearSearchAria: 'مسح البحث',
    categories: {
      all: 'الكل',
      Ibadah: 'العبادات',
      'Quran & Sunnah': 'القرآن والسنة',
      Aqidah: 'العقيدة',
      Akhlaq: 'الأخلاق',
      Fiqh: 'الفقه',
    },
    referenceLabel: 'الشاهد',
    rootLabel: 'الجذر',
    relatedLabel: 'انظر أيضاً',
    pronounceAria: 'الاستماع للنطق العربي',
    emptyTitle: 'لا توجد نتائج مطابقة',
    emptyBody: 'جرّب كلمة بحث أخرى أو أعد ضبط التصفية.',
    resetFilter: 'إعادة الضبط',
    countLabel: (shown, total) => `${shown} / ${total} مصطلح`,
    escHint: 'Esc للإغلاق',
  },
};

function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .trim();
}

function getCategoryLabel(term: GlossaryTerm, lang: Language): string {
  if (lang === 'ar') return term.categoryAr;
  if (lang === 'en') return term.categoryEn;
  return term.categoryFr;
}

export default function IslamicGlossaryDrawer({ lang }: IslamicGlossaryDrawerProps) {
  // Local state managing side-panel open/close and interactive filtering
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<DrawerCategoryFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(
    islamicGlossaryData[0]?.id ?? null
  );
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const triggerBtnRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Record<string, HTMLLIElement | null>>({});

  const isAr = lang === 'ar';
  const copy = UI_COPY[lang];

  const entryLookup = useMemo(() => {
    const map = new Map<string, GlossaryTerm>();
    for (const entry of islamicGlossaryData) {
      map.set(entry.id, entry);
    }
    return map;
  }, []);

  const filteredEntries = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchQuery);
    return islamicGlossaryData
      .filter((entry) => {
        if (activeCategory !== 'all') {
          const matchesCategory =
            entry.category === (activeCategory as GlossaryCategoryKey) ||
            (activeCategory === 'Akhlaq' && entry.category === 'Concept');
          if (!matchesCategory) return false;
        }
        if (!normalizedQuery) return true;

        const haystack = normalizeSearchText(
          [
            entry.termAr,
            entry.transliteration,
            entry.translationFr,
            entry.translationEn,
            entry.translationAr,
            entry.definitionFr,
            entry.definitionEn,
            entry.definitionAr,
            ...(entry.aliases ?? []),
            ...entry.tags,
          ].join(' ')
        );
        return haystack.includes(normalizedQuery);
      })
      .sort((a, b) =>
        isAr
          ? a.termAr.localeCompare(b.termAr, 'ar')
          : a.transliteration.localeCompare(b.transliteration, lang)
      );
  }, [activeCategory, searchQuery, isAr, lang]);

  // Body scroll lock, Escape dismissal, and focus handoff
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 60);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        window.setTimeout(() => triggerBtnRef.current?.focus(), 20);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isOpen]);

  const handleClose = () => {
    setIsOpen(false);
    window.setTimeout(() => triggerBtnRef.current?.focus(), 20);
  };

  const handleSpeak = (term: GlossaryTerm) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(term.termAr);
      utterance.lang = 'ar-SA';
      utterance.rate = 0.85;
      setSpeakingId(term.id);
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeakingId(null);
    }
  };

  const handleJumpToTerm = (targetId: string) => {
    const target = entryLookup.get(targetId);
    if (!target) return;

    if (activeCategory !== 'all' && target.category !== activeCategory) {
      setActiveCategory('all');
    }
    if (searchQuery.trim() !== '') {
      setSearchQuery('');
    }
    setExpandedId(targetId);

    window.setTimeout(() => {
      itemRefs.current[targetId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 60);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setActiveCategory('all');
  };

  const categoryTabs: DrawerCategoryFilter[] = [
    'all',
    'Ibadah',
    'Quran & Sunnah',
    'Aqidah',
    'Akhlaq',
    'Fiqh',
  ];

  return (
    <>
      {/* DOCKED SIDE TRIGGER ACCESSIBLE ACROSS ALL PAGES */}
      <button
        ref={triggerBtnRef}
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={copy.triggerAriaOpen}
        aria-expanded={isOpen}
        aria-controls="islamic-glossary-drawer"
        className={`fixed top-1/2 -translate-y-1/2 z-[55] ${
          isAr
            ? 'left-0 rounded-r-xl border-r border-y'
            : 'right-0 rounded-l-xl border-l border-y'
        } min-h-[44px] min-w-[44px] px-2.5 sm:px-3 py-3 bg-[#1A1209]/95 hover:bg-[#1A1209] text-gold-light border-gold-main/40 hover:border-gold-main shadow-lg backdrop-blur-sm flex flex-col items-center justify-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-main cursor-pointer touch-manipulation`}
      >
        <BookMarked className="w-4 h-4 text-gold-main shrink-0" />
        <span
          className="hidden sm:block text-[11px] font-sans font-semibold tracking-wide whitespace-nowrap"
          style={{ writingMode: 'vertical-rl' }}
        >
          {copy.triggerLabel}
        </span>
      </button>

      {/* INTERACTIVE SIDE PANEL OVERLAY */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={handleClose}
            className="fixed inset-0 z-[75] bg-ink/60 backdrop-blur-[2px]"
            dir={isAr ? 'rtl' : 'ltr'}
          >
            <motion.aside
              id="islamic-glossary-drawer"
              role="dialog"
              aria-modal="true"
              aria-labelledby="glossary-drawer-title"
              initial={{ x: isAr ? '-100%' : '100%' }}
              animate={{ x: 0 }}
              exit={{ x: isAr ? '-100%' : '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={`fixed inset-y-0 ${
                isAr ? 'left-0 border-r' : 'right-0 border-l'
              } w-full max-w-md bg-white border-[#E6DFD0] shadow-2xl flex flex-col overflow-hidden ${
                isAr ? 'text-right' : 'text-left'
              }`}
            >
              {/* EDITORIAL HEADER */}
              <div className="bg-ink text-white px-5 py-5 border-b border-gold-main/20 flex items-start justify-between gap-4 shrink-0">
                <div className="space-y-1 min-w-0">
                  <p className="text-[11px] font-mono tabular-nums uppercase tracking-[0.14em] text-gold-light/85">
                    {copy.kicker} · {islamicGlossaryData.length}
                  </p>
                  <h2
                    id="glossary-drawer-title"
                    className="text-xl font-serif font-bold text-white tracking-tight flex items-center gap-2"
                  >
                    <BookMarked className="w-5 h-5 text-gold-main shrink-0" />
                    <span className="truncate">{copy.title}</span>
                  </h2>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    {copy.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  aria-label={copy.closeAria}
                  className="w-11 h-11 rounded-xl border border-white/15 bg-white/5 hover:bg-white/15 text-white/80 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-main"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* SEARCH & INTERACTIVE CATEGORY CONTROLS */}
              <div className="bg-[#FAF7F0] border-b border-[#E6DFD0] px-5 py-3.5 space-y-3 shrink-0">
                <div className="relative">
                  <Search
                    className={`w-4 h-4 text-text-sec absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                      isAr ? 'right-3.5' : 'left-3.5'
                    }`}
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.searchPlaceholder}
                    className={`w-full min-h-[44px] bg-white border border-[#E6DFD0] focus:border-emerald-main rounded-xl text-sm text-ink placeholder:text-text-sec/70 outline-none transition-colors ${
                      isAr ? 'pr-10 pl-10' : 'pl-10 pr-10'
                    }`}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={copy.clearSearchAria}
                      className={`absolute top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-text-sec hover:text-ink hover:bg-[#FAF7F0] transition-colors cursor-pointer ${
                        isAr ? 'left-1.5' : 'right-1.5'
                      }`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div
                  role="tablist"
                  aria-label={copy.kicker}
                  className="flex flex-wrap gap-1 p-1 bg-[#EFE9DC] rounded-xl"
                >
                  {categoryTabs.map((cat) => {
                    const isActive = activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveCategory(cat)}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-white text-ink shadow-xs'
                            : 'text-text-sec hover:text-ink'
                        }`}
                      >
                        {copy.categories[cat]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SCROLLABLE GLOSSARY ENTRIES */}
              <div className="flex-1 overflow-y-auto overscroll-contain bg-white">
                {filteredEntries.length === 0 ? (
                  <div className="px-6 py-14 text-center space-y-3">
                    <p className="text-base font-serif font-bold text-ink">
                      {copy.emptyTitle}
                    </p>
                    <p className="text-sm text-text-sec max-w-xs mx-auto leading-relaxed">
                      {copy.emptyBody}
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="min-h-[44px] mt-1 px-4 py-2 rounded-xl bg-emerald-main hover:bg-emerald-med text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      {copy.resetFilter}
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#E6DFD0]">
                    {filteredEntries.map((entry) => {
                      const isExpanded = expandedId === entry.id;
                      const relatedEntries = (entry.relatedIds ?? [])
                        .map((id) => entryLookup.get(id))
                        .filter((item): item is GlossaryTerm => Boolean(item));
                      const translation = getGlossaryTranslation(entry, lang);
                      const definition = getGlossaryDefinition(entry, lang);

                      return (
                        <li
                          key={entry.id}
                          ref={(el) => {
                            itemRefs.current[entry.id] = el;
                          }}
                          className={isExpanded ? 'bg-[#FAF7F0]/55' : 'bg-white'}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId((prev) => (prev === entry.id ? null : entry.id))
                            }
                            aria-expanded={isExpanded}
                            className={`w-full px-5 py-4 hover:bg-[#FAF7F0]/80 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-main ${
                              isAr ? 'text-right' : 'text-left'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-baseline justify-between gap-3">
                                  <span className="text-sm sm:text-base font-serif font-bold text-ink leading-snug">
                                    {isAr ? entry.termAr : entry.transliteration}
                                  </span>
                                  {!isAr && (
                                    <span
                                      dir="rtl"
                                      className="font-amiri text-lg text-gold-dark shrink-0 leading-none"
                                    >
                                      {entry.termAr}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center flex-wrap gap-x-1.5 text-[11px] text-text-sec">
                                  <span>{getCategoryLabel(entry, lang)}</span>
                                  {entry.rootAr && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>
                                        {copy.rootLabel}{' '}
                                        <span className="font-amiri text-ink" dir="rtl">
                                          {entry.rootAr}
                                        </span>
                                      </span>
                                    </>
                                  )}
                                </div>

                                <p className="text-xs text-text-sec leading-relaxed pt-0.5">
                                  {translation}
                                </p>
                              </div>

                              <ChevronDown
                                className={`w-4 h-4 text-text-sec shrink-0 mt-1 transition-transform duration-150 ${
                                  isExpanded ? 'rotate-180 text-emerald-main' : ''
                                }`}
                              />
                            </div>
                          </button>

                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.15 }}
                                className="px-5 pb-5 pt-1 space-y-3.5"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <p className="text-sm text-ink leading-relaxed flex-1">
                                    {definition}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => handleSpeak(entry)}
                                    aria-label={copy.pronounceAria}
                                    title={copy.pronounceAria}
                                    className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                      speakingId === entry.id
                                        ? 'bg-emerald-main text-white border-emerald-main'
                                        : 'bg-white border-[#E6DFD0] text-text-sec hover:text-emerald-main hover:border-emerald-main/50'
                                    }`}
                                  >
                                    <Volume2 className="w-4 h-4" />
                                  </button>
                                </div>

                                {entry.referenceQuoteAr && (
                                  <div className="rounded-xl bg-[#FAF7F0] border border-[#E6DFD0] px-3.5 py-2.5 space-y-1">
                                    <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-main font-semibold">
                                      <span>{copy.referenceLabel}</span>
                                      {entry.referenceSource && (
                                        <span className="font-mono text-text-sec font-normal">
                                          {entry.referenceSource}
                                        </span>
                                      )}
                                    </div>
                                    <p
                                      dir="rtl"
                                      className="font-amiri text-base text-ink leading-relaxed text-right"
                                    >
                                      « {entry.referenceQuoteAr} »
                                    </p>
                                    {!isAr &&
                                      (lang === 'en'
                                        ? entry.referenceQuoteEn
                                        : entry.referenceQuoteFr) && (
                                        <p className="text-xs text-text-sec italic leading-relaxed">
                                          «{' '}
                                          {lang === 'en'
                                            ? entry.referenceQuoteEn
                                            : entry.referenceQuoteFr}{' '}
                                          »
                                        </p>
                                      )}
                                  </div>
                                )}

                                {relatedEntries.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-0.5 text-xs">
                                    <span className="text-text-sec font-medium">
                                      {copy.relatedLabel} :
                                    </span>
                                    {relatedEntries.map((rel) => (
                                      <button
                                        key={rel.id}
                                        type="button"
                                        onClick={() => handleJumpToTerm(rel.id)}
                                        className="px-2 py-1 rounded-md border border-[#E6DFD0] bg-white hover:border-emerald-main text-emerald-main font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                      >
                                        {isAr ? rel.termAr : rel.transliteration}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* QUIET FOOTER */}
              <div className="px-5 py-3 bg-[#FAF7F0] border-t border-[#E6DFD0] flex items-center justify-between gap-3 text-xs text-text-sec shrink-0">
                <span className="font-mono tabular-nums">
                  {copy.countLabel(filteredEntries.length, islamicGlossaryData.length)}
                </span>
                <span className="font-mono text-[11px]">{copy.escHint}</span>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
