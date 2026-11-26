import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  BookOpen,
  Volume2,
  Copy,
  Check,
  Sparkles,
  Languages,
  Quote,
} from 'lucide-react';
import { Language } from '../types';
import {
  GlossaryTerm,
  getGlossaryTranslation,
  getGlossaryDefinition,
} from '../data/islamic-glossary';

interface LexiconModalProps {
  lang: Language;
  term: GlossaryTerm | null;
  matchedLabel?: string | null;
  articleTerms?: GlossaryTerm[];
  onSelectTerm?: (term: GlossaryTerm) => void;
  onClose: () => void;
}

export default function LexiconModal({
  lang,
  term,
  matchedLabel,
  articleTerms = [],
  onSelectTerm,
  onClose,
}: LexiconModalProps) {
  const isAr = lang === 'ar';
  const isEn = lang === 'en';
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Close on Escape and lock body scroll while open
  useEffect(() => {
    if (!term) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [term, onClose]);

  useEffect(() => {
    setCopied(false);
    setIsSpeaking(false);
  }, [term?.id]);

  const handleSpeak = (arabicText: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(arabicText);
      utterance.lang = 'ar-SA';
      utterance.rate = 0.85;
      setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  };

  const handleCopy = async () => {
    if (!term) return;
    const translation = getGlossaryTranslation(term, lang);
    const definition = getGlossaryDefinition(term, lang);
    const payload = `${term.termAr} (${term.transliteration}) — ${translation}\n${definition}`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in current context
    }
  };

  return (
    <AnimatePresence>
      {term && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lexicon-modal-title"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Modal Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', damping: 26, stiffness: 280 }}
            className="relative z-10 w-full max-w-xl max-h-[88vh] bg-[#16110C] text-white border border-gold-main/40 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Golden arabesque top bar */}
            <div className="h-1 w-full bg-gradient-to-r from-emerald-800 via-gold-main to-emerald-800 shrink-0" />

            {/* Modal Header */}
            <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-white/10 bg-gradient-to-br from-emerald-950/75 via-[#1A140E] to-[#140F0A] shrink-0">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-gold-main/20 border border-gold-main/40 text-gold-light text-[11px] font-bold font-sans">
                    <BookOpen className="w-3.5 h-3.5 text-gold-main" />
                    <span id="lexicon-modal-title">
                      {isAr ? 'المعجم' : isEn ? 'Lexicon' : 'Lexique'}
                    </span>
                  </span>
                  <span className="px-2.5 py-1 rounded-xl bg-white/8 border border-white/10 text-stone-300 text-[11px] font-sans">
                    {isAr ? term.categoryAr : isEn ? term.categoryEn : term.categoryFr}
                  </span>
                  {matchedLabel && (
                    <span className="text-[11px] text-emerald-300/90 font-mono">
                      « {matchedLabel} »
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-stone-300 hover:text-white transition-colors cursor-pointer shrink-0"
                  aria-label={isAr ? 'إغلاق نافذة المعجم' : isEn ? 'Close Lexicon modal' : 'Fermer la fenêtre Lexique'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Arabic Calligraphy Spotlight */}
              <div className="mt-4 flex items-center justify-between gap-3 bg-black/25 border border-gold-main/25 rounded-2xl px-4 py-3.5">
                <div className="min-w-0 flex-1">
                  <p
                    className="font-amiri text-3xl sm:text-4xl font-bold text-gold-light leading-snug"
                    dir="rtl"
                  >
                    {term.termAr}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleSpeak(term.termAr)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer shrink-0 border ${
                    isSpeaking
                      ? 'bg-gold-main text-ink border-gold-main font-bold animate-pulse'
                      : 'bg-white/10 hover:bg-gold-main/20 text-stone-200 hover:text-gold-light border-white/10'
                  }`}
                  title={isAr ? 'الاستماع للنطق العربي' : isEn ? 'Listen to Arabic pronunciation' : 'Écouter la prononciation arabe'}
                >
                  <Volume2 className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {isAr ? 'نطق' : isEn ? 'Pronounce' : 'Écouter'}
                  </span>
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
              {/* Row 1: Transliteration & Arabic Root */}
              <div className={`grid gap-3 ${term.rootAr ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                <div className="rounded-2xl bg-white/6 border border-white/10 p-3.5">
                  <p className="text-[10px] uppercase tracking-wider font-bold text-stone-400 mb-1 flex items-center gap-1.5">
                    <Languages className="w-3.5 h-3.5 text-gold-main" />
                    <span>{isAr ? 'النطق الصوتي (الترنسليتريشن)' : isEn ? 'Transliteration' : 'Translittération'}</span>
                  </p>
                  <p className="text-base sm:text-lg font-serif font-bold text-white" dir="ltr">
                    {term.transliteration}
                  </p>
                </div>

                {term.rootAr && (
                  <div className="rounded-2xl bg-white/6 border border-white/10 p-3.5">
                    <p className="text-[10px] uppercase tracking-wider font-bold text-stone-400 mb-1">
                      {isAr ? 'الجذر العربي' : isEn ? 'Arabic Root' : 'Racine arabe'}
                    </p>
                    <p className="font-amiri text-xl text-gold-light font-bold leading-tight" dir="rtl">
                      {term.rootAr}
                    </p>
                  </div>
                )}
              </div>

              {/* Row 2: Translation */}
              <div className="rounded-2xl bg-gradient-to-r from-gold-main/15 via-gold-main/10 to-transparent border border-gold-main/30 p-4">
                <p className="text-[10px] uppercase tracking-wider font-bold text-gold-light mb-1">
                  {isAr ? 'الترجمة والمعنى المختصر' : isEn ? 'Translation' : 'Traduction'}
                </p>
                <p className="text-sm sm:text-base font-serif font-bold text-white leading-snug">
                  {getGlossaryTranslation(term, lang)}
                </p>
              </div>

              {/* Row 3: Full Definition */}
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-1.5">
                <p className="text-[10px] uppercase tracking-wider font-bold text-emerald-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-gold-main" />
                  <span>{isAr ? 'التعريف التفصيلي' : isEn ? 'Definition' : 'Définition'}</span>
                </p>
                <p className="text-sm text-stone-200 leading-relaxed font-sans">
                  {getGlossaryDefinition(term, lang)}
                </p>
              </div>

              {/* Row 4: Quranic / Prophetic Reference if available */}
              {term.referenceQuoteAr && (
                <div className="rounded-2xl bg-emerald-950/45 border border-emerald-500/30 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-300 font-semibold flex-wrap">
                    <span className="flex items-center gap-1.5">
                      <Quote className="w-3.5 h-3.5 text-gold-main" />
                      <span>
                        {isAr ? 'الشاهد القرآني أو النبوي' : isEn ? 'Scriptural Reference' : 'Référence coranique / prophétique'}
                      </span>
                    </span>
                    {term.referenceSource && (
                      <span className="text-[11px] font-mono text-gold-light font-normal">
                        {term.referenceSource}
                      </span>
                    )}
                  </div>
                  <p className="font-amiri text-lg text-gold-light text-right leading-relaxed" dir="rtl">
                    « {term.referenceQuoteAr} »
                  </p>
                  {(isEn ? term.referenceQuoteEn : term.referenceQuoteFr) && (
                    <p className="text-xs text-stone-300 italic leading-relaxed">
                      « {isEn ? term.referenceQuoteEn : term.referenceQuoteFr} »
                    </p>
                  )}
                </div>
              )}

              {/* Other lexicon terms detected in the same article */}
              {articleTerms.length > 1 && onSelectTerm && (
                <div className="pt-2 border-t border-white/10 space-y-2">
                  <p className="text-[11px] text-stone-400 font-medium">
                    {isAr
                      ? 'مصطلحات أخرى في هذا المقال :'
                      : isEn
                        ? 'Other terms in this article:'
                        : 'Autres termes du lexique dans cet article :'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {articleTerms.map((item) => {
                      const isCurrent = item.id === term.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectTerm(item)}
                          className={`px-2.5 py-1 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-1.5 border ${
                            isCurrent
                              ? 'bg-gold-main text-ink border-gold-main font-bold'
                              : 'bg-white/5 hover:bg-white/12 text-stone-200 border-white/10'
                          }`}
                        >
                          <span>{item.transliteration}</span>
                          <span className="font-amiri text-xs opacity-85" dir="rtl">
                            {item.termAr}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-white/10 bg-[#100C08] flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 text-xs text-stone-200 font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{isAr ? 'تم النسخ' : isEn ? 'Copied!' : 'Copié !'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{isAr ? 'نسخ الفائدة' : isEn ? 'Copy entry' : 'Copier la fiche'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-xl bg-gold-main hover:bg-gold-light text-ink text-xs font-bold transition-colors cursor-pointer"
              >
                {isAr ? 'إغلاق' : isEn ? 'Close' : 'Fermer'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
