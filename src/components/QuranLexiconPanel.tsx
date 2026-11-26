import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  BookOpen,
  Sparkles,
  Bookmark,
  Volume2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Trash2,
  Copy,
  Check,
  AlertCircle,
  Languages,
} from 'lucide-react';
import { Language } from '../types';

export interface QuranLexiconEntry {
  word: string;
  transliteration: string;
  translation: string;
  root: string;
  grammar: string;
  literalMeaning: string;
  contextualDefinition: string;
  linguisticNuance: string;
  audioUrl?: string | null;
}

export interface LexiconWordSelection {
  surahNumber: number;
  surahName: string;
  surahArabicName: string;
  ayahNumber: number;
  verseArabic: string;
  verseTranslation: string;
  words: string[];
  wordIndex: number;
}

interface SavedLexiconItem extends QuranLexiconEntry {
  id: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  lang: Language;
  savedAt: number;
}

interface QuranLexiconPanelProps {
  lang: Language;
  selection: LexiconWordSelection | null;
  onClose: () => void;
  onSelectWordIndex: (nextIndex: number) => void;
}

const LEXICON_CACHE_STORAGE_KEY = 'quran_lexicon_cache_v1';
const LEXICON_SAVED_STORAGE_KEY = 'quran_lexicon_saved_v1';
const MAX_LOCAL_CACHE = 100;

function readLocalCache(): Record<string, QuranLexiconEntry> {
  try {
    const raw = localStorage.getItem(LEXICON_CACHE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalCache(cache: Record<string, QuranLexiconEntry>) {
  try {
    const keys = Object.keys(cache);
    if (keys.length > MAX_LOCAL_CACHE) {
      const trimmed: Record<string, QuranLexiconEntry> = {};
      for (const key of keys.slice(keys.length - MAX_LOCAL_CACHE)) {
        trimmed[key] = cache[key];
      }
      localStorage.setItem(LEXICON_CACHE_STORAGE_KEY, JSON.stringify(trimmed));
      return;
    }
    localStorage.setItem(LEXICON_CACHE_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

function readSavedItems(): SavedLexiconItem[] {
  try {
    const raw = localStorage.getItem(LEXICON_SAVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function QuranLexiconPanel({
  lang,
  selection,
  onClose,
  onSelectWordIndex,
}: QuranLexiconPanelProps) {
  const isAr = lang === 'ar';
  const isEn = lang === 'en';

  const [activeTab, setActiveTab] = useState<'definition' | 'saved'>('definition');
  const [entry, setEntry] = useState<QuranLexiconEntry | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedItems, setSavedItems] = useState<SavedLexiconItem[]>(() => readSavedItems());

  const cacheRef = useRef<Record<string, QuranLexiconEntry>>(readLocalCache());
  const abortControllerRef = useRef<AbortController | null>(null);

  const selectedWord = selection ? selection.words[selection.wordIndex] ?? '' : '';
  const currentEntryId = selection
    ? `${lang}:${selection.surahNumber}:${selection.ayahNumber}:${selectedWord}`
    : '';

  const isCurrentSaved = Boolean(
    currentEntryId && savedItems.some((item) => item.id === currentEntryId)
  );

  // Persist saved lexicon words to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LEXICON_SAVED_STORAGE_KEY, JSON.stringify(savedItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedItems]);

  // Close panel on Escape key
  useEffect(() => {
    if (!selection) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selection, onClose]);

  const fetchWordDefinition = useCallback(
    async (target: LexiconWordSelection, forceRefresh = false) => {
      const word = target.words[target.wordIndex];
      if (!word) return;

      const cacheKey = `${lang}:${target.surahNumber}:${target.ayahNumber}:${word}`;

      if (!forceRefresh && cacheRef.current[cacheKey]) {
        setEntry(cacheRef.current[cacheKey]);
        setErrorMessage(null);
        setIsLoading(false);
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setErrorMessage(null);
      setEntry(null);

      try {
        const response = await fetch('/api/quran/lexicon', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            word,
            wordIndex: target.wordIndex,
            surahNumber: target.surahNumber,
            surahName: target.surahName,
            ayahNumber: target.ayahNumber,
            verseArabic: target.verseArabic,
            verseTranslation: target.verseTranslation,
            lang,
          }),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data?.entry) {
          throw new Error(
            typeof data?.error === 'string' && data.error.trim()
              ? data.error
              : isAr
                ? 'تعذر تحميل التعريف السياقي لهذه الكلمة.'
                : isEn
                  ? 'Unable to load contextual definition for this word.'
                  : 'Impossible de charger la définition contextuelle de ce mot.'
          );
        }

        cacheRef.current[cacheKey] = data.entry as QuranLexiconEntry;
        writeLocalCache(cacheRef.current);
        setEntry(data.entry as QuranLexiconEntry);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setErrorMessage(
          err instanceof Error && err.message
            ? err.message
            : isAr
              ? 'حدث خطأ أثناء الاتصال بالمعجم.'
              : isEn
                ? 'An error occurred while contacting the lexicon service.'
                : 'Une erreur est survenue lors de la consultation du lexique.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [lang, isAr, isEn]
  );

  // Trigger fetch whenever selected word or language changes
  useEffect(() => {
    if (!selection) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      return;
    }
    setActiveTab('definition');
    fetchWordDefinition(selection);

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [selection, fetchWordDefinition]);

  const handleSpeakWord = (arabicWord: string) => {
    if (entry?.audioUrl && /^https:\/\/audio\.qurancdn\.com\//.test(entry.audioUrl)) {
      const audio = new Audio(entry.audioUrl);
      audio.play().catch(() => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(arabicWord);
            utterance.lang = 'ar-SA';
            utterance.rate = 0.85;
            window.speechSynthesis.speak(utterance);
          } catch {
            // Speech synthesis unavailable
          }
        }
      });
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(arabicWord);
      utterance.lang = 'ar-SA';
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Speech synthesis unavailable in this browser
    }
  };

  const handleCopyWord = async () => {
    if (!entry) return;
    const summary = `${entry.word} (${entry.transliteration}) — ${entry.translation}\n${entry.contextualDefinition}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API blocked
    }
  };

  const handleToggleSaveCurrent = () => {
    if (!selection || !entry || !currentEntryId) return;
    if (isCurrentSaved) {
      setSavedItems((prev) => prev.filter((item) => item.id !== currentEntryId));
    } else {
      const nextItem: SavedLexiconItem = {
        ...entry,
        id: currentEntryId,
        surahNumber: selection.surahNumber,
        surahName: selection.surahName,
        ayahNumber: selection.ayahNumber,
        lang,
        savedAt: Date.now(),
      };
      setSavedItems((prev) => [nextItem, ...prev.filter((item) => item.id !== currentEntryId)].slice(0, 60));
    }
  };

  const handleRemoveSaved = (id: string) => {
    setSavedItems((prev) => prev.filter((item) => item.id !== id));
  };

  const canGoPrevWord = Boolean(selection && selection.wordIndex > 0);
  const canGoNextWord = Boolean(selection && selection.wordIndex < selection.words.length - 1);

  return (
    <AnimatePresence>
      {selection && (
        <>
          {/* Mobile subtle backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px] z-[55] lg:hidden"
            aria-hidden="true"
          />

          {/* Responsive Lexicon Drawer: Bottom sheet on mobile, floating side card on desktop */}
          <motion.aside
            role="dialog"
            aria-label={isAr ? 'المعجم القرآني التفاعلي' : isEn ? 'Quranic Word Lexicon' : 'Lexique Coranique'}
            dir={isAr ? 'rtl' : 'ltr'}
            initial={{ opacity: 0, y: 40, x: 0 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: 40, x: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="fixed inset-x-0 bottom-0 max-h-[82vh] rounded-t-3xl lg:inset-x-auto lg:right-5 lg:top-24 lg:bottom-24 lg:w-[395px] lg:max-h-none lg:rounded-3xl bg-[#16110C]/98 text-white border border-gold-main/35 shadow-2xl backdrop-blur-xl z-[60] flex flex-col overflow-hidden"
          >
            {/* Golden arabesque accent line */}
            <div className="h-1 w-full bg-gradient-to-r from-emerald-800 via-gold-main to-emerald-800 shrink-0" />

            {/* Header */}
            <div className="px-5 pt-4 pb-3 border-b border-white/10 bg-gradient-to-b from-emerald-950/60 to-transparent shrink-0">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-xl bg-gold-main/20 border border-gold-main/40 flex items-center justify-center text-gold-light">
                    <Languages className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-xs font-serif font-bold text-gold-light leading-tight">
                      {isAr ? 'المعجم القرآني السياقي' : isEn ? 'Contextual Quran Lexicon' : 'Lexique Coranique'}
                    </h3>
                    <p className="text-[10px] text-stone-400 font-sans">
                      {isAr
                        ? `سورة ${selection.surahArabicName} • الآية ${selection.ayahNumber}`
                        : isEn
                          ? `Surah ${selection.surahNumber}. ${selection.surahName} • Verse ${selection.ayahNumber}`
                          : `Sourate ${selection.surahNumber}. ${selection.surahName} • Verset ${selection.ayahNumber}`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-xl text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label={isAr ? 'إغلاق المعجم' : isEn ? 'Close lexicon' : 'Fermer le lexique'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tabs: Current Word Analysis / Saved Notebook */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/5 border border-white/10 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('definition')}
                  className={`py-1.5 px-2.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeTab === 'definition'
                      ? 'bg-gold-main text-ink shadow-sm'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تحليل الكلمة' : isEn ? 'Word Analysis' : 'Définition'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('saved')}
                  className={`py-1.5 px-2.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeTab === 'saved'
                      ? 'bg-gold-main text-ink shadow-sm'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{isAr ? 'مذكرتي' : isEn ? 'Notebook' : 'Carnet'}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                      activeTab === 'saved' ? 'bg-ink/20 text-ink' : 'bg-white/10 text-gold-light'
                    }`}
                  >
                    {savedItems.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {activeTab === 'definition' ? (
                <>
                  {/* Selected Arabic Word Spotlight Card */}
                  <div className="rounded-2xl bg-gradient-to-br from-emerald-950/80 via-[#1E1710] to-[#1A140E] border border-gold-main/30 p-4 text-center relative">
                    <p
                      className="font-amiri text-3xl sm:text-4xl text-gold-light font-bold leading-relaxed tracking-wide select-text"
                      dir="rtl"
                    >
                      {selectedWord}
                    </p>

                    {entry && !isLoading && (
                      <p className="text-xs font-mono text-emerald-300/90 mt-1">
                        {entry.transliteration}
                      </p>
                    )}

                    {/* Quick word actions */}
                    <div className="mt-3 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSpeakWord(selectedWord)}
                        className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] text-stone-200 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                        title={isAr ? 'استماع للنطق' : isEn ? 'Listen to pronunciation' : 'Écouter la prononciation'}
                      >
                        <Volume2 className="w-3.5 h-3.5 text-gold-main" />
                        <span>{isAr ? 'نطق' : isEn ? 'Pronounce' : 'Écouter'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleSaveCurrent}
                        disabled={!entry || isLoading}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed border ${
                          isCurrentSaved
                            ? 'bg-gold-main/20 text-gold-light border-gold-main/40'
                            : 'bg-white/10 hover:bg-white/15 text-stone-200 border-transparent'
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${isCurrentSaved ? 'fill-current text-gold-main' : ''}`} />
                        <span>
                          {isCurrentSaved
                            ? isAr
                              ? 'محفوظة'
                              : isEn
                                ? 'Saved'
                                : 'Enregistré'
                            : isAr
                              ? 'حفظ'
                              : isEn
                                ? 'Save'
                                : 'Sauvegarder'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyWord}
                        disabled={!entry || isLoading}
                        className="p-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-stone-200 hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        title={isAr ? 'نسخ التعريف' : isEn ? 'Copy definition' : 'Copier la définition'}
                        aria-label={isAr ? 'نسخ التعريف' : isEn ? 'Copy definition' : 'Copier la définition'}
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Word-by-word navigation within the current verse */}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-stone-300 bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5">
                    <button
                      type="button"
                      disabled={!canGoPrevWord}
                      onClick={() => onSelectWordIndex(selection.wordIndex - 1)}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>{isAr ? 'السابقة' : isEn ? 'Prev' : 'Préc.'}</span>
                    </button>

                    <span className="font-mono text-[10px] text-gold-light/90">
                      {isAr
                        ? `كلمة ${selection.wordIndex + 1} من ${selection.words.length}`
                        : isEn
                          ? `Word ${selection.wordIndex + 1} / ${selection.words.length}`
                          : `Mot ${selection.wordIndex + 1} / ${selection.words.length}`}
                    </span>

                    <button
                      type="button"
                      disabled={!canGoNextWord}
                      onClick={() => onSelectWordIndex(selection.wordIndex + 1)}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <span>{isAr ? 'التالية' : isEn ? 'Next' : 'Suiv.'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Loading Skeleton */}
                  {isLoading && (
                    <div className="space-y-3 py-2" aria-live="polite">
                      <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2 animate-pulse">
                        <div className="h-3 w-28 bg-gold-main/25 rounded" />
                        <div className="h-5 w-3/4 bg-white/15 rounded" />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 animate-pulse">
                        <div className="h-16 rounded-2xl bg-white/5 border border-white/10" />
                        <div className="h-16 rounded-2xl bg-white/5 border border-white/10" />
                      </div>
                      <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2 animate-pulse">
                        <div className="h-3 w-36 bg-gold-main/20 rounded" />
                        <div className="h-3 w-full bg-white/10 rounded" />
                        <div className="h-3 w-11/12 bg-white/10 rounded" />
                        <div className="h-3 w-4/5 bg-white/10 rounded" />
                      </div>
                    </div>
                  )}

                  {/* Error State */}
                  {!isLoading && errorMessage && (
                    <div className="rounded-2xl bg-red-950/40 border border-red-500/30 p-4 text-center space-y-3">
                      <AlertCircle className="w-6 h-6 text-red-400 mx-auto" />
                      <p className="text-xs text-red-200 leading-relaxed">{errorMessage}</p>
                      <button
                        type="button"
                        onClick={() => fetchWordDefinition(selection, true)}
                        className="px-3.5 py-1.5 rounded-xl bg-gold-main hover:bg-gold-light text-ink text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إعادة المحاولة' : isEn ? 'Try again' : 'Réessayer'}</span>
                      </button>
                    </div>
                  )}

                  {/* Lexicon Entry Content */}
                  {!isLoading && !errorMessage && entry && (
                    <div className="space-y-3">
                      {/* Contextual Translation */}
                      <div className="rounded-2xl bg-white/6 border border-gold-main/25 p-3.5">
                        <p className="text-[10px] uppercase tracking-wider font-bold text-gold-main mb-1">
                          {isAr ? 'الترجمة في السياق' : isEn ? 'Contextual Translation' : 'Traduction contextuelle'}
                        </p>
                        <p className="text-base font-serif font-bold text-white leading-snug">
                          {entry.translation}
                        </p>
                      </div>

                      {/* Arabic Root + Grammatical Category */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
                          <p className="text-[10px] uppercase tracking-wider font-bold text-stone-400 mb-1">
                            {isAr ? 'الجذر اللغوي' : isEn ? 'Arabic Root' : 'Racine arabe'}
                          </p>
                          <p className="font-amiri text-xl text-gold-light font-bold leading-tight" dir="rtl">
                            {entry.root}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
                          <p className="text-[10px] uppercase tracking-wider font-bold text-stone-400 mb-1">
                            {isAr ? 'الطبيعة النحوية' : isEn ? 'Grammar' : 'Grammaire'}
                          </p>
                          <p className="text-xs text-stone-100 font-medium leading-snug">
                            {entry.grammar}
                          </p>
                        </div>
                      </div>

                      {/* Literal / Root Sense */}
                      <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5">
                        <p className="text-[10px] uppercase tracking-wider font-bold text-stone-400 mb-1">
                          {isAr ? 'المعنى الأصلي' : isEn ? 'Literal / Root Sense' : 'Sens littéral / étymologique'}
                        </p>
                        <p className="text-xs text-stone-200 leading-relaxed">
                          {entry.literalMeaning}
                        </p>
                      </div>

                      {/* Contextual Definition */}
                      <div className="rounded-2xl bg-emerald-950/45 border border-emerald-500/25 p-3.5">
                        <p className="text-[10px] uppercase tracking-wider font-bold text-emerald-300 mb-1.5 flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>
                            {isAr
                              ? 'التعريف السياقي في الآية'
                              : isEn
                                ? 'Contextual Definition in This Verse'
                                : 'Définition contextuelle dans ce verset'}
                          </span>
                        </p>
                        <p className="text-xs text-stone-100 leading-relaxed">
                          {entry.contextualDefinition}
                        </p>
                      </div>

                      {/* Linguistic / Rhetorical Nuance */}
                      {entry.linguisticNuance && (
                        <div className="rounded-2xl bg-gold-main/10 border border-gold-main/25 p-3.5">
                          <p className="text-[10px] uppercase tracking-wider font-bold text-gold-light mb-1 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-gold-main" />
                            <span>
                              {isAr
                                ? 'لطيفة لغوية وبلاغية'
                                : isEn
                                  ? 'Quranic Linguistic Nuance'
                                  : 'Nuance linguistique coranique'}
                            </span>
                          </p>
                          <p className="text-xs text-stone-200 leading-relaxed">
                            {entry.linguisticNuance}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                /* SAVED LEXICON NOTEBOOK TAB */
                <div className="space-y-2.5">
                  {savedItems.length === 0 ? (
                    <div className="py-10 px-4 text-center space-y-2">
                      <div className="w-11 h-11 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-stone-400 mx-auto">
                        <Bookmark className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-semibold text-stone-200">
                        {isAr
                          ? 'مذكرة المعجم فارغة حالياً'
                          : isEn
                            ? 'Your lexicon notebook is empty'
                            : 'Votre carnet de lexique est vide'}
                      </p>
                      <p className="text-[11px] text-stone-400 max-w-[260px] mx-auto leading-relaxed">
                        {isAr
                          ? 'احفظ الكلمات التي تدرسها للعودة إلى معانيها وجذورها في أي وقت.'
                          : isEn
                            ? 'Save words you study to review their translations, roots, and contextual definitions anytime.'
                            : 'Enregistrez les mots arabes que vous étudiez pour réviser leurs traductions, racines et définitions à tout moment.'}
                      </p>
                    </div>
                  ) : (
                    savedItems.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-amiri text-xl text-gold-light font-bold" dir="rtl">
                                {item.word}
                              </span>
                              <span className="text-[11px] font-mono text-emerald-300/90">
                                {item.transliteration}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-white mt-0.5">
                              {item.translation}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveSaved(item.id)}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                            title={isAr ? 'حذف' : isEn ? 'Remove' : 'Supprimer'}
                            aria-label={isAr ? 'حذف من المذكرة' : isEn ? 'Remove from notebook' : 'Supprimer du carnet'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2 text-[10px] text-stone-400">
                          <span className="px-1.5 py-0.5 rounded bg-white/10 text-gold-light font-amiri" dir="rtl">
                            {item.root}
                          </span>
                          <span>•</span>
                          <span>
                            {item.surahName} ({item.surahNumber}:{item.ayahNumber})
                          </span>
                        </div>

                        <p className="text-[11px] text-stone-300 leading-relaxed pt-1 border-t border-white/5">
                          {item.contextualDefinition}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
