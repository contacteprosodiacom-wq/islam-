import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Code2,
  Download,
  FileJson,
  FileText,
  Flame,
  Heart,
  RefreshCw,
  Scale,
  Trophy,
  X,
} from 'lucide-react';
import { Language } from '../types';
import {
  ExportSectionSelection,
  UserStatisticsExportPayload,
  compileUserStatisticsSnapshot,
  exportStatisticsAsJson,
  exportStatisticsAsPdf,
} from '../lib/user-stats-export';

interface ExportStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
}

type ExportFormat = 'pdf' | 'json';

const COPY: Record<
  Language,
  {
    kicker: string;
    title: string;
    subtitle: string;
    closeAria: string;
    sectionsHeading: string;
    goalsTitle: string;
    goalsMeta: (pct: number, done: number, total: number, streak: number) => string;
    quizzesTitle: string;
    quizzesMeta: (attempts: number, accuracy: number, points: number) => string;
    favoritesTitle: string;
    favoritesMeta: (videos: number, ebooks: number, surahs: number) => string;
    zakatTitle: string;
    zakatMeta: (saved: number, paid: number, latest: string | null) => string;
    formatHeading: string;
    pdfLabel: string;
    pdfDesc: string;
    jsonLabel: string;
    jsonDesc: string;
    previewToggleShow: string;
    previewToggleHide: string;
    recompileBtn: string;
    downloadPdfBtn: string;
    downloadJsonBtn: string;
    selectOneHint: string;
    successLabel: (fileName: string) => string;
    localPrivacyNote: string;
  }
> = {
  fr: {
    kicker: 'EXPORT PERSONNEL',
    title: 'Exporter mes statistiques',
    subtitle:
      'Compilez localement vos objectifs quotidiens, vos scores de quiz et vos favoris en un fichier PDF ou JSON.',
    closeAria: 'Fermer la fenêtre d’export',
    sectionsHeading: 'Données à inclure dans la compilation',
    goalsTitle: 'Progression des objectifs quotidiens',
    goalsMeta: (pct, done, total, streak) =>
      `${pct}% aujourd’hui · ${done}/${total} objectifs · série ${streak} j`,
    quizzesTitle: 'Scores de quiz & précision',
    quizzesMeta: (attempts, accuracy, points) =>
      `${attempts} quiz · ${accuracy}% de précision · ${points} pts`,
    favoritesTitle: 'Contenus favoris sauvegardés',
    favoritesMeta: (videos, ebooks, surahs) =>
      `${videos} vidéos · ${ebooks} ebooks · ${surahs} sourates`,
    zakatTitle: 'Calculs de Zakat enregistrés',
    zakatMeta: (saved, paid, latest) =>
      saved === 0
        ? 'Aucun calcul enregistré'
        : `${saved} calcul${saved > 1 ? 's' : ''} · ${paid} acquitté${paid > 1 ? 's' : ''}${latest ? ` · dernier : ${latest}` : ''}`,
    formatHeading: 'Format d’export',
    pdfLabel: 'Rapport PDF (.pdf)',
    pdfDesc: 'Document A4 structuré prêt à lire, imprimer ou archiver.',
    jsonLabel: 'Données JSON (.json)',
    jsonDesc: 'Sauvegarde complète et structurée en UTF-8 de toutes vos données.',
    previewToggleShow: 'Afficher l’aperçu JSON compilé',
    previewToggleHide: 'Masquer l’aperçu JSON',
    recompileBtn: 'Actualiser',
    downloadPdfBtn: 'Télécharger en PDF',
    downloadJsonBtn: 'Télécharger en JSON',
    selectOneHint: 'Sélectionnez au moins une catégorie à exporter.',
    successLabel: (fileName) => `Fichier téléchargé : ${fileName}`,
    localPrivacyNote: 'Compilation 100 % locale dans votre navigateur — aucune donnée envoyée.',
  },
  en: {
    kicker: 'PERSONAL EXPORT',
    title: 'Export My Statistics',
    subtitle:
      'Compile your daily goals progress, quiz scores, and saved favorites locally into a downloadable PDF or JSON file.',
    closeAria: 'Close export dialog',
    sectionsHeading: 'Data sections to compile',
    goalsTitle: 'Daily Spiritual Goals Progress',
    goalsMeta: (pct, done, total, streak) =>
      `${pct}% today · ${done}/${total} tasks · ${streak}d streak`,
    quizzesTitle: 'Quiz Scores & Accuracy',
    quizzesMeta: (attempts, accuracy, points) =>
      `${attempts} quizzes · ${accuracy}% accuracy · ${points} pts`,
    favoritesTitle: 'Saved Favorite Content',
    favoritesMeta: (videos, ebooks, surahs) =>
      `${videos} videos · ${ebooks} ebooks · ${surahs} surahs`,
    zakatTitle: 'Saved Zakat Calculations',
    zakatMeta: (saved, paid, latest) =>
      saved === 0
        ? 'No saved calculations yet'
        : `${saved} saved · ${paid} paid${latest ? ` · latest: ${latest}` : ''}`,
    formatHeading: 'Export format',
    pdfLabel: 'PDF Report (.pdf)',
    pdfDesc: 'Structured A4 report ready to read, archive, or share.',
    jsonLabel: 'JSON File (.json)',
    jsonDesc: 'Complete UTF-8 structured backup of your local progress.',
    previewToggleShow: 'Preview compiled JSON',
    previewToggleHide: 'Hide JSON preview',
    recompileBtn: 'Refresh',
    downloadPdfBtn: 'Download PDF',
    downloadJsonBtn: 'Download JSON',
    selectOneHint: 'Select at least one section to export.',
    successLabel: (fileName) => `Downloaded: ${fileName}`,
    localPrivacyNote: 'Compiled 100% locally in your browser — nothing leaves your device.',
  },
  ar: {
    kicker: 'تصدير شخصي',
    title: 'تصدير إحصائياتي',
    subtitle:
      'اجمع تقدم أهدافك اليومية ونتائج المسابقات والمحتوى المفضل محلياً في ملف PDF أو JSON.',
    closeAria: 'إغلاق نافذة التصدير',
    sectionsHeading: 'البيانات المضمنة في التقرير',
    goalsTitle: 'تقدم الأهداف اليومية',
    goalsMeta: (pct, done, total, streak) =>
      `${pct}% اليوم · ${done}/${total} مهام · سلسلة ${streak} يوم`,
    quizzesTitle: 'نتائج المسابقات والدقة',
    quizzesMeta: (attempts, accuracy, points) =>
      `${attempts} مسابقة · دقة ${accuracy}% · ${points} نقطة`,
    favoritesTitle: 'المحتوى المفضل المحفوظ',
    favoritesMeta: (videos, ebooks, surahs) =>
      `${videos} فيديو · ${ebooks} كتاب · ${surahs} سورة`,
    zakatTitle: 'حسابات الزكاة المحفوظة',
    zakatMeta: (saved, paid, latest) =>
      saved === 0
        ? 'لا توجد حسابات محفوظة بعد'
        : `${saved} حساب · ${paid} مؤداة${latest ? ` · الأخير: ${latest}` : ''}`,
    formatHeading: 'صيغة الملف',
    pdfLabel: 'تقرير PDF (.pdf)',
    pdfDesc: 'تقرير منسّق جاهز للحفظ والمراجعة والطباعة.',
    jsonLabel: 'ملف JSON (.json)',
    jsonDesc: 'نسخة احتياطية كاملة ومنظمة لبياناتك المحلية بصيغة UTF-8.',
    previewToggleShow: 'معاينة بيانات JSON المجمّعة',
    previewToggleHide: 'إخفاء معاينة JSON',
    recompileBtn: 'تحديث',
    downloadPdfBtn: 'تنزيل بصيغة PDF',
    downloadJsonBtn: 'تنزيل بصيغة JSON',
    selectOneHint: 'اختر قسماً واحداً على الأقل للتصدير.',
    successLabel: (fileName) => `تم تنزيل الملف: ${fileName}`,
    localPrivacyNote: 'تتم عملية التجميع محلياً بالكامل داخل متصفحك.',
  },
};

export default function ExportStatsModal({ isOpen, onClose, lang }: ExportStatsModalProps) {
  const isAr = lang === 'ar';
  const copy = COPY[lang];

  // Local state compiling and holding exportable snapshot & user selections
  const [sections, setSections] = useState<ExportSectionSelection>({
    goals: true,
    quizzes: true,
    favorites: true,
    zakat: true,
  });
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [compiledPayload, setCompiledPayload] = useState<UserStatisticsExportPayload | null>(
    null
  );
  const [fullSummarySnapshot, setFullSummarySnapshot] =
    useState<UserStatisticsExportPayload | null>(null);
  const [showJsonPreview, setShowJsonPreview] = useState(false);
  const [exportedFileName, setExportedFileName] = useState<string | null>(null);

  // Recompile fresh local snapshot whenever opened or section selection changes
  useEffect(() => {
    if (!isOpen) return;
    setFullSummarySnapshot(
      compileUserStatisticsSnapshot(lang, {
        goals: true,
        quizzes: true,
        favorites: true,
        zakat: true,
      })
    );
    setCompiledPayload(compileUserStatisticsSnapshot(lang, sections));
  }, [isOpen, lang, sections]);

  // Reset transient feedback when opening
  useEffect(() => {
    if (isOpen) {
      setExportedFileName(null);
      setShowJsonPreview(false);
    }
  }, [isOpen]);

  // Body scroll lock & Escape dismissal
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const hasAnySelected =
    sections.goals || sections.quizzes || sections.favorites || sections.zakat;

  const toggleSection = (key: keyof ExportSectionSelection) => {
    setExportedFileName(null);
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleRefreshCompilation = () => {
    setFullSummarySnapshot(
      compileUserStatisticsSnapshot(lang, {
        goals: true,
        quizzes: true,
        favorites: true,
        zakat: true,
      })
    );
    setCompiledPayload(compileUserStatisticsSnapshot(lang, sections));
    setExportedFileName(null);
  };

  const handleDownload = (targetFormat: ExportFormat) => {
    if (!hasAnySelected) return;
    const fresh = compileUserStatisticsSnapshot(lang, sections);
    setCompiledPayload(fresh);
    const fileName =
      targetFormat === 'json'
        ? exportStatisticsAsJson(fresh)
        : exportStatisticsAsPdf(fresh, lang);
    setExportedFileName(fileName);
  };

  const goalsData = fullSummarySnapshot?.dailyGoals;
  const quizData = fullSummarySnapshot?.quizPerformance;
  const favData = fullSummarySnapshot?.favorites;
  const zakatData = fullSummarySnapshot?.zakatCalculations;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/70 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-stats-title"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xl bg-white border border-[#E6DFD0] rounded-2xl shadow-2xl overflow-hidden my-auto ${
              isAr ? 'text-right' : 'text-left'
            }`}
          >
            {/* HEADER */}
            <div className="bg-ink text-white px-5 sm:px-6 py-5 border-b border-gold-main/20 flex items-start justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-gold-light/85">
                  {copy.kicker}
                </p>
                <h2
                  id="export-stats-title"
                  className="text-xl sm:text-2xl font-serif font-bold text-white tracking-tight flex items-center gap-2.5"
                >
                  <Download className="w-5 h-5 text-gold-main shrink-0" />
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

            {/* BODY */}
            <div className="px-5 sm:px-6 py-5 space-y-5 max-h-[68vh] overflow-y-auto">
              {/* Section 1: Data Selection Checklist */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-text-sec">
                    {copy.sectionsHeading}
                  </p>
                  <button
                    type="button"
                    onClick={handleRefreshCompilation}
                    className="text-[11px] font-semibold text-emerald-main hover:text-emerald-med inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{copy.recompileBtn}</span>
                  </button>
                </div>

                <div className="divide-y divide-[#E6DFD0] border border-[#E6DFD0] rounded-xl overflow-hidden bg-white">
                  {/* Daily Goals Row */}
                  <button
                    type="button"
                    onClick={() => toggleSection('goals')}
                    aria-pressed={sections.goals}
                    className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      sections.goals ? 'bg-[#FAF7F0]/75' : 'bg-white hover:bg-[#FAF7F0]/40'
                    } ${isAr ? 'text-right' : 'text-left'}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          sections.goals
                            ? 'bg-emerald-main border-emerald-main text-white'
                            : 'bg-white border-[#CFC5B2] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink flex items-center gap-1.5">
                          <Flame className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                          <span className="truncate">{copy.goalsTitle}</span>
                        </p>
                        {goalsData && (
                          <p className="text-xs font-mono tabular-nums text-text-sec mt-0.5">
                            {copy.goalsMeta(
                              goalsData.completionPct,
                              goalsData.completedToday,
                              goalsData.totalHabits,
                              goalsData.streakDays
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Quiz Performance Row */}
                  <button
                    type="button"
                    onClick={() => toggleSection('quizzes')}
                    aria-pressed={sections.quizzes}
                    className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      sections.quizzes ? 'bg-[#FAF7F0]/75' : 'bg-white hover:bg-[#FAF7F0]/40'
                    } ${isAr ? 'text-right' : 'text-left'}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          sections.quizzes
                            ? 'bg-emerald-main border-emerald-main text-white'
                            : 'bg-white border-[#CFC5B2] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink flex items-center gap-1.5">
                          <Trophy className="w-3.5 h-3.5 text-emerald-main shrink-0" />
                          <span className="truncate">{copy.quizzesTitle}</span>
                        </p>
                        {quizData && (
                          <p className="text-xs font-mono tabular-nums text-text-sec mt-0.5">
                            {copy.quizzesMeta(
                              quizData.totalAttempts,
                              quizData.averageAccuracy,
                              quizData.estimatedPoints
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Saved Favorites Row */}
                  <button
                    type="button"
                    onClick={() => toggleSection('favorites')}
                    aria-pressed={sections.favorites}
                    className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      sections.favorites ? 'bg-[#FAF7F0]/75' : 'bg-white hover:bg-[#FAF7F0]/40'
                    } ${isAr ? 'text-right' : 'text-left'}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          sections.favorites
                            ? 'bg-emerald-main border-emerald-main text-white'
                            : 'bg-white border-[#CFC5B2] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink flex items-center gap-1.5">
                          <Heart className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                          <span className="truncate">{copy.favoritesTitle}</span>
                        </p>
                        {favData && (
                          <p className="text-xs font-mono tabular-nums text-text-sec mt-0.5">
                            {copy.favoritesMeta(
                              favData.videosCount,
                              favData.ebooksCount,
                              favData.surahsCount
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Saved Zakat Calculations Row */}
                  <button
                    type="button"
                    onClick={() => toggleSection('zakat')}
                    aria-pressed={sections.zakat}
                    className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      sections.zakat ? 'bg-[#FAF7F0]/75' : 'bg-white hover:bg-[#FAF7F0]/40'
                    } ${isAr ? 'text-right' : 'text-left'}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          sections.zakat
                            ? 'bg-emerald-main border-emerald-main text-white'
                            : 'bg-white border-[#CFC5B2] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink flex items-center gap-1.5">
                          <Scale className="w-3.5 h-3.5 text-emerald-main shrink-0" />
                          <span className="truncate">{copy.zakatTitle}</span>
                        </p>
                        {zakatData && (
                          <p className="text-xs font-mono tabular-nums text-text-sec mt-0.5">
                            {copy.zakatMeta(
                              zakatData.totalSaved,
                              zakatData.paidCount,
                              zakatData.latestZakatDueFormatted
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                </div>

                {!hasAnySelected && (
                  <p className="text-xs text-red-urge font-medium">{copy.selectOneHint}</p>
                )}
              </div>

              {/* Section 2: Format Selection */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-text-sec">{copy.formatHeading}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormat('pdf')}
                    aria-pressed={format === 'pdf'}
                    className={`p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                      format === 'pdf'
                        ? 'border-emerald-main bg-emerald-main/6'
                        : 'border-[#E6DFD0] bg-white hover:border-gold-main/60'
                    } ${isAr ? 'text-right' : 'text-left'}`}
                  >
                    <FileText
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        format === 'pdf' ? 'text-emerald-main' : 'text-text-sec'
                      }`}
                    />
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-bold text-ink">{copy.pdfLabel}</p>
                      <p className="text-xs text-text-sec leading-relaxed">{copy.pdfDesc}</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormat('json')}
                    aria-pressed={format === 'json'}
                    className={`p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                      format === 'json'
                        ? 'border-emerald-main bg-emerald-main/6'
                        : 'border-[#E6DFD0] bg-white hover:border-gold-main/60'
                    } ${isAr ? 'text-right' : 'text-left'}`}
                  >
                    <FileJson
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        format === 'json' ? 'text-emerald-main' : 'text-text-sec'
                      }`}
                    />
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-bold text-ink">{copy.jsonLabel}</p>
                      <p className="text-xs text-text-sec leading-relaxed">{copy.jsonDesc}</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Section 3: Collapsible Live Compiled JSON Preview */}
              {compiledPayload && hasAnySelected && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowJsonPreview((prev) => !prev)}
                    className="text-xs font-semibold text-text-sec hover:text-ink inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Code2 className="w-3.5 h-3.5 text-gold-dark" />
                    <span>
                      {showJsonPreview ? copy.previewToggleHide : copy.previewToggleShow}
                    </span>
                  </button>

                  {showJsonPreview && (
                    <pre
                      dir="ltr"
                      className="max-h-48 overflow-auto rounded-xl bg-[#1A1209] text-stone-200 p-3.5 text-[11px] font-mono leading-relaxed border border-gold-main/20"
                    >
                      {JSON.stringify(compiledPayload, null, 2)}
                    </pre>
                  )}
                </div>
              )}

              {/* Success Confirmation */}
              {exportedFileName && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-xl bg-emerald-main/10 border border-emerald-main/25 px-4 py-3 flex items-center gap-2.5 text-xs font-semibold text-emerald-main"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">{copy.successLabel(exportedFileName)}</span>
                </div>
              )}
            </div>

            {/* FOOTER ACTIONS */}
            <div className="px-5 sm:px-6 py-4 bg-[#FAF7F0] border-t border-[#E6DFD0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[11px] text-text-sec leading-snug">
                {copy.localPrivacyNote}
              </p>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={!hasAnySelected}
                  onClick={() => handleDownload(format === 'pdf' ? 'json' : 'pdf')}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DFD0] bg-white hover:border-gold-main text-ink text-xs font-bold transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {format === 'pdf' ? 'JSON' : 'PDF'}
                </button>

                <button
                  type="button"
                  disabled={!hasAnySelected}
                  onClick={() => handleDownload(format)}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-main hover:bg-emerald-med text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>
                    {format === 'pdf' ? copy.downloadPdfBtn : copy.downloadJsonBtn}
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
