import { useState, useEffect, useMemo, useRef, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  Plus,
  Minus,
  Trash2,
  Flame,
  ArrowUpRight,
  RotateCcw,
  Award,
  X,
  Download,
} from 'lucide-react';
import { Language, Route } from '../types';
import ExportStatsModal from './ExportStatsModal';
import {
  DailyGoalsState,
  SpiritualGoalCategory,
  DAILY_GOALS_STORAGE_KEY,
  DAILY_GOALS_UPDATED_EVENT,
  DEFAULT_SPIRITUAL_GOALS,
  SUGGESTED_SPIRITUAL_GOALS,
  loadDailyGoals,
  saveDailyGoals,
  getLocalDateKey,
  getGoalCountForDate,
  getGoalDisplayTitle,
  getGoalDisplayUnit,
  getCategoryDisplayLabel,
  toggleGoalCompletion,
  stepGoalProgress,
  addDailyGoal,
  removeDailyGoal,
  resetDayProgress,
  computeDailyGoalsSummary,
} from '../lib/daily-spiritual-goals';

interface DailySpiritualGoalSectionProps {
  lang: Language;
  onNavigate: (route: Route, params?: any) => void;
}

const COPY: Record<
  Language,
  {
    sectionTitle: string;
    todayLabel: string;
    completedLabel: string;
    addGoalBtn: string;
    exportBtn: string;
    closeFormBtn: string;
    streakSingular: string;
    streakPlural: string;
    streakStart: string;
    weekLabel: string;
    allDoneTitle: string;
    allDoneSub: string;
    hadithQuote: string;
    hadithSource: string;
    formTitleLabel: string;
    formTitlePlaceholder: string;
    formCategoryLabel: string;
    formTargetLabel: string;
    formUnitLabel: string;
    formUnitPlaceholder: string;
    quickAddLabel: string;
    saveGoalBtn: string;
    cancelBtn: string;
    emptyTitle: string;
    emptySub: string;
    restoreDefaultsBtn: string;
    resetDayBtn: string;
    confirmResetBtn: string;
    openAction: Record<string, string>;
    doneWord: string;
    removeAria: string;
    toggleAria: string;
    progressAria: (pct: number, done: number, total: number) => string;
    stageEmpty: string;
    stageStart: string;
    stageHalfway: (remaining: number) => string;
    stageComplete: string;
    completeBadgeTitle: string;
    completeBadgeMeta: (done: number, total: number) => string;
  }
> = {
  en: {
    sectionTitle: 'Daily Spiritual Goal',
    todayLabel: 'Today',
    completedLabel: 'completed',
    addGoalBtn: 'Add goal',
    exportBtn: 'Export',
    closeFormBtn: 'Close',
    streakSingular: 'day streak',
    streakPlural: 'days streak',
    streakStart: 'Start your streak today',
    weekLabel: 'Last 7 days',
    allDoneTitle: 'Māshā’Allāh — 100% of today’s goals completed',
    allDoneSub: 'May Allah accept your consistency and place lasting barakah in your day.',
    hadithQuote: '“The most beloved deeds to Allah are the most consistent, even if they are small.”',
    hadithSource: 'Sahih al-Bukhari & Muslim',
    formTitleLabel: 'Habit name',
    formTitlePlaceholder: 'e.g. Read 2 pages of Surah Al-Baqarah',
    formCategoryLabel: 'Category',
    formTargetLabel: 'Daily target',
    formUnitLabel: 'Unit (optional)',
    formUnitPlaceholder: 'pages, times…',
    quickAddLabel: 'Quick presets',
    saveGoalBtn: 'Save goal',
    cancelBtn: 'Cancel',
    emptyTitle: 'No daily habits configured yet',
    emptySub: 'Add a small, sustainable spiritual habit or restore the starter routine.',
    restoreDefaultsBtn: 'Restore starter goals',
    resetDayBtn: 'Reset day',
    confirmResetBtn: 'Confirm reset',
    openAction: {
      coran: 'Open Quran',
      quiz: 'Open Quiz',
      dons: 'Give',
      blog: 'Read',
    },
    doneWord: 'Done',
    removeAria: 'Remove goal',
    toggleAria: 'Toggle completion',
    progressAria: (pct, done, total) =>
      `Daily goals progress: ${pct}% (${done} of ${total} tasks completed)`,
    stageEmpty: 'Ready to begin your day',
    stageStart: 'Good momentum — keep going',
    stageHalfway: (remaining) =>
      remaining === 1 ? 'Almost there — 1 task left' : `Halfway there — ${remaining} tasks left`,
    stageComplete: 'Māshā’Allāh! 100% complete',
    completeBadgeTitle: 'Daily Goal Achieved',
    completeBadgeMeta: (done, total) => `${done}/${total} tasks · 100%`,
  },
  fr: {
    sectionTitle: 'Objectif Spirituel Quotidien',
    todayLabel: "Aujourd'hui",
    completedLabel: 'accomplis',
    addGoalBtn: 'Ajouter',
    exportBtn: 'Exporter',
    closeFormBtn: 'Fermer',
    streakSingular: 'jour de suite',
    streakPlural: 'jours de suite',
    streakStart: 'Commencez votre série',
    weekLabel: '7 derniers jours',
    allDoneTitle: 'Māshā’Allāh — 100 % des objectifs du jour accomplis',
    allDoneSub: "Qu'Allah accepte votre régularité et mette la baraka dans votre journée.",
    hadithQuote: '« Les œuvres les plus aimées d’Allah sont les plus régulières, même si elles sont petites. »',
    hadithSource: 'Sahih Al-Bukhari & Muslim',
    formTitleLabel: 'Intitulé de la bonne habitude',
    formTitlePlaceholder: 'ex. Lire 2 pages de Sourate Al-Baqara',
    formCategoryLabel: 'Catégorie',
    formTargetLabel: 'Objectif quotidien',
    formUnitLabel: 'Unité (optionnel)',
    formUnitPlaceholder: 'pages, fois…',
    quickAddLabel: 'Suggestions rapides',
    saveGoalBtn: 'Enregistrer',
    cancelBtn: 'Annuler',
    emptyTitle: 'Aucun objectif quotidien configuré',
    emptySub: 'Ajoutez une petite habitude régulière ou restaurez les objectifs par défaut.',
    restoreDefaultsBtn: 'Restaurer les objectifs',
    resetDayBtn: 'Réinitialiser le jour',
    confirmResetBtn: 'Confirmer',
    openAction: {
      coran: 'Lire le Coran',
      quiz: 'Quiz',
      dons: 'Donner',
      blog: 'Articles',
    },
    doneWord: 'Fait',
    removeAria: "Supprimer l'objectif",
    toggleAria: "Valider l'objectif",
    progressAria: (pct, done, total) =>
      `Progression des objectifs du jour : ${pct} % (${done} sur ${total} tâches accomplies)`,
    stageEmpty: 'Prêt à démarrer votre journée',
    stageStart: 'Bel élan — continuez ainsi',
    stageHalfway: (remaining) =>
      remaining === 1
        ? 'Presque terminé — plus qu’un objectif'
        : `Belle avancée — ${remaining} objectifs restants`,
    stageComplete: 'Māshā’Allāh ! Journée accomplie',
    completeBadgeTitle: 'Objectif quotidien atteint',
    completeBadgeMeta: (done, total) => `${done}/${total} objectifs · 100%`,
  },
  ar: {
    sectionTitle: 'هدفي الروحاني اليومي',
    todayLabel: 'اليوم',
    completedLabel: 'مكتمل',
    addGoalBtn: 'إضافة هدف',
    exportBtn: 'تصدير',
    closeFormBtn: 'إغلاق',
    streakSingular: 'يوم متواصل',
    streakPlural: 'أيام متواصلة',
    streakStart: 'ابدأ سلسلتك اليوم',
    weekLabel: 'آخر 7 أيام',
    allDoneTitle: 'ما شاء الله — أتممت ١٠٠٪ من أهدافك اليومية',
    allDoneSub: 'تقبل الله طاعتك وثبّتك على المداومة والبركة.',
    hadithQuote: '« أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ »',
    hadithSource: 'متفق عليه (البخاري ومسلم)',
    formTitleLabel: 'اسم العبادة أو العادة',
    formTitlePlaceholder: 'مثال: قراءة صفحتين من سورة البقرة',
    formCategoryLabel: 'القسم',
    formTargetLabel: 'الهدف اليومي',
    formUnitLabel: 'الوحدة (اختياري)',
    formUnitPlaceholder: 'صفحة، مرة…',
    quickAddLabel: 'اقتراحات سريعة',
    saveGoalBtn: 'حفظ الهدف',
    cancelBtn: 'إلغاء',
    emptyTitle: 'لا توجد أهداف يومية بعد',
    emptySub: 'أضف عادة روحانية صغيرة ومستمرة أو استعد الأهداف الافتراضية.',
    restoreDefaultsBtn: 'استعادة الأهداف الافتراضية',
    resetDayBtn: 'تصفير اليوم',
    confirmResetBtn: 'تأكيد التصفير',
    openAction: {
      coran: 'افتح القرآن',
      quiz: 'المسابقات',
      dons: 'تصدّق',
      blog: 'اقرأ',
    },
    doneWord: 'تم',
    removeAria: 'حذف الهدف',
    toggleAria: 'تبديل الإنجاز',
    progressAria: (pct, done, total) =>
      `نسبة إنجاز الأهداف اليومية: ${pct}% (${done} من ${total} مهام مكتملة)`,
    stageEmpty: 'جاهز لبدء يومك المبارك',
    stageStart: 'بداية طيبة — واصل التقدم',
    stageHalfway: (remaining) =>
      remaining === 1 ? 'بقي هدف واحد فقط للإتمام' : `أحسنت — بقي ${remaining} أهداف`,
    stageComplete: 'ما شاء الله! إنجاز كامل ١٠٠٪',
    completeBadgeTitle: 'إنجاز يومي مكتمل',
    completeBadgeMeta: (done, total) => `${done}/${total} مهام · 100%`,
  },
};

const CATEGORIES: SpiritualGoalCategory[] = [
  'quran',
  'adhkar',
  'prayer',
  'charity',
  'learning',
];

export default function DailySpiritualGoalSection({
  lang,
  onNavigate,
}: DailySpiritualGoalSectionProps) {
  const isAr = lang === 'ar';
  const copy = COPY[lang];

  const [state, setState] = useState<DailyGoalsState>(() => loadDailyGoals());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getLocalDateKey());
  const [isAdding, setIsAdding] = useState(false);
  const [confirmResetDay, setConfirmResetDay] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  // Add goal form fields
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<SpiritualGoalCategory>('quran');
  const [newTarget, setNewTarget] = useState('1');
  const [newUnit, setNewUnit] = useState('');

  // Cross-tab & same-tab sync
  useEffect(() => {
    const sync = () => setState(loadDailyGoals());
    const handleStorage = (event: StorageEvent) => {
      if (event.key === DAILY_GOALS_STORAGE_KEY || event.key === null) {
        sync();
      }
    };
    window.addEventListener(DAILY_GOALS_UPDATED_EVENT, sync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(DAILY_GOALS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const commitState = (updater: (prev: DailyGoalsState) => DailyGoalsState) => {
    setState((prev) => {
      const next = updater(prev);
      saveDailyGoals(next);
      return next;
    });
  };

  const summary = useMemo(
    () => computeDailyGoalsSummary(state, selectedDateKey, lang),
    [state, selectedDateKey, lang]
  );

  const selectedDayMeta = summary.last7Days.find((d) => d.dateKey === selectedDateKey);
  const selectedDayLabel = selectedDayMeta?.isToday
    ? copy.todayLabel
    : selectedDayMeta
      ? `${selectedDayMeta.dayShort} ${selectedDayMeta.dayNumber}`
      : selectedDateKey;

  const hasDayProgress = useMemo(() => {
    const dayMap = state.completionsByDate[selectedDateKey];
    return Boolean(dayMap && (Object.values(dayMap) as number[]).some((v) => v > 0));
  }, [state.completionsByDate, selectedDateKey]);

  const allCompleted =
    summary.totalGoals > 0 && summary.completedGoals === summary.totalGoals;
  const remainingGoals = Math.max(0, summary.totalGoals - summary.completedGoals);

  // Trigger a one-shot celebratory ring burst only when crossing into 100% completion
  const [celebrationTick, setCelebrationTick] = useState(0);
  const prevCompletionRef = useRef<{ dateKey: string; wasComplete: boolean }>({
    dateKey: selectedDateKey,
    wasComplete: allCompleted,
  });

  useEffect(() => {
    const prev = prevCompletionRef.current;
    if (prev.dateKey === selectedDateKey && !prev.wasComplete && allCompleted) {
      setCelebrationTick((n) => n + 1);
    }
    prevCompletionRef.current = { dateKey: selectedDateKey, wasComplete: allCompleted };
  }, [selectedDateKey, allCompleted]);

  const stageLabel = allCompleted
    ? copy.stageComplete
    : summary.completionPct === 0
      ? copy.stageEmpty
      : summary.completionPct >= 50
        ? copy.stageHalfway(remainingGoals)
        : copy.stageStart;

  // Circular progress indicator SVG geometry
  const ringRadius = 50;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (summary.completionPct / 100) * ringCircumference;
  const miniRingRadius = 6;
  const miniRingCircumference = 2 * Math.PI * miniRingRadius;

  const handleToggleGoal = (goalId: string) => {
    setConfirmResetDay(false);
    commitState((prev) => toggleGoalCompletion(prev, selectedDateKey, goalId));
  };

  const handleStepGoal = (goalId: string, delta: number) => {
    setConfirmResetDay(false);
    commitState((prev) => stepGoalProgress(prev, selectedDateKey, goalId, delta));
  };

  const handleRemoveGoal = (goalId: string) => {
    commitState((prev) => removeDailyGoal(prev, goalId));
  };

  const handleAddCustomGoal = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const parsedTarget = Math.max(1, Math.min(999, parseInt(newTarget, 10) || 1));

    commitState((prev) =>
      addDailyGoal(prev, {
        title: trimmed,
        category: newCategory,
        targetCount: parsedTarget,
        unit: newUnit.trim(),
        routeHint: newCategory === 'quran' ? 'coran' : newCategory === 'charity' ? 'dons' : undefined,
      })
    );

    setNewTitle('');
    setNewTarget('1');
    setNewUnit('');
    setIsAdding(false);
  };

  const handleQuickAddPreset = (presetIndex: number) => {
    const preset = SUGGESTED_SPIRITUAL_GOALS[presetIndex];
    if (!preset) return;
    commitState((prev) => addDailyGoal(prev, preset));
    setIsAdding(false);
  };

  const handleRestoreDefaults = () => {
    commitState((prev) => ({
      ...prev,
      goals: DEFAULT_SPIRITUAL_GOALS,
    }));
  };

  const handleResetDay = () => {
    commitState((prev) => resetDayProgress(prev, selectedDateKey));
    setConfirmResetDay(false);
  };

  return (
    <section
      aria-label={copy.sectionTitle}
      dir={isAr ? 'rtl' : 'ltr'}
      className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      <div className="bg-white border border-[#E6DFD0] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* LEFT PANEL: CIRCULAR PROGRESS INDICATOR, STREAK & 7-DAY TIMELINE */}
        <div
          className={`lg:col-span-4 bg-ink text-white p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors duration-300 ${
            allCompleted ? 'ring-1 ring-inset ring-emerald-light/30' : ''
          }`}
        >
          {/* Circular Progress Ring + Dynamic Reinforcement Metrics */}
          <div className="flex items-center gap-5">
            <div
              role="progressbar"
              aria-valuenow={summary.completionPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={copy.progressAria(
                summary.completionPct,
                summary.completedGoals,
                summary.totalGoals
              )}
              className="relative w-32 h-32 shrink-0 flex items-center justify-center"
            >
              {/* One-shot celebratory radial burst when reaching 100% */}
              <AnimatePresence>
                {celebrationTick > 0 && allCompleted && (
                  <motion.div
                    key={`burst-${celebrationTick}`}
                    initial={{ scale: 0.85, opacity: 0.9 }}
                    animate={{ scale: 1.24, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full border-2 border-gold-light pointer-events-none"
                  />
                )}
              </AnimatePresence>

              <svg
                className="w-32 h-32 -rotate-90"
                viewBox="0 0 124 124"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="dailyGoalProgressGold"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#C9A84C" />
                    <stop offset="100%" stopColor="#E6C975" />
                  </linearGradient>
                  <linearGradient
                    id="dailyGoalProgressComplete"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#40916C" />
                    <stop offset="65%" stopColor="#74C69D" />
                    <stop offset="100%" stopColor="#E6C975" />
                  </linearGradient>
                </defs>

                {/* Subtle outer milestone quarter-ticks */}
                {[0, 90, 180, 270].map((deg) => (
                  <line
                    key={deg}
                    x1="62"
                    y1="3"
                    x2="62"
                    y2="7"
                    stroke={allCompleted ? 'rgba(116,198,157,0.55)' : 'rgba(255,255,255,0.2)'}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    transform={`rotate(${deg} 62 62)`}
                  />
                ))}

                {/* Soft completion ambient fill when 100% */}
                {allCompleted && (
                  <circle
                    cx="62"
                    cy="62"
                    r={ringRadius - 5}
                    fill="rgba(64,145,108,0.16)"
                  />
                )}

                {/* Base Track */}
                <circle
                  cx="62"
                  cy="62"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="8.5"
                />

                {/* Animated Progress Arc */}
                <motion.circle
                  cx="62"
                  cy="62"
                  r={ringRadius}
                  fill="none"
                  stroke={
                    allCompleted
                      ? 'url(#dailyGoalProgressComplete)'
                      : 'url(#dailyGoalProgressGold)'
                  }
                  strokeWidth="8.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  initial={false}
                  animate={{ strokeDashoffset: ringOffset }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>

              {/* Center Percentage & Task Counter */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                {allCompleted && (
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="mb-0.5 text-emerald-light"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </motion.span>
                )}
                <span
                  className={`text-2xl font-mono font-bold tabular-nums tracking-tight leading-none ${
                    allCompleted ? 'text-gold-light' : 'text-white'
                  }`}
                >
                  {summary.completionPct}%
                </span>
                <span className="text-[11px] font-mono tabular-nums text-white/65 mt-1 leading-none">
                  {summary.completedGoals}/{summary.totalGoals}
                </span>
              </div>
            </div>

            <div className="min-w-0 space-y-2">
              <p className="text-xs font-medium text-gold-light tracking-wide">
                {selectedDayLabel}
              </p>
              <h2 className="text-xl sm:text-2xl font-serif font-semibold text-white leading-snug">
                {copy.sectionTitle}
              </h2>
              <p
                className={`text-xs leading-snug font-medium ${
                  allCompleted ? 'text-emerald-light' : 'text-white/70'
                }`}
              >
                {stageLabel}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-white/80 pt-0.5">
                <Flame
                  className={`w-4 h-4 shrink-0 ${
                    summary.streakDays > 0 ? 'text-gold-main' : 'text-white/40'
                  }`}
                />
                {summary.streakDays > 0 ? (
                  <span className="font-mono tabular-nums font-semibold text-gold-light">
                    {summary.streakDays}{' '}
                    <span className="font-sans font-normal text-white/80">
                      {summary.streakDays === 1
                        ? copy.streakSingular
                        : copy.streakPlural}
                    </span>
                  </span>
                ) : (
                  <span className="text-white/65">{copy.streakStart}</span>
                )}
              </div>
            </div>
          </div>

          {/* 7-Day Interactive Date Strip with Mini Circular Progress Rings */}
          <div className="space-y-2.5 pt-4 border-t border-white/10">
            <p className="text-[11px] font-medium text-white/60">{copy.weekLabel}</p>
            <div className="grid grid-cols-7 gap-1.5">
              {summary.last7Days.map((day) => {
                const isSelected = day.dateKey === selectedDateKey;
                const isCompleteDay =
                  day.totalGoals > 0 && day.completedGoals === day.totalGoals;
                const miniOffset =
                  miniRingCircumference -
                  (day.completionPct / 100) * miniRingCircumference;

                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => {
                      setSelectedDateKey(day.dateKey);
                      setConfirmResetDay(false);
                    }}
                    aria-pressed={isSelected}
                    aria-label={`${day.dayShort} ${day.dayNumber}: ${day.completionPct}%`}
                    className={`min-h-[58px] rounded-xl flex flex-col items-center justify-center gap-1 px-1 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-gold-main text-ink font-bold'
                        : 'bg-white/5 hover:bg-white/12 text-white/80'
                    }`}
                  >
                    <span
                      className={`text-[10px] leading-none truncate max-w-full ${
                        isSelected ? 'text-ink/80' : 'text-white/55'
                      }`}
                    >
                      {day.dayShort}
                    </span>
                    <span className="text-xs font-mono tabular-nums font-semibold leading-none">
                      {day.dayNumber}
                    </span>
                    <svg
                      className="w-4 h-4 -rotate-90 shrink-0"
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                    >
                      <circle
                        cx="8"
                        cy="8"
                        r={miniRingRadius}
                        fill="none"
                        stroke={
                          isSelected ? 'rgba(26,18,9,0.2)' : 'rgba(255,255,255,0.16)'
                        }
                        strokeWidth="2"
                      />
                      {day.completionPct > 0 && (
                        <circle
                          cx="8"
                          cy="8"
                          r={miniRingRadius}
                          fill="none"
                          stroke={
                            isCompleteDay
                              ? isSelected
                                ? '#1B4332'
                                : '#74C69D'
                              : isSelected
                                ? '#1A1209'
                                : '#C9A84C'
                          }
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeDasharray={miniRingCircumference}
                          strokeDashoffset={miniOffset}
                        />
                      )}
                    </svg>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prophetic Wisdom Reminder */}
          <div className="pt-4 border-t border-white/10">
            <p className="text-xs text-white/80 leading-relaxed italic">
              {copy.hadithQuote}
            </p>
            <p className="text-[11px] text-gold-light/80 mt-1">{copy.hadithSource}</p>
          </div>
        </div>

        {/* RIGHT PANEL: HABIT CHECKLIST & GOAL BUILDER */}
        <div className="lg:col-span-8 p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div>
            {/* Toolbar Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EDE7DA]">
              <div className="text-xs sm:text-sm text-text-sec font-mono tabular-nums">
                <span className="font-sans font-semibold text-ink">{selectedDayLabel}</span>
                {' · '}
                {summary.completedGoals}/{summary.totalGoals}{' '}
                <span className="font-sans">{copy.completedLabel}</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowExportModal(true)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E6DFD0] bg-white hover:border-gold-main text-ink text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-gold-dark" />
                  <span>{copy.exportBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsAdding((prev) => !prev)}
                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isAdding
                      ? 'bg-cream-main text-ink border border-[#E6DFD0]'
                      : 'bg-emerald-main hover:bg-emerald-med text-white'
                  }`}
                >
                  {isAdding ? (
                    <>
                      <X className="w-3.5 h-3.5" />
                      <span>{copy.closeFormBtn}</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>{copy.addGoalBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Collapsible Add Goal Panel */}
            {isAdding && (
              <div className="py-5 border-b border-[#EDE7DA] space-y-4">
                {/* Quick Presets */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-text-sec">{copy.quickAddLabel}</p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTED_SPIRITUAL_GOALS.map((preset, idx) => (
                      <button
                        key={preset.title}
                        type="button"
                        onClick={() => handleQuickAddPreset(idx)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-cream-main hover:bg-cream-sec border border-[#E6DFD0] text-xs font-medium text-ink inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-emerald-main shrink-0" />
                        <span>
                          {preset.localizedTitle?.[lang] ?? preset.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Goal Form */}
                <form onSubmit={handleAddCustomGoal} className="space-y-3 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-6">
                      <label className="block text-xs font-medium text-text-sec mb-1">
                        {copy.formTitleLabel}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder={copy.formTitlePlaceholder}
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-cream-main/50 border border-[#E0D8C8] text-sm text-ink placeholder:text-text-sec/60 focus:outline-none focus:border-emerald-main"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-xs font-medium text-text-sec mb-1">
                        {copy.formCategoryLabel}
                      </label>
                      <select
                        value={newCategory}
                        onChange={(e) =>
                          setNewCategory(e.target.value as SpiritualGoalCategory)
                        }
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-cream-main/50 border border-[#E0D8C8] text-sm text-ink focus:outline-none focus:border-emerald-main"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {getCategoryDisplayLabel(cat, lang)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3 grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-text-sec mb-1">
                          {copy.formTargetLabel}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={999}
                          value={newTarget}
                          onChange={(e) => setNewTarget(e.target.value)}
                          className="w-full min-h-[42px] px-2.5 py-2 rounded-xl bg-cream-main/50 border border-[#E0D8C8] text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-emerald-main"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-text-sec mb-1">
                          {copy.formUnitLabel}
                        </label>
                        <input
                          type="text"
                          maxLength={24}
                          value={newUnit}
                          onChange={(e) => setNewUnit(e.target.value)}
                          placeholder={copy.formUnitPlaceholder}
                          className="w-full min-h-[42px] px-2.5 py-2 rounded-xl bg-cream-main/50 border border-[#E0D8C8] text-sm text-ink placeholder:text-text-sec/60 focus:outline-none focus:border-emerald-main"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsAdding(false)}
                      className="min-h-[40px] px-4 py-2 rounded-xl border border-[#E6DFD0] text-xs font-semibold text-text-sec hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copy.cancelBtn}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[40px] px-5 py-2 rounded-xl bg-ink text-gold-light text-xs font-semibold hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copy.saveGoalBtn}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* 100% Positive Reinforcement Banner */}
            <AnimatePresence>
              {allCompleted && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  role="status"
                  aria-live="polite"
                  className="mt-4 px-5 py-4 rounded-xl bg-gradient-to-r from-emerald-main to-[#153628] text-white border border-gold-main/40 flex items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-gold-main/20 border border-gold-main/40 text-gold-light flex items-center justify-center shrink-0">
                      <Award className="w-5 h-5" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[11px] font-mono tabular-nums uppercase tracking-wider text-gold-light/90">
                        {copy.completeBadgeTitle} ·{' '}
                        {copy.completeBadgeMeta(summary.completedGoals, summary.totalGoals)}
                      </p>
                      <p className="text-sm sm:text-base font-serif font-bold text-white leading-snug">
                        {copy.allDoneTitle}
                      </p>
                      <p className="text-xs text-white/80 leading-relaxed">
                        {copy.allDoneSub}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Habits Checklist */}
            {state.goals.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <p className="text-base font-serif font-semibold text-ink">
                  {copy.emptyTitle}
                </p>
                <p className="text-xs sm:text-sm text-text-sec max-w-md mx-auto">
                  {copy.emptySub}
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleRestoreDefaults}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-main hover:bg-emerald-med text-white text-xs font-semibold cursor-pointer"
                  >
                    {copy.restoreDefaultsBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAdding(true)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6DFD0] text-ink text-xs font-semibold hover:border-gold-main cursor-pointer"
                  >
                    {copy.addGoalBtn}
                  </button>
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-[#F0EAE0] mt-1">
                {state.goals.map((goal) => {
                  const count = getGoalCountForDate(state, selectedDateKey, goal.id);
                  const isDone = count >= goal.targetCount;
                  const title = getGoalDisplayTitle(goal, lang);
                  const unit = getGoalDisplayUnit(goal, lang);
                  const categoryLabel = getCategoryDisplayLabel(goal.category, lang);

                  return (
                    <li
                      key={goal.id}
                      className="py-3.5 min-h-[64px] flex items-center justify-between gap-3 group"
                    >
                      {/* Tactile Checkbox + Title & Unboxed Metadata */}
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => handleToggleGoal(goal.id)}
                          aria-pressed={isDone}
                          aria-label={`${copy.toggleAria}: ${title}`}
                          className="w-11 h-11 -m-1.5 flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-main rounded-xl"
                        >
                          <span
                            className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors ${
                              isDone
                                ? 'bg-emerald-main border-emerald-main text-white'
                                : 'bg-white border-[#CFC5B2] hover:border-emerald-main text-transparent'
                            }`}
                          >
                            <Check className="w-4 h-4 stroke-[2.5]" />
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleGoal(goal.id)}
                          className={`min-w-0 flex-1 cursor-pointer ${
                            isAr ? 'text-right' : 'text-left'
                          }`}
                        >
                          <p
                            className={`text-sm sm:text-[15px] font-medium leading-snug transition-colors ${
                              isDone ? 'line-through text-text-sec' : 'text-ink'
                            }`}
                          >
                            {title}
                          </p>
                          <p className="text-xs text-text-sec mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>{categoryLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {count}/{goal.targetCount}
                              {unit ? ` ${unit}` : ''}
                            </span>
                            {isDone && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-emerald-main font-medium">
                                  {copy.doneWord}
                                </span>
                              </>
                            )}
                          </p>
                        </button>
                      </div>

                      {/* Right Controls: Multi-step stepper, optional route shortcut, delete */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {goal.targetCount > 1 && (
                          <div className="inline-flex items-center border border-[#E6DFD0] rounded-xl bg-cream-main/40">
                            <button
                              type="button"
                              onClick={() => handleStepGoal(goal.id, -1)}
                              disabled={count <= 0}
                              aria-label="-1"
                              className="w-9 h-9 flex items-center justify-center text-text-sec hover:text-ink disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-1.5 text-xs font-mono font-semibold tabular-nums text-ink min-w-[2.5rem] text-center">
                              {count}/{goal.targetCount}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleStepGoal(goal.id, 1)}
                              disabled={count >= goal.targetCount}
                              aria-label="+1"
                              className="w-9 h-9 flex items-center justify-center text-emerald-main hover:text-emerald-med disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        {goal.routeHint && copy.openAction[goal.routeHint] && (
                          <button
                            type="button"
                            onClick={() => onNavigate(goal.routeHint!)}
                            className="hidden sm:inline-flex items-center gap-1 min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-emerald-med hover:text-ink hover:bg-cream-main whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                          >
                            <span>{copy.openAction[goal.routeHint]}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleRemoveGoal(goal.id)}
                          aria-label={`${copy.removeAria}: ${title}`}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-text-sec/60 hover:text-red-urge hover:bg-red-urge/5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Footer Bar: Day Reset (Two-Step Confirmation) */}
          {hasDayProgress && (
            <div className="pt-3 border-t border-[#F0EAE0] flex items-center justify-end gap-2">
              {confirmResetDay ? (
                <>
                  <button
                    type="button"
                    onClick={handleResetDay}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-red-urge text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copy.confirmResetBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetDay(false)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E6DFD0] text-xs font-semibold text-text-sec hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copy.cancelBtn}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmResetDay(true)}
                  className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-text-sec hover:text-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{copy.resetDayBtn}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <ExportStatsModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        lang={lang}
      />
    </section>
  );
}
