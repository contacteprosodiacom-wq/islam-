import { useState, useEffect, useMemo, FormEvent } from 'react';
import {
  BookHeart,
  CheckCircle2,
  Pencil,
  Trash2,
  Search,
  X,
  RotateCcw,
} from 'lucide-react';
import { Language } from '../types';
import {
  SpiritualJournalCategory,
  SpiritualJournalEntry,
  SPIRITUAL_JOURNAL_STORAGE_KEY,
  SPIRITUAL_JOURNAL_UPDATED_EVENT,
  getJournalDateKey,
  loadJournalEntries,
  saveJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  computeJournalMetrics,
  getTodayJournalPrompt,
} from '../lib/spiritual-journal-storage';

interface SpiritualJournalSectionProps {
  lang: Language;
}

type FilterScope = 'all' | SpiritualJournalCategory;

const COPY: Record<
  Language,
  {
    kicker: string;
    title: string;
    subtitle: string;
    localPrivacy: string;
    categoryLabel: string;
    categories: Record<SpiritualJournalCategory, string>;
    filterAll: string;
    promptPrefix: string;
    usePromptBtn: string;
    titleFieldLabel: string;
    titlePlaceholder: string;
    contentFieldLabel: string;
    contentPlaceholder: string;
    saveBtn: string;
    updateBtn: string;
    cancelEditBtn: string;
    savedToast: string;
    updatedToast: string;
    statTotal: string;
    statToday: string;
    statStreak: string;
    streakUnit: string;
    weekStripLabel: string;
    showAllDays: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyBody: string;
    emptyFilteredTitle: string;
    emptyFilteredBody: string;
    editAria: string;
    deleteAria: string;
    confirmDelete: string;
    cancel: string;
    todayWord: string;
    writingForDate: string;
    resetDateBtn: string;
  }
> = {
  fr: {
    kicker: 'Carnet quotidien personnel',
    title: 'Journal Spirituel',
    subtitle:
      'Prenez quelques instants chaque jour pour noter vos réflexions, vos bénédictions (Al-Hamdulillah) et vos intentions de prière.',
    localPrivacy: 'Privé · Sauvegardé localement sur votre appareil',
    categoryLabel: 'Type d’entrée',
    categories: {
      blessing: 'Bénédiction',
      reflection: 'Réflexion',
      dua: 'Invocation',
    },
    filterAll: 'Toutes',
    promptPrefix: 'Piste du jour',
    usePromptBtn: 'Utiliser ce thème',
    titleFieldLabel: 'Titre (optionnel)',
    titlePlaceholder: 'Ex. Sérénité après la prière du Fajr…',
    contentFieldLabel: 'Votre réflexion ou bénédiction du jour',
    contentPlaceholder:
      'Écrivez librement ce pour quoi vous remerciez Allah aujourd’hui, un enseignement qui vous a touché ou une intention du cœur…',
    saveBtn: 'Enregistrer dans mon journal',
    updateBtn: 'Mettre à jour l’entrée',
    cancelEditBtn: 'Annuler',
    savedToast: 'Entrée sauvegardée dans votre journal local.',
    updatedToast: 'Entrée mise à jour.',
    statTotal: 'Entrées',
    statToday: 'Aujourd’hui',
    statStreak: 'Série',
    streakUnit: 'j',
    weekStripLabel: '7 derniers jours',
    showAllDays: 'Tout afficher',
    searchPlaceholder: 'Rechercher dans mon journal…',
    emptyTitle: 'Votre journal spirituel est prêt',
    emptyBody:
      'Notez votre première bénédiction ou réflexion à gauche pour bâtir une archive personnelle apaisante.',
    emptyFilteredTitle: 'Aucune entrée pour ce filtre',
    emptyFilteredBody: 'Changez de catégorie, de date ou de mot-clé pour revoir vos notes.',
    editAria: 'Modifier cette entrée',
    deleteAria: 'Supprimer cette entrée',
    confirmDelete: 'Supprimer',
    cancel: 'Annuler',
    todayWord: 'Aujourd’hui',
    writingForDate: 'Date sélectionnée',
    resetDateBtn: 'Revenir à aujourd’hui',
  },
  en: {
    kicker: 'Personal daily notebook',
    title: 'Spiritual Journal',
    subtitle:
      'Take a quiet moment each day to write down personal reflections, blessings (Al-Hamdulillah), and heartfelt du’as.',
    localPrivacy: 'Private · Saved locally on your device',
    categoryLabel: 'Entry type',
    categories: {
      blessing: 'Blessing',
      reflection: 'Reflection',
      dua: 'Du’a',
    },
    filterAll: 'All',
    promptPrefix: 'Daily prompt',
    usePromptBtn: 'Use this theme',
    titleFieldLabel: 'Title (optional)',
    titlePlaceholder: 'e.g. Peace after Fajr prayer…',
    contentFieldLabel: 'Your reflection or blessing for today',
    contentPlaceholder:
      'Write freely about a blessing you are grateful for, a verse that stayed with you, or a sincere intention…',
    saveBtn: 'Save to my journal',
    updateBtn: 'Update entry',
    cancelEditBtn: 'Cancel',
    savedToast: 'Entry saved to your local journal.',
    updatedToast: 'Entry updated.',
    statTotal: 'Entries',
    statToday: 'Today',
    statStreak: 'Streak',
    streakUnit: 'd',
    weekStripLabel: 'Last 7 days',
    showAllDays: 'Show all',
    searchPlaceholder: 'Search your journal…',
    emptyTitle: 'Your spiritual journal is ready',
    emptyBody:
      'Write your first reflection or blessing on the left to build a calm personal archive over time.',
    emptyFilteredTitle: 'No matching entries',
    emptyFilteredBody: 'Switch category, date filter, or search term to view your saved notes.',
    editAria: 'Edit entry',
    deleteAria: 'Delete entry',
    confirmDelete: 'Delete',
    cancel: 'Cancel',
    todayWord: 'Today',
    writingForDate: 'Selected date',
    resetDateBtn: 'Back to today',
  },
  ar: {
    kicker: 'مذكرات يومية خاصة',
    title: 'اليوميات الروحانية',
    subtitle:
      'خصّص لحظات هادئة كل يوم لتدوين تأملاتك الإيمانية، والنِّعم التي تحمد الله عليها، وأدعيتك الصادقة.',
    localPrivacy: 'خاص بك · محفوظ محلياً على جهازك',
    categoryLabel: 'نوع التدوينة',
    categories: {
      blessing: 'نعمة وشكر',
      reflection: 'تأمّل',
      dua: 'دعاء',
    },
    filterAll: 'الكل',
    promptPrefix: 'إلهام اليوم',
    usePromptBtn: 'استخدم هذا العنوان',
    titleFieldLabel: 'العنوان (اختياري)',
    titlePlaceholder: 'مثال: طمأنينة بعد صلاة الفجر…',
    contentFieldLabel: 'تأملك أو نعمتك لهذا اليوم',
    contentPlaceholder:
      'اكتب بحرية عن نعمة تشكر الله عليها اليوم، أو آية لامست قلبك، أو نية صادقة…',
    saveBtn: 'حفظ في يومياتي',
    updateBtn: 'تحديث التدوينة',
    cancelEditBtn: 'إلغاء',
    savedToast: 'تم حفظ التدوينة محلياً في يومياتك.',
    updatedToast: 'تم تحديث التدوينة.',
    statTotal: 'التدوينات',
    statToday: 'اليوم',
    statStreak: 'التتابع',
    streakUnit: 'ي',
    weekStripLabel: 'آخر 7 أيام',
    showAllDays: 'عرض الكل',
    searchPlaceholder: 'ابحث في يومياتك…',
    emptyTitle: 'يومياتك الروحانية جاهزة للكتابة',
    emptyBody: 'دوّن أول نعمة أو تأمّل ليصبح لديك سجل شخصي هادئ يعينك على الشكر والتدبّر.',
    emptyFilteredTitle: 'لا توجد تدوينات مطابقة',
    emptyFilteredBody: 'جرّب تغيير القسم أو التاريخ أو كلمة البحث لعرض ملاحظاتك.',
    editAria: 'تعديل التدوينة',
    deleteAria: 'حذف التدوينة',
    confirmDelete: 'حذف',
    cancel: 'إلغاء',
    todayWord: 'اليوم',
    writingForDate: 'التاريخ المحدد',
    resetDateBtn: 'العودة إلى اليوم',
  },
};

const CATEGORIES: SpiritualJournalCategory[] = ['blessing', 'reflection', 'dua'];

export default function SpiritualJournalSection({ lang }: SpiritualJournalSectionProps) {
  const isAr = lang === 'ar';
  const copy = COPY[lang];
  const locale = lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR';
  const todayKey = getJournalDateKey();
  const dailyPrompt = useMemo(() => getTodayJournalPrompt(), []);

  // Persistent entries state
  const [entries, setEntries] = useState<SpiritualJournalEntry[]>(() => loadJournalEntries());

  // Composer state
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [category, setCategory] = useState<SpiritualJournalCategory>('blessing');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Archive filter state
  const [filterCategory, setFilterCategory] = useState<FilterScope>('all');
  const [filterDateKey, setFilterDateKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Cross-tab & same-tab sync
  useEffect(() => {
    const sync = () => setEntries(loadJournalEntries());
    const handleStorage = (event: StorageEvent) => {
      if (event.key === SPIRITUAL_JOURNAL_STORAGE_KEY || event.key === null) {
        sync();
      }
    };
    window.addEventListener(SPIRITUAL_JOURNAL_UPDATED_EVENT, sync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(SPIRITUAL_JOURNAL_UPDATED_EVENT, sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const metrics = useMemo(
    () => computeJournalMetrics(entries, lang, todayKey),
    [entries, lang, todayKey]
  );

  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filterCategory !== 'all' && entry.category !== filterCategory) return false;
      if (filterDateKey && entry.dateKey !== filterDateKey) return false;
      if (q) {
        const inTitle = entry.title.toLowerCase().includes(q);
        const inContent = entry.content.toLowerCase().includes(q);
        if (!inTitle && !inContent) return false;
      }
      return true;
    });
  }, [entries, filterCategory, filterDateKey, searchQuery]);

  const formatEntryDate = (dateKey: string): string => {
    if (dateKey === todayKey) return copy.todayWord;
    const [y, m, d] = dateKey.split('-').map(Number);
    if (!y || !m || !d) return dateKey;
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(y, m - 1, d));
  };

  const formatTimeLabel = (iso: string): string => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  };

  const showTemporaryFeedback = (msg: string) => {
    setFeedbackMessage(msg);
    window.setTimeout(() => {
      setFeedbackMessage((current) => (current === msg ? null : current));
    }, 3200);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    if (editingId) {
      updateJournalEntry(editingId, { category, title, content });
      setEditingId(null);
      setTitle('');
      setContent('');
      showTemporaryFeedback(copy.updatedToast);
    } else {
      saveJournalEntry({
        dateKey: selectedDateKey,
        category,
        title,
        content,
      });
      setTitle('');
      setContent('');
      showTemporaryFeedback(copy.savedToast);
    }
  };

  const handleStartEdit = (entry: SpiritualJournalEntry) => {
    setEditingId(entry.id);
    setCategory(entry.category);
    setTitle(entry.title);
    setContent(entry.content);
    setSelectedDateKey(entry.dateKey);
    setConfirmDeleteId(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setSelectedDateKey(todayKey);
  };

  const handleApplyPrompt = () => {
    setCategory(dailyPrompt.category);
    setTitle(dailyPrompt.title[lang]);
  };

  const handleSelectDay = (dateKey: string) => {
    if (filterDateKey === dateKey) {
      setFilterDateKey(null);
      setSelectedDateKey(todayKey);
    } else {
      setFilterDateKey(dateKey);
      setSelectedDateKey(dateKey);
    }
  };

  const categoryColorClass = (cat: SpiritualJournalCategory) => {
    if (cat === 'blessing') return 'text-gold-dark';
    if (cat === 'dua') return 'text-emerald-main';
    return 'text-ink';
  };

  return (
    <section
      aria-label={copy.title}
      dir={isAr ? 'rtl' : 'ltr'}
      className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      <div className="bg-white border border-[#E6DFD0] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* LEFT COLUMN (7 COLS): FOCUSED DAILY JOURNAL COMPOSER */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-[#EDE7DA]">
          <div className="space-y-5">
            {/* Editorial Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EDE7DA]">
              <div className="space-y-1">
                <p className="text-xs font-medium text-gold-dark tracking-wide">
                  {copy.kicker} · {formatEntryDate(selectedDateKey)}
                </p>
                <h2 className="text-2xl sm:text-[28px] font-serif font-bold text-ink tracking-tight leading-snug">
                  {copy.title}
                </h2>
                <p className="text-xs sm:text-sm text-text-sec leading-relaxed max-w-xl">
                  {copy.subtitle}
                </p>
              </div>

              {selectedDateKey !== todayKey && !editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDateKey(todayKey);
                    setFilterDateKey(null);
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E6DFD0] text-xs font-semibold text-text-sec hover:text-ink inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{copy.resetDateBtn}</span>
                </button>
              )}
            </div>

            {/* Gentle Daily Inspiration Prompt */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-cream-main/60 border border-[#EDE7DA] rounded-xl px-4 py-3">
              <div className="text-xs leading-relaxed">
                <span className="font-semibold text-gold-dark">{copy.promptPrefix} : </span>
                <span className="text-ink italic">{dailyPrompt.question[lang]}</span>
              </div>
              <button
                type="button"
                onClick={handleApplyPrompt}
                className="text-xs font-semibold text-emerald-main hover:text-emerald-med whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer transition-colors"
              >
                {copy.usePromptBtn}
              </button>
            </div>

            {/* Journal Entry Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Entry Category Segmented Control */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-ink">{copy.categoryLabel}</span>
                <div
                  role="tablist"
                  aria-label={copy.categoryLabel}
                  className="inline-flex items-center gap-1 p-1 bg-cream-main border border-[#E6DFD0] rounded-xl"
                >
                  {CATEGORIES.map((cat) => {
                    const active = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCategory(cat)}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                          active
                            ? 'bg-ink text-gold-light'
                            : 'text-text-sec hover:text-ink'
                        }`}
                      >
                        {copy.categories[cat]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Title */}
              <div>
                <label
                  htmlFor="spiritual-journal-title"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  {copy.titleFieldLabel}
                </label>
                <input
                  id="spiritual-journal-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={copy.titlePlaceholder}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-cream-main/40 border border-[#E0D8C8] text-sm text-ink placeholder:text-text-sec/60 focus:bg-white focus:border-emerald-main focus:outline-none transition-colors"
                />
              </div>

              {/* Reflection / Blessing Textarea */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="spiritual-journal-content"
                    className="block text-xs font-semibold text-ink"
                  >
                    {copy.contentFieldLabel}
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-text-sec">
                    {content.length} / 2000
                  </span>
                </div>
                <textarea
                  id="spiritual-journal-content"
                  required
                  rows={5}
                  maxLength={2000}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={copy.contentPlaceholder}
                  className="w-full px-4 py-3 rounded-xl bg-cream-main/40 border border-[#E0D8C8] text-sm sm:text-[15px] leading-relaxed text-ink placeholder:text-text-sec/60 focus:bg-white focus:border-emerald-main focus:outline-none transition-colors resize-y"
                />
              </div>

              {/* Submit & Feedback Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-text-sec">{copy.localPrivacy}</span>

                <div className="flex items-center gap-2 shrink-0">
                  {editingId && (
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DFD0] text-xs font-semibold text-text-sec hover:text-ink whitespace-nowrap cursor-pointer transition-colors"
                    >
                      {copy.cancelEditBtn}
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={!content.trim()}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-main hover:bg-emerald-med disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <BookHeart className="w-4 h-4 shrink-0" />
                    <span>{editingId ? copy.updateBtn : copy.saveBtn}</span>
                  </button>
                </div>
              </div>

              {feedbackMessage && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-xl bg-emerald-main/10 border border-emerald-main/25 px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-main"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{feedbackMessage}</span>
                </div>
              )}
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN (5 COLS): RHYTHM STRIP & ARCHIVE STREAM */}
        <div className="lg:col-span-5 flex flex-col bg-[#FCFBF8]">
          {/* Dark Ink Rhythm Header & 7-Day Strip */}
          <div className="bg-ink text-white p-5 sm:p-6 space-y-4 border-b border-gold-main/20">
            {/* Compact Tabular Metrics */}
            <div className="grid grid-cols-3 divide-x divide-white/10">
              <div className={isAr ? 'pl-3' : 'pr-3'}>
                <p className="text-[11px] text-white/60">{copy.statTotal}</p>
                <p className="text-xl font-mono font-bold tabular-nums text-white mt-0.5">
                  {metrics.totalEntries}
                </p>
              </div>
              <div className="px-3">
                <p className="text-[11px] text-white/60">{copy.statToday}</p>
                <p className="text-xl font-mono font-bold tabular-nums text-gold-light mt-0.5">
                  {metrics.todayEntriesCount}
                </p>
              </div>
              <div className={isAr ? 'pr-3' : 'pl-3'}>
                <p className="text-[11px] text-white/60">{copy.statStreak}</p>
                <p className="text-xl font-mono font-bold tabular-nums text-emerald-light mt-0.5">
                  {metrics.streakDays}
                  <span className="text-xs font-sans font-normal text-white/70 ml-0.5">
                    {copy.streakUnit}
                  </span>
                </p>
              </div>
            </div>

            {/* Interactive 7-Day Strip */}
            <div className="space-y-2 pt-3 border-t border-white/10">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-white/65">{copy.weekStripLabel}</span>
                {filterDateKey && (
                  <button
                    type="button"
                    onClick={() => {
                      setFilterDateKey(null);
                      setSelectedDateKey(todayKey);
                    }}
                    className="text-gold-light hover:underline font-medium cursor-pointer"
                  >
                    {copy.showAllDays}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {metrics.last7Days.map((day) => {
                  const isFiltered = filterDateKey === day.dateKey;
                  const hasEntry = day.count > 0;
                  return (
                    <button
                      key={day.dateKey}
                      type="button"
                      onClick={() => handleSelectDay(day.dateKey)}
                      aria-pressed={isFiltered}
                      aria-label={`${day.dayShort} ${day.dayNumber}: ${day.count}`}
                      className={`min-h-[50px] rounded-xl flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer ${
                        isFiltered
                          ? 'bg-gold-main text-ink font-bold'
                          : hasEntry
                            ? 'bg-emerald-main/40 text-white hover:bg-emerald-main/60 border border-emerald-light/30'
                            : 'bg-white/5 text-white/75 hover:bg-white/12'
                      }`}
                    >
                      <span
                        className={`text-[10px] leading-none truncate max-w-full ${
                          isFiltered ? 'text-ink/80' : 'text-white/55'
                        }`}
                      >
                        {day.dayShort}
                      </span>
                      <span className="text-xs font-mono tabular-nums font-semibold leading-none">
                        {day.dayNumber}
                      </span>
                      <span
                        className={`text-[10px] font-mono tabular-nums leading-none ${
                          isFiltered
                            ? 'text-ink/85'
                            : hasEntry
                              ? 'text-gold-light'
                              : 'text-white/30'
                        }`}
                      >
                        {hasEntry ? day.count : '·'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Filter Tabs & Search */}
          <div className="px-5 py-3.5 border-b border-[#EDE7DA] bg-[#FAF7F0] space-y-2.5">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFE9DC] rounded-xl">
              {(
                [
                  { id: 'all', label: copy.filterAll },
                  { id: 'blessing', label: copy.categories.blessing },
                  { id: 'reflection', label: copy.categories.reflection },
                  { id: 'dua', label: copy.categories.dua },
                ] as const
              ).map((tab) => {
                const active = filterCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterCategory(tab.id)}
                    className={`flex-1 min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-ink shadow-xs'
                        : 'text-text-sec hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {entries.length > 2 && (
              <div className="relative">
                <Search
                  className={`w-3.5 h-3.5 text-text-sec absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                    isAr ? 'right-3' : 'left-3'
                  }`}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className={`w-full min-h-[36px] bg-white border border-[#E6DFD0] focus:border-emerald-main rounded-lg text-xs text-ink placeholder:text-text-sec/65 outline-none transition-colors ${
                    isAr ? 'pr-8.5 pl-8' : 'pl-8.5 pr-8'
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={copy.cancel}
                    className={`absolute top-1/2 -translate-y-1/2 w-7 h-7 rounded-md flex items-center justify-center text-text-sec hover:text-ink cursor-pointer ${
                      isAr ? 'left-1' : 'right-1'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Saved Entries Stream */}
          <div className="flex-1 overflow-y-auto max-h-[400px]">
            {visibleEntries.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-2">
                <p className="text-sm font-serif font-bold text-ink">
                  {entries.length === 0 ? copy.emptyTitle : copy.emptyFilteredTitle}
                </p>
                <p className="text-xs text-text-sec leading-relaxed max-w-xs mx-auto">
                  {entries.length === 0 ? copy.emptyBody : copy.emptyFilteredBody}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#EDE7DA]">
                {visibleEntries.map((entry) => {
                  const isEditingThis = editingId === entry.id;
                  const isConfirmingDelete = confirmDeleteId === entry.id;

                  return (
                    <li
                      key={entry.id}
                      className={`px-5 py-4 transition-colors ${
                        isEditingThis ? 'bg-gold-main/8' : 'hover:bg-cream-main/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0 flex-1 space-y-1">
                          {/* Clean Unboxed Metadata */}
                          <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-text-sec">
                            <span className={`font-semibold ${categoryColorClass(entry.category)}`}>
                              {copy.categories[entry.category]}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatEntryDate(entry.dateKey)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatTimeLabel(entry.createdAt)}
                            </span>
                          </div>

                          {entry.title && (
                            <h3 className="text-sm font-serif font-bold text-ink leading-snug">
                              {entry.title}
                            </h3>
                          )}

                          <p className="text-xs sm:text-[13px] text-text-sec leading-relaxed whitespace-pre-wrap break-words">
                            {entry.content}
                          </p>
                        </div>

                        {/* Edit & Two-Step Delete Controls */}
                        <div className="flex items-center gap-1 shrink-0">
                          {isConfirmingDelete ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteJournalEntry(entry.id);
                                  if (editingId === entry.id) handleCancelEdit();
                                  setConfirmDeleteId(null);
                                }}
                                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-red-urge text-white text-[11px] font-semibold cursor-pointer"
                              >
                                {copy.confirmDelete}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[30px] px-2 py-1 rounded-lg border border-[#E6DFD0] text-[11px] font-semibold text-text-sec hover:text-ink cursor-pointer"
                              >
                                {copy.cancel}
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleStartEdit(entry)}
                                aria-label={copy.editAria}
                                title={copy.editAria}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-text-sec hover:text-ink hover:bg-cream-main transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(entry.id)}
                                aria-label={copy.deleteAria}
                                title={copy.deleteAria}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-text-sec hover:text-red-urge hover:bg-red-urge/5 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
