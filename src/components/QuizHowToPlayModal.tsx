import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  Copy,
  HelpCircle,
  Play,
  Share2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { Language } from '../types';

interface QuizHowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  onJumpToMode?: (mode: 'standard' | 'challenge') => void;
}

const TOTAL_STEPS = 4;

interface StepCopy {
  shortLabel: string;
  heading: string;
  lead: string;
}

const COPY: Record<
  Language,
  {
    kicker: string;
    modalTitle: string;
    closeAria: string;
    prev: string;
    next: string;
    done: string;
    keyboardHint: string;
    steps: [StepCopy, StepCopy, StepCopy, StepCopy];
    step1: {
      bullets: [string, string, string];
      previewLabel: string;
      sampleQuestion: string;
      sampleOptions: [string, string, string];
      sampleExplanationTitle: string;
      sampleExplanationBody: string;
    };
    step2: {
      tableHeading: string;
      rows: Array<{ label: string; detail: string; points: string }>;
      exampleLabel: string;
      exampleFormula: string;
      exampleTotal: string;
      statsNoteTitle: string;
      statsNoteBody: string;
      leaderboardNoteTitle: string;
      leaderboardNoteBody: string;
    };
    step3: {
      loopSteps: Array<{ title: string; body: string }>;
      codePreviewLabel: string;
      codePreviewSub: string;
      syncNote: string;
    };
    step4: {
      tipsHeading: string;
      tips: Array<{ title: string; body: string }>;
      ctaStandard: string;
      ctaChallenge: string;
    };
  }
> = {
  en: {
    kicker: 'QUIZ GUIDE',
    modalTitle: 'How to Play',
    closeAria: 'Close tutorial',
    prev: 'Previous',
    next: 'Next',
    done: 'Got it',
    keyboardHint: 'Arrow keys to navigate · Esc to close',
    steps: [
      {
        shortLabel: 'Answer',
        heading: 'Pick a quiz and answer step by step',
        lead: 'Browse General & Family quizzes or Kids Academy, then select one of four choices for each question.',
      },
      {
        shortLabel: 'Points',
        heading: 'Earn points and track your progress',
        lead: 'Every completed quiz scores your accuracy and updates your personal statistics and leaderboard rank.',
      },
      {
        shortLabel: 'Challenge',
        heading: 'Play a real-time Friendly Challenge',
        lead: 'Invite friends or family to answer the same quiz together with instant live score syncing.',
      },
      {
        shortLabel: 'Ready',
        heading: 'You are ready to begin',
        lead: 'Jump straight into a solo quiz to sharpen your knowledge or host a live room with friends.',
      },
    ],
    step1: {
      bullets: [
        'Filter quizzes by category (Pillars of Islam, Prophets & Sira) or open Kids Academy.',
        'Tap one option from A to D to lock in your answer and see immediate feedback.',
        'Read the Tafsir or Hadith explanation below the choices, then click Next to continue.',
      ],
      previewLabel: 'EXAMPLE QUESTION VIEW',
      sampleQuestion: 'How many foundational Pillars of Islam are there?',
      sampleOptions: ['Three pillars', 'Five pillars', 'Seven pillars'],
      sampleExplanationTitle: 'Explanation',
      sampleExplanationBody:
        'Islam is built upon five pillars: Shahada, Salat, Zakat, Sawm in Ramadan, and Hajj for those who are able.',
    },
    step2: {
      tableHeading: 'SCORING BREAKDOWN',
      rows: [
        {
          label: 'Correct answer',
          detail: 'Awarded for every right response',
          points: '+100 pts',
        },
        {
          label: 'Completed quiz',
          detail: 'Awarded when you reach the results screen',
          points: '+25 pts',
        },
        {
          label: 'Perfect score bonus',
          detail: '100% accuracy across all questions',
          points: '+150 pts',
        },
      ],
      exampleLabel: 'Example: 5/5 perfect quiz',
      exampleFormula: '500 + 25 + 150',
      exampleTotal: '675 pts',
      statsNoteTitle: 'Quiz Statistics',
      statsNoteBody: 'Review your accuracy trends and correct answers over time.',
      leaderboardNoteTitle: 'Global Leaderboard',
      leaderboardNoteBody: 'Watch your points climb and customize your display name.',
    },
    step3: {
      loopSteps: [
        {
          title: 'Create a challenge room',
          body: 'Open the Friendly Challenge tab, sign in with Google, and choose the quiz you want to play.',
        },
        {
          title: 'Share your invite code or link',
          body: 'Send the generated DF-XXXXXX room code or copy the direct invite link so friends land straight in your lobby.',
        },
        {
          title: 'Start and compete live',
          body: 'Once everyone joins, the host presses Start Challenge. Every answer updates the live scoreboard in real time.',
        },
      ],
      codePreviewLabel: 'SAMPLE ROOM CODE',
      codePreviewSub: 'Share via code or #quiz?challenge=DF-7K9P2M link',
      syncNote: 'Scores sync automatically as each participant answers.',
    },
    step4: {
      tipsHeading: 'HELPFUL TIPS',
      tips: [
        {
          title: 'Switch languages anytime',
          body: 'Use the top navigation bar to read questions and explanations in English, French, or Arabic.',
        },
        {
          title: 'Personalize your leaderboard profile',
          body: 'Set your preferred display name and city inside the Global Leaderboard tab.',
        },
        {
          title: 'Reopen this guide mid-quiz',
          body: 'Need a reminder? You can open How to Play from the quiz header at any moment without losing your game.',
        },
      ],
      ctaStandard: 'Start a Quiz',
      ctaChallenge: 'Open Friendly Challenge',
    },
  },
  fr: {
    kicker: 'GUIDE DU QUIZ',
    modalTitle: 'Comment jouer',
    closeAria: 'Fermer le tutoriel',
    prev: 'Précédent',
    next: 'Suivant',
    done: 'Compris',
    keyboardHint: 'Flèches pour naviguer · Échap pour fermer',
    steps: [
      {
        shortLabel: 'Répondre',
        heading: 'Choisissez un quiz et répondez pas à pas',
        lead: 'Parcourez les quiz Général & Famille ou l’Espace Enfants, puis sélectionnez l’une des quatre réponses.',
      },
      {
        shortLabel: 'Points',
        heading: 'Gagnez des points et suivez vos progrès',
        lead: 'Chaque quiz terminé calcule votre score et met à jour vos statistiques et votre rang au classement.',
      },
      {
        shortLabel: 'Défi Amical',
        heading: 'Lancez un Défi Amical en temps réel',
        lead: 'Invitez vos proches à répondre au même quiz ensemble avec synchronisation instantanée des scores.',
      },
      {
        shortLabel: 'Prêt',
        heading: 'Vous êtes prêt à commencer',
        lead: 'Démarrez directement un quiz en solo ou ouvrez un salon de Défi Amical avec vos amis.',
      },
    ],
    step1: {
      bullets: [
        'Filtrez par thème (Piliers de l’Islam, Sira & Prophètes) ou ouvrez l’Espace Enfants.',
        'Cliquez sur une proposition de A à D pour valider et voir instantanément si votre réponse est correcte.',
        'Lisez l’explication (Tafsir ou Hadith) sous les choix, puis cliquez sur Suivant.',
      ],
      previewLabel: 'APERÇU D’UNE QUESTION',
      sampleQuestion: 'Combien y a-t-il de piliers fondamentaux en Islam ?',
      sampleOptions: ['Trois piliers', 'Cinq piliers', 'Sept piliers'],
      sampleExplanationTitle: 'Explication',
      sampleExplanationBody:
        'L’Islam repose sur cinq piliers : la Shahada, la Salat, la Zakat, le jeûne du Ramadan et le Hajj pour qui en a la capacité.',
    },
    step2: {
      tableHeading: 'BARÈME DES POINTS',
      rows: [
        {
          label: 'Bonne réponse',
          detail: 'Attribués pour chaque réponse exacte',
          points: '+100 pts',
        },
        {
          label: 'Quiz terminé',
          detail: 'Bonus dès que vous arrivez à l’écran final',
          points: '+25 pts',
        },
        {
          label: 'Bonus score parfait',
          detail: '100 % de bonnes réponses sur tout le quiz',
          points: '+150 pts',
        },
      ],
      exampleLabel: 'Exemple : quiz parfait 5/5',
      exampleFormula: '500 + 25 + 150',
      exampleTotal: '675 pts',
      statsNoteTitle: 'Statistiques',
      statsNoteBody: 'Visualisez votre progression et vos bonnes réponses dans le temps.',
      leaderboardNoteTitle: 'Classement Global',
      leaderboardNoteBody: 'Suivez votre rang et personnalisez votre pseudonyme.',
    },
    step3: {
      loopSteps: [
        {
          title: 'Créez un salon de défi',
          body: 'Ouvrez l’onglet Défi Amical, connectez-vous avec Google et sélectionnez le quiz de votre choix.',
        },
        {
          title: 'Partagez le code ou le lien d’invitation',
          body: 'Envoyez le code généré (DF-XXXXXX) ou copiez le lien direct pour que vos amis rejoignent le salon.',
        },
        {
          title: 'Lancez la partie en direct',
          body: 'Une fois les joueurs réunis, l’hôte clique sur Lancer le défi. Les scores se mettent à jour en temps réel.',
        },
      ],
      codePreviewLabel: 'EXEMPLE DE CODE SALON',
      codePreviewSub: 'Partage par code ou lien #quiz?challenge=DF-7K9P2M',
      syncNote: 'Les scores se synchronisent instantanément à chaque question.',
    },
    step4: {
      tipsHeading: 'CONSEILS UTILES',
      tips: [
        {
          title: 'Changez de langue à tout moment',
          body: 'Utilisez la barre supérieure pour basculer entre le français, l’anglais et l’arabe.',
        },
        {
          title: 'Personnalisez votre profil du classement',
          body: 'Modifiez votre pseudonyme et votre ville directement dans l’onglet Classement Global.',
        },
        {
          title: 'Consultez ce guide pendant une partie',
          body: 'Le bouton Comment jouer reste accessible en haut de l’écran sans interrompre votre quiz.',
        },
      ],
      ctaStandard: 'Commencer un quiz',
      ctaChallenge: 'Ouvrir le Défi Amical',
    },
  },
  ar: {
    kicker: 'دليل المسابقة',
    modalTitle: 'كيف تلعب',
    closeAria: 'إغلاق الدليل',
    prev: 'السابق',
    next: 'التالي',
    done: 'حسناً',
    keyboardHint: 'الأسهم للتنقل · Esc للإغلاق',
    steps: [
      {
        shortLabel: 'الإجابة',
        heading: 'اختر مسابقة وأجب خطوة بخطوة',
        lead: 'تصفّح المسابقات العامة للعائلة أو واحة الأطفال، ثم اختر إجابة واحدة من بين أربعة خيارات.',
      },
      {
        shortLabel: 'النقاط',
        heading: 'اجمع النقاط وتابع تقدمك',
        lead: 'كل اختبار مكتمل يحتسب نقاطك ويحدّث إحصائياتك وترتيبك في لوحة المتصدرين تلقائياً.',
      },
      {
        shortLabel: 'التحدي',
        heading: 'العب تحدي الأصدقاء مباشرة',
        lead: 'ادعُ أصدقاءك أو عائلتك للإجابة عن نفس المسابقة معاً مع مزامنة فورية للنتائج.',
      },
      {
        shortLabel: 'جاهز',
        heading: 'أنت جاهز للبدء الآن',
        lead: 'ابدأ مسابقة فردية لتعزيز معرفتك أو أنشئ غرفة تحدٍ مباشر مع أصدقائك.',
      },
    ],
    step1: {
      bullets: [
        'اختر القسم المناسب (أركان الإسلام، سير الأنبياء والسيرة) أو افتح واحة الأطفال.',
        'اضغط على أحد الخيارات من A إلى D لتثبيت إجابتك ومعرفة النتيجة فوراً.',
        'اقرأ الشرح والتوضيح أسفل الخيارات ثم اضغط على التالي للانتقال للسؤال القادم.',
      ],
      previewLabel: 'نموذج عرض السؤال',
      sampleQuestion: 'كم عدد أركان الإسلام الأساسية؟',
      sampleOptions: ['ثلاثة أركان', 'خمسة أركان', 'سبعة أركان'],
      sampleExplanationTitle: 'التوضيح',
      sampleExplanationBody:
        'بُني الإسلام على خمسة أركان: الشهادتان، وإقام الصلاة، وإيتاء الزكاة، وصوم رمضان، وحج البيت لمن استطاع إليه سبيلاً.',
    },
    step2: {
      tableHeading: 'نظام احتساب النقاط',
      rows: [
        {
          label: 'إجابة صحيحة',
          detail: 'تُمنح مقابل كل سؤال تجيب عليه بشكل صحيح',
          points: '+100 نقطة',
        },
        {
          label: 'إكمال المسابقة',
          detail: 'تُمنح عند إتمام جميع أسئلة الاختبار',
          points: '+25 نقطة',
        },
        {
          label: 'مكافأة العلامة الكاملة',
          detail: 'عند تحقيق دقة 100% في جميع الأسئلة',
          points: '+150 نقطة',
        },
      ],
      exampleLabel: 'مثال: اختبار كامل 5/5',
      exampleFormula: '500 + 25 + 150',
      exampleTotal: '675 نقطة',
      statsNoteTitle: 'إحصائياتي',
      statsNoteBody: 'تابع تطور دقتك وعدد إجاباتك الصحيحة عبر الرسوم البيانية.',
      leaderboardNoteTitle: 'لوحة المتصدرين',
      leaderboardNoteBody: 'شاهد تقدمك في الترتيب وخصّص اسمك المعروض.',
    },
    step3: {
      loopSteps: [
        {
          title: 'أنشئ غرفة التحدي',
          body: 'افتح تبويب تحدي الأصدقاء، وسجّل الدخول بحساب Google، ثم اختر المسابقة المطلوبة.',
        },
        {
          title: 'شارك رمز الغرفة أو رابط الدعوة',
          body: 'أرسل الرمز المُنشأ (DF-XXXXXX) أو انسخ الرابط المباشر لينضم أصدقاؤك فوراً.',
        },
        {
          title: 'ابدأ وتنافس في الوقت الفعلي',
          body: 'عند انضمام الجميع يضغط المنشئ على بدء التحدي، وتتحدث النتائج للجميع لحظياً.',
        },
      ],
      codePreviewLabel: 'مثال لرمز الغرفة',
      codePreviewSub: 'شارك الرمز أو الرابط #quiz?challenge=DF-7K9P2M',
      syncNote: 'تتم مزامنة النقاط تلقائياً مع كل إجابة.',
    },
    step4: {
      tipsHeading: 'نصائح سريعة',
      tips: [
        {
          title: 'بدّل اللغة في أي وقت',
          body: 'يمكنك التبديل بين العربية والفرنسية والإنجليزية من الشريط العلوي.',
        },
        {
          title: 'خصّص ملفك في لوحة المتصدرين',
          body: 'اختر اسمك ومدينتك المفضلة من داخل تبويب لوحة المتصدرين.',
        },
        {
          title: 'أعد فتح الدليل أثناء اللعب',
          body: 'يبقى زر كيف تلعب متاحاً في أعلى المسابقة دون فقدان تقدمك الحالي.',
        },
      ],
      ctaStandard: 'ابدأ مسابقة الآن',
      ctaChallenge: 'افتح تحدي الأصدقاء',
    },
  },
};

export default function QuizHowToPlayModal({
  isOpen,
  onClose,
  lang,
  onJumpToMode,
}: QuizHowToPlayModalProps) {
  const [step, setStep] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const isAr = lang === 'ar';
  const copy = COPY[lang];

  // Reset to Step 1 every time the modal opens
  useEffect(() => {
    if (isOpen) {
      setStep(0);
    }
  }, [isOpen]);

  // Body scroll lock & keyboard navigation (Escape, Left/Right arrows)
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move focus inside dialog for accessibility
    const focusTimer = window.setTimeout(() => {
      dialogRef.current?.focus();
    }, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setStep((prev) => (isAr ? Math.max(0, prev - 1) : Math.min(TOTAL_STEPS - 1, prev + 1)));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setStep((prev) => (isAr ? Math.min(TOTAL_STEPS - 1, prev + 1) : Math.max(0, prev - 1)));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isAr, onClose]);

  const activeStepCopy = copy.steps[step];
  const isFirstStep = step === 0;
  const isLastStep = step === TOTAL_STEPS - 1;

  const handlePrev = () => setStep((prev) => Math.max(0, prev - 1));
  const handleNext = () => {
    if (isLastStep) {
      onClose();
    } else {
      setStep((prev) => Math.min(TOTAL_STEPS - 1, prev + 1));
    }
  };

  const handleJump = (mode: 'standard' | 'challenge') => {
    if (onJumpToMode) {
      onJumpToMode(mode);
    } else {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="how-to-play-title"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl bg-white border border-[#E6DFD0] rounded-2xl shadow-2xl overflow-hidden outline-none my-auto ${
              isAr ? 'text-right' : 'text-left'
            }`}
          >
            {/* EDITORIAL DARK HEADER */}
            <div className="bg-ink text-white px-5 sm:px-7 py-5 border-b border-gold-main/20 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-mono tabular-nums uppercase tracking-[0.14em] text-gold-light/90">
                  {copy.kicker} · 0{step + 1} / 0{TOTAL_STEPS}
                </p>
                <h2
                  id="how-to-play-title"
                  className="text-xl sm:text-2xl font-serif font-bold text-white tracking-tight flex items-center gap-2.5"
                >
                  <HelpCircle className="w-5 h-5 text-gold-main shrink-0" />
                  <span>{copy.modalTitle}</span>
                </h2>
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

            {/* CLICKABLE STEP NAVIGATION STRIP */}
            <nav
              aria-label={copy.kicker}
              className="bg-[#FAF7F0] border-b border-[#E6DFD0] px-4 sm:px-7"
            >
              <ol className="grid grid-cols-4 gap-1 sm:gap-2">
                {copy.steps.map((s, idx) => {
                  const isActive = idx === step;
                  const isCompleted = idx < step;
                  return (
                    <li key={s.shortLabel}>
                      <button
                        type="button"
                        onClick={() => setStep(idx)}
                        aria-current={isActive ? 'step' : undefined}
                        className={`w-full min-h-[44px] py-2.5 px-1 sm:px-2 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 border-b-2 transition-colors cursor-pointer ${
                          isActive
                            ? 'border-emerald-main text-ink font-bold'
                            : isCompleted
                              ? 'border-gold-main/60 text-ink/80 hover:text-ink font-medium'
                              : 'border-transparent text-text-sec hover:text-ink font-medium'
                        }`}
                      >
                        <span
                          className={`text-[11px] font-mono tabular-nums ${
                            isActive
                              ? 'text-emerald-main font-bold'
                              : isCompleted
                                ? 'text-gold-dark font-semibold'
                                : 'text-text-sec'
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <span className="text-[11px] sm:text-xs truncate max-w-full">
                          {s.shortLabel}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            {/* STEP BODY */}
            <div className="px-5 sm:px-7 py-6 max-h-[65vh] overflow-y-auto">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-5"
                >
                  {/* Step heading & lead */}
                  <div className="space-y-1.5">
                    <h3 className="text-lg sm:text-xl font-serif font-bold text-ink tracking-tight">
                      {activeStepCopy.heading}
                    </h3>
                    <p className="text-sm text-text-sec leading-relaxed">
                      {activeStepCopy.lead}
                    </p>
                  </div>

                  {/* STEP 1: ANSWER QUESTIONS & LEARN */}
                  {step === 0 && (
                    <div className="space-y-5">
                      <ul className="space-y-2.5">
                        {copy.step1.bullets.map((bullet, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 text-sm text-ink leading-relaxed"
                          >
                            <span className="font-mono tabular-nums text-xs font-bold text-emerald-main mt-0.5 shrink-0">
                              0{idx + 1}
                            </span>
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>

                      {/* Miniature UI preview of an answered quiz question */}
                      <div className="rounded-xl border border-[#E6DFD0] bg-[#FAF7F0] p-4 space-y-3">
                        <p className="text-[11px] font-mono uppercase tracking-wider text-text-sec">
                          {copy.step1.previewLabel}
                        </p>
                        <p className="text-sm font-serif font-bold text-ink">
                          {copy.step1.sampleQuestion}
                        </p>

                        <div className="space-y-2">
                          {copy.step1.sampleOptions.map((opt, idx) => {
                            const isCorrect = idx === 1;
                            const letter = String.fromCharCode(65 + idx);
                            return (
                              <div
                                key={letter}
                                className={`px-3 py-2 rounded-lg border text-xs sm:text-sm flex items-center justify-between gap-3 ${
                                  isCorrect
                                    ? 'bg-emerald-main/10 border-emerald-med text-emerald-main font-bold'
                                    : 'bg-white border-[#E6DFD0]/80 text-text-sec opacity-75'
                                }`}
                              >
                                <span className="flex items-center gap-2.5">
                                  <span
                                    className={`w-6 h-6 rounded-md font-mono text-[11px] font-bold flex items-center justify-center shrink-0 ${
                                      isCorrect
                                        ? 'bg-emerald-main text-white'
                                        : 'bg-[#FAF7F0] text-text-sec border border-[#E6DFD0]'
                                    }`}
                                  >
                                    {letter}
                                  </span>
                                  <span>{opt}</span>
                                </span>
                                {isCorrect && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-main shrink-0" />
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <div className="pt-2 border-t border-[#E6DFD0] flex items-start gap-2.5 text-xs text-text-sec leading-relaxed">
                          <BookOpen className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-ink">
                              {copy.step1.sampleExplanationTitle}:{' '}
                            </span>
                            <span>{copy.step1.sampleExplanationBody}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: EARN POINTS & TRACK PROGRESS */}
                  {step === 1 && (
                    <div className="space-y-5">
                      {/* Crisp hairline scoring breakdown */}
                      <div className="rounded-xl border border-[#E6DFD0] overflow-hidden bg-white">
                        <div className="px-4 py-2.5 bg-[#FAF7F0] border-b border-[#E6DFD0]">
                          <p className="text-[11px] font-mono uppercase tracking-wider text-text-sec">
                            {copy.step2.tableHeading}
                          </p>
                        </div>

                        <div className="divide-y divide-[#E6DFD0]">
                          {copy.step2.rows.map((row) => (
                            <div
                              key={row.label}
                              className="px-4 py-3 flex items-center justify-between gap-4"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-ink">{row.label}</p>
                                <p className="text-xs text-text-sec">{row.detail}</p>
                              </div>
                              <span className="font-mono tabular-nums text-sm sm:text-base font-bold text-emerald-main whitespace-nowrap shrink-0">
                                {row.points}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="px-4 py-3 bg-[#FAF7F0] border-t border-[#E6DFD0] flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                          <span className="font-semibold text-ink">
                            {copy.step2.exampleLabel}
                          </span>
                          <span className="font-mono tabular-nums text-text-sec">
                            {copy.step2.exampleFormula} ={' '}
                            <strong className="text-gold-dark font-bold">
                              {copy.step2.exampleTotal}
                            </strong>
                          </span>
                        </div>
                      </div>

                      {/* Where points & scores appear */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-xl border border-[#E6DFD0] bg-[#FAF7F0]/60 p-4 flex items-start gap-3">
                          <BarChart3 className="w-5 h-5 text-emerald-main shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <p className="text-sm font-bold text-ink">
                              {copy.step2.statsNoteTitle}
                            </p>
                            <p className="text-xs text-text-sec leading-relaxed">
                              {copy.step2.statsNoteBody}
                            </p>
                          </div>
                        </div>

                        <div className="rounded-xl border border-[#E6DFD0] bg-[#FAF7F0]/60 p-4 flex items-start gap-3">
                          <Trophy className="w-5 h-5 text-gold-dark shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <p className="text-sm font-bold text-ink">
                              {copy.step2.leaderboardNoteTitle}
                            </p>
                            <p className="text-xs text-text-sec leading-relaxed">
                              {copy.step2.leaderboardNoteBody}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: FRIENDLY CHALLENGE */}
                  {step === 2 && (
                    <div className="space-y-5">
                      <ol className="divide-y divide-[#E6DFD0] border border-[#E6DFD0] rounded-xl overflow-hidden bg-white">
                        {copy.step3.loopSteps.map((item, idx) => (
                          <li
                            key={item.title}
                            className="p-4 flex items-start gap-3.5"
                          >
                            <span className="w-7 h-7 rounded-lg bg-emerald-main/10 text-emerald-main font-mono tabular-nums text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                              0{idx + 1}
                            </span>
                            <div className="space-y-1">
                              <p className="text-sm font-bold text-ink">{item.title}</p>
                              <p className="text-xs sm:text-sm text-text-sec leading-relaxed">
                                {item.body}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ol>

                      {/* Sample Room Code Schematic */}
                      <div className="rounded-xl border border-[#E6DFD0] bg-ink text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <p className="text-[11px] font-mono uppercase tracking-wider text-gold-light/85 flex items-center gap-1.5">
                            <Share2 className="w-3.5 h-3.5" />
                            <span>{copy.step3.codePreviewLabel}</span>
                          </p>
                          <p className="text-xs text-white/75">{copy.step3.codePreviewSub}</p>
                        </div>

                        <div
                          dir="ltr"
                          className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-white/10 border border-gold-main/35 self-start sm:self-center shrink-0"
                        >
                          <span className="font-mono tabular-nums text-base font-bold tracking-[0.16em] text-gold-light">
                            DF-7K9P2M
                          </span>
                          <Copy className="w-4 h-4 text-white/70" />
                        </div>
                      </div>

                      <p className="text-xs text-text-sec flex items-center gap-2">
                        <Users className="w-4 h-4 text-emerald-main shrink-0" />
                        <span>{copy.step3.syncNote}</span>
                      </p>
                    </div>
                  )}

                  {/* STEP 4: READY TO PLAY */}
                  {step === 3 && (
                    <div className="space-y-5">
                      <div className="rounded-xl border border-[#E6DFD0] bg-[#FAF7F0] p-4 space-y-3">
                        <p className="text-[11px] font-mono uppercase tracking-wider text-text-sec flex items-center gap-1.5">
                          <Compass className="w-3.5 h-3.5 text-gold-dark" />
                          <span>{copy.step4.tipsHeading}</span>
                        </p>

                        <div className="divide-y divide-[#E6DFD0]">
                          {copy.step4.tips.map((tip) => (
                            <div key={tip.title} className="py-2.5 first:pt-0 last:pb-0">
                              <p className="text-sm font-bold text-ink">{tip.title}</p>
                              <p className="text-xs sm:text-sm text-text-sec leading-relaxed mt-0.5">
                                {tip.body}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Quick Launch Actions */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => handleJump('standard')}
                          className="min-h-[48px] px-5 py-3 rounded-xl bg-emerald-main hover:bg-emerald-med text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Play className="w-4 h-4 shrink-0" />
                          <span>{copy.step4.ctaStandard}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleJump('challenge')}
                          className="min-h-[48px] px-5 py-3 rounded-xl bg-ink hover:opacity-90 text-gold-light font-bold text-sm flex items-center justify-center gap-2 transition-opacity cursor-pointer"
                        >
                          <Users className="w-4 h-4 shrink-0" />
                          <span>{copy.step4.ctaChallenge}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* FOOTER CONTROLS */}
            <div className="px-5 sm:px-7 py-4 bg-[#FAF7F0] border-t border-[#E6DFD0] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handlePrev}
                disabled={isFirstStep}
                className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors ${
                  isFirstStep
                    ? 'border-transparent text-text-sec/40 cursor-not-allowed'
                    : 'border-[#E6DFD0] bg-white hover:border-gold-main/60 text-ink cursor-pointer'
                }`}
              >
                {isAr ? (
                  <ArrowRight className="w-4 h-4 shrink-0" />
                ) : (
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                )}
                <span>{copy.prev}</span>
              </button>

              <span className="hidden sm:inline text-[11px] font-mono text-text-sec">
                {copy.keyboardHint}
              </span>

              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-gold-main hover:bg-gold-light text-ink font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>{isLastStep ? copy.done : copy.next}</span>
                {!isLastStep &&
                  (isAr ? (
                    <ArrowLeft className="w-4 h-4 shrink-0" />
                  ) : (
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  ))}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
