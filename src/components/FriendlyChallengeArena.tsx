import { useState, useEffect, useMemo, useRef, FormEvent } from 'react';
import { User } from 'firebase/auth';
import {
  Users,
  Copy,
  Check,
  Share2,
  Play,
  Flag,
  Crown,
  ArrowLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  LogIn,
  LogOut,
  Plus,
  DoorOpen,
  Clock,
  Trophy,
} from 'lucide-react';
import { Language, Quiz } from '../types';
import { translations } from '../data/translations';
import QuizProgressBar from './QuizProgressBar';
import { recordQuizAttempt } from '../lib/quiz-stats-storage';
import {
  QuizChallengeRoom,
  QuizChallengeParticipant,
  subscribeToChallengeAuth,
  signInForChallenge,
  signOutFromChallenge,
  createFriendlyChallenge,
  joinFriendlyChallenge,
  updateChallengeStatus,
  syncParticipantProgress,
  subscribeToChallengeRoom,
  subscribeToChallengeParticipants,
  subscribeToMyHostedChallenges,
  getChallengeQuizTitle,
  buildChallengeShareUrl,
  normalizeChallengeCode,
} from '../lib/friendly-challenge-service';

interface FriendlyChallengeArenaProps {
  lang: Language;
  quizList: Quiz[];
  initialChallengeCode?: string | null;
}

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    signInTitle: string;
    signInSubtitle: string;
    signInBtn: string;
    signInPendingInvite: string;
    signOutBtn: string;
    signedInAs: string;
    createHeading: string;
    createDesc: string;
    nicknameLabel: string;
    nicknamePlaceholder: string;
    chooseQuizLabel: string;
    createBtn: string;
    creatingBtn: string;
    joinHeading: string;
    joinDesc: string;
    codePlaceholder: string;
    joinBtn: string;
    joiningBtn: string;
    myChallengesHeading: string;
    noHostedYet: string;
    backToLobby: string;
    copyLinkBtn: string;
    copiedBtn: string;
    shareBtn: string;
    startChallengeBtn: string;
    finishChallengeBtn: string;
    waitingTitle: string;
    waitingHostSub: string;
    waitingGuestSub: string;
    inviteCodeLabel: string;
    liveScoreboardTitle: string;
    participantsSingular: string;
    participantsPlural: string;
    statusWaiting: string;
    statusActive: string;
    statusFinished: string;
    hostTag: string;
    youTag: string;
    doneTag: string;
    playingTag: string;
    readyTag: string;
    finishedTitle: string;
    finishedWaitingOthers: string;
    finishedAllDone: string;
    yourScoreLabel: string;
    yourRankLabel: string;
    accuracyLabel: string;
    newChallengeBtn: string;
    errorInvalidCode: string;
    errorNotFound: string;
    errorFinished: string;
    errorGeneric: string;
    errorSignIn: string;
    quizNotFound: string;
    shareMessagePrefix: string;
  }
> = {
  fr: {
    title: 'Défi Amical en Temps Réel',
    subtitle:
      'Créez un salon, partagez le lien ou le code à vos amis et suivez vos scores en direct grâce à Firestore.',
    signInTitle: 'Connectez-vous pour lancer ou rejoindre un Défi Amical',
    signInSubtitle:
      'Votre compte Google synchronise vos réponses et votre classement en temps réel avec vos amis.',
    signInBtn: 'Continuer avec Google',
    signInPendingInvite: 'Code d’invitation détecté',
    signOutBtn: 'Déconnexion',
    signedInAs: 'Connecté en tant que',
    createHeading: 'Créer un nouveau défi',
    createDesc: 'Choisissez un quiz et générez un lien d’invitation instantané.',
    nicknameLabel: 'Votre prénom ou pseudo',
    nicknamePlaceholder: 'ex. Aboubakar',
    chooseQuizLabel: 'Sélectionnez le quiz du défi',
    createBtn: 'Créer le salon de défi',
    creatingBtn: 'Création en cours…',
    joinHeading: 'Rejoindre un ami',
    joinDesc: 'Entrez le code partagé par votre ami pour entrer dans sa salle.',
    codePlaceholder: 'ex. DF-7K9P2M',
    joinBtn: 'Rejoindre le défi',
    joiningBtn: 'Connexion au salon…',
    myChallengesHeading: 'Mes défis récents',
    noHostedYet: 'Vous n’avez pas encore créé de défi amical.',
    backToLobby: 'Quitter le salon',
    copyLinkBtn: 'Copier le lien',
    copiedBtn: 'Lien copié',
    shareBtn: 'Partager',
    startChallengeBtn: 'Lancer le défi',
    finishChallengeBtn: 'Clôturer le défi',
    waitingTitle: 'Salle d’attente du défi',
    waitingHostSub:
      'Partagez le code ou le lien ci-dessous, puis cliquez sur « Lancer le défi » quand vos amis sont prêts.',
    waitingGuestSub:
      'Vous êtes bien inscrit ! Les questions apparaîtront automatiquement dès que l’hôte lancera la partie.',
    inviteCodeLabel: 'Code d’invitation',
    liveScoreboardTitle: 'Scores en direct',
    participantsSingular: 'participant',
    participantsPlural: 'participants',
    statusWaiting: 'En attente',
    statusActive: 'En cours',
    statusFinished: 'Terminé',
    hostTag: 'Hôte',
    youTag: 'Vous',
    doneTag: 'Terminé',
    playingTag: 'En cours',
    readyTag: 'Prêt',
    finishedTitle: 'Défi terminé !',
    finishedWaitingOthers:
      'Vos réponses sont enregistrées. Le classement à droite continue de se mettre à jour en temps réel.',
    finishedAllDone: 'Tous les participants ont terminé ce défi amical.',
    yourScoreLabel: 'Votre score',
    yourRankLabel: 'Position actuelle',
    accuracyLabel: 'Précision',
    newChallengeBtn: 'Créer un autre défi',
    errorInvalidCode: 'Code invalide. Vérifiez le format (ex. DF-7K9P2M).',
    errorNotFound: 'Aucun défi trouvé avec ce code.',
    errorFinished: 'Ce défi est déjà clôturé et n’accepte plus de nouveaux participants.',
    errorGeneric: 'Une erreur de synchronisation est survenue. Veuillez réessayer.',
    errorSignIn: 'La connexion Google a été annulée ou a échoué.',
    quizNotFound: 'Ce quiz n’est plus disponible dans le catalogue local.',
    shareMessagePrefix: 'Rejoins mon Défi Amical de Quiz Islamique ! Code :',
  },
  en: {
    title: 'Real-Time Friendly Challenge',
    subtitle:
      'Create a room, share the invite link or code with friends, and watch scores update live via Firestore.',
    signInTitle: 'Sign in to host or join a Friendly Challenge',
    signInSubtitle:
      'Google Sign-In keeps your answers and live room ranking synchronized securely in real time.',
    signInBtn: 'Continue with Google',
    signInPendingInvite: 'Invite code detected',
    signOutBtn: 'Sign out',
    signedInAs: 'Signed in as',
    createHeading: 'Create a new challenge',
    createDesc: 'Pick a quiz and generate a live invite link for your friends.',
    nicknameLabel: 'Your display name',
    nicknamePlaceholder: 'e.g. Bilal',
    chooseQuizLabel: 'Select the challenge quiz',
    createBtn: 'Create Challenge Room',
    creatingBtn: 'Creating room…',
    joinHeading: 'Join a friend',
    joinDesc: 'Enter the room code shared by your friend to join their quiz.',
    codePlaceholder: 'e.g. DF-7K9P2M',
    joinBtn: 'Join Challenge',
    joiningBtn: 'Joining room…',
    myChallengesHeading: 'My recent challenges',
    noHostedYet: 'You have not hosted a friendly challenge yet.',
    backToLobby: 'Leave room',
    copyLinkBtn: 'Copy link',
    copiedBtn: 'Link copied',
    shareBtn: 'Share',
    startChallengeBtn: 'Start Challenge',
    finishChallengeBtn: 'End Challenge',
    waitingTitle: 'Challenge Waiting Room',
    waitingHostSub:
      'Share the code or link below with friends, then click “Start Challenge” when everyone has joined.',
    waitingGuestSub:
      'You have joined the room! Questions will appear automatically as soon as the host starts.',
    inviteCodeLabel: 'Invite code',
    liveScoreboardTitle: 'Live Scoreboard',
    participantsSingular: 'participant',
    participantsPlural: 'participants',
    statusWaiting: 'Waiting',
    statusActive: 'Live',
    statusFinished: 'Finished',
    hostTag: 'Host',
    youTag: 'You',
    doneTag: 'Finished',
    playingTag: 'Playing',
    readyTag: 'Ready',
    finishedTitle: 'Challenge complete!',
    finishedWaitingOthers:
      'Your final score is locked in. Watch the live scoreboard update as your friends finish.',
    finishedAllDone: 'All participants have completed this friendly challenge.',
    yourScoreLabel: 'Your score',
    yourRankLabel: 'Current rank',
    accuracyLabel: 'Accuracy',
    newChallengeBtn: 'Host another challenge',
    errorInvalidCode: 'Invalid room code. Please check the format (e.g. DF-7K9P2M).',
    errorNotFound: 'No challenge room found for that code.',
    errorFinished: 'This challenge has already ended and is closed to new players.',
    errorGeneric: 'A sync error occurred. Please try again.',
    errorSignIn: 'Google Sign-In was cancelled or failed.',
    quizNotFound: 'This quiz is no longer available in the local catalog.',
    shareMessagePrefix: 'Join my Islamic Quiz Friendly Challenge! Code:',
  },
  ar: {
    title: 'التحدي الودي المباشر',
    subtitle:
      'أنشئ غرفة تحدٍ، شارك الرابط أو الرمز مع أصدقائك وتابع النتائج لحظة بلحظة عبر Firestore.',
    signInTitle: 'سجّل الدخول لإنشاء أو الانضمام إلى التحدي الودي',
    signInSubtitle:
      'تسجيل الدخول عبر Google يتيح مزامنة إجاباتك وترتيبك المباشر مع أصدقائك بأمان.',
    signInBtn: 'المتابعة عبر Google',
    signInPendingInvite: 'تم اكتشاف رمز دعوة',
    signOutBtn: 'تسجيل الخروج',
    signedInAs: 'مسجل باسم',
    createHeading: 'إنشاء تحدٍ جديد',
    createDesc: 'اختر مسابقة وأنشئ رابط دعوة فوري لأصدقائك.',
    nicknameLabel: 'الاسم الظاهر في الغرفة',
    nicknamePlaceholder: 'مثال: يوسف',
    chooseQuizLabel: 'اختر مسابقة التحدي',
    createBtn: 'إنشاء غرفة التحدي',
    creatingBtn: 'جاري الإنشاء…',
    joinHeading: 'انضم إلى صديق',
    joinDesc: 'أدخل رمز الغرفة الذي شاركه صديقك للانضمام فوراً.',
    codePlaceholder: 'مثال: DF-7K9P2M',
    joinBtn: 'انضمام للتحدي',
    joiningBtn: 'جاري الدخول…',
    myChallengesHeading: 'تحدياتي الأخيرة',
    noHostedYet: 'لم تقم بإنشاء أي تحدٍ ودي بعد.',
    backToLobby: 'مغادرة الغرفة',
    copyLinkBtn: 'نسخ الرابط',
    copiedBtn: 'تم النسخ',
    shareBtn: 'مشاركة',
    startChallengeBtn: 'ابدأ التحدي الآن',
    finishChallengeBtn: 'إنهاء التحدي',
    waitingTitle: 'غرفة انتظار التحدي',
    waitingHostSub:
      'شارك الرمز أو الرابط أدناه مع أصدقائك، ثم اضغط «ابدأ التحدي الآن» عند جاهزية الجميع.',
    waitingGuestSub:
      'لقد انضممت بنجاح! ستظهر الأسئلة تلقائياً فور بدء المضيف للتحدي.',
    inviteCodeLabel: 'رمز الدعوة',
    liveScoreboardTitle: 'النتائج المباشرة',
    participantsSingular: 'متسابق',
    participantsPlural: 'متسابقين',
    statusWaiting: 'قيد الانتظار',
    statusActive: 'جاري الآن',
    statusFinished: 'منتهٍ',
    hostTag: 'المضيف',
    youTag: 'أنت',
    doneTag: 'أنهى',
    playingTag: 'يلعب',
    readyTag: 'جاهز',
    finishedTitle: 'أحسنت! أنهيت التحدي',
    finishedWaitingOthers:
      'تم حفظ نتيجتك النهائية. تابع لوحة النتائج المباشرة بينما يكمل أصدقاؤك الإجابات.',
    finishedAllDone: 'أنهى جميع المشاركين هذا التحدي الودي.',
    yourScoreLabel: 'نتيجتك',
    yourRankLabel: 'ترتيبك الحالي',
    accuracyLabel: 'الدقة',
    newChallengeBtn: 'إنشاء تحدٍ جديد',
    errorInvalidCode: 'رمز غير صالح. تحقق من الصيغة (مثال: DF-7K9P2M).',
    errorNotFound: 'لم يتم العثور على غرفة بهذا الرمز.',
    errorFinished: 'هذا التحدي قد انتهى بالفعل ولا يقبل مشاركين جدد.',
    errorGeneric: 'حدث خطأ أثناء المزامنة. يرجى المحاولة مجدداً.',
    errorSignIn: 'تم إلغاء تسجيل الدخول عبر Google أو حدث خطأ.',
    quizNotFound: 'هذه المسابقة غير متوفرة حالياً.',
    shareMessagePrefix: 'انضم إليّ في التحدي الودي للمسابقة الإسلامية! الرمز:',
  },
};

export default function FriendlyChallengeArena({
  lang,
  quizList,
  initialChallengeCode,
}: FriendlyChallengeArenaProps) {
  const isAr = lang === 'ar';
  const copy = COPY[lang];
  const t = translations[lang];

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  // Lobby form state
  const [nickname, setNickname] = useState('');
  const [selectedQuizId, setSelectedQuizId] = useState<string>(() => quizList[0]?.id || '');
  const [joinCodeInput, setJoinCodeInput] = useState<string>(() =>
    initialChallengeCode ? normalizeChallengeCode(initialChallengeCode) : ''
  );
  const [hostedChallenges, setHostedChallenges] = useState<QuizChallengeRoom[]>([]);

  // Active room real-time state
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(null);
  const [room, setRoom] = useState<QuizChallengeRoom | null>(null);
  const [participants, setParticipants] = useState<QuizChallengeParticipant[]>([]);

  // Gameplay state inside active room
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOptIdx, setSelectedOptIdx] = useState<number | null>(null);
  const [hasValidated, setHasValidated] = useState(false);
  const [syncingAnswer, setSyncingAnswer] = useState(false);

  // UI feedback state
  const [busyAction, setBusyAction] = useState<'create' | 'join' | 'status' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const autoJoinAttemptedRef = useRef<string | null>(null);
  const statsRecordedRef = useRef<Set<string>>(new Set());

  // Keep default selected quiz valid
  useEffect(() => {
    if (!selectedQuizId && quizList.length > 0) {
      setSelectedQuizId(quizList[0].id);
    }
  }, [quizList, selectedQuizId]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = subscribeToChallengeAuth((firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser && !nickname) {
        setNickname(firebaseUser.displayName?.slice(0, 40) || '');
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to user's own hosted challenges in Lobby
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setHostedChallenges([]);
      return;
    }

    const unsub = subscribeToMyHostedChallenges(
      user.uid,
      (rooms) => setHostedChallenges(rooms),
      () => {
        // Non-blocking in lobby
      }
    );
    return () => unsub();
  }, [authReady, user]);

  // Auto-join if opened via share link #quiz?challenge=CODE once authenticated
  useEffect(() => {
    if (!initialChallengeCode) return;
    const normalized = normalizeChallengeCode(initialChallengeCode);
    setJoinCodeInput(normalized);

    if (!authReady || !user || !user.emailVerified) return;
    if (activeChallengeId === normalized || autoJoinAttemptedRef.current === normalized) return;

    autoJoinAttemptedRef.current = normalized;
    handleJoinRoomByCode(normalized);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialChallengeCode, authReady, user]);

  // Subscribe to active challenge room & live participants via Firestore onSnapshot
  useEffect(() => {
    if (!activeChallengeId || !authReady || !user || !user.emailVerified) {
      setRoom(null);
      setParticipants([]);
      return;
    }

    const unsubRoom = subscribeToChallengeRoom(
      activeChallengeId,
      (nextRoom) => {
        setRoom(nextRoom);
      },
      () => {
        setErrorMsg(copy.errorGeneric);
      }
    );

    const unsubParticipants = subscribeToChallengeParticipants(
      activeChallengeId,
      (list) => {
        setParticipants(list);
      },
      () => {
        setErrorMsg(copy.errorGeneric);
      }
    );

    return () => {
      unsubRoom();
      unsubParticipants();
    };
  }, [activeChallengeId, authReady, user, copy.errorGeneric]);

  const myParticipant = useMemo(
    () => (user ? participants.find((p) => p.participantId === user.uid) ?? null : null),
    [participants, user]
  );

  const myRank = useMemo(() => {
    if (!user) return null;
    const idx = participants.findIndex((p) => p.participantId === user.uid);
    return idx >= 0 ? idx + 1 : null;
  }, [participants, user]);

  const activeQuiz = useMemo(() => {
    if (!room) return null;
    return quizList.find((q) => q.id === room.quizId) ?? null;
  }, [room, quizList]);

  // Keep currentIdx synchronized with persisted answeredCount on initial load/reconnect
  useEffect(() => {
    if (!myParticipant || !activeQuiz) return;
    if (!hasValidated && currentIdx < myParticipant.answeredCount) {
      setCurrentIdx(Math.min(myParticipant.answeredCount, activeQuiz.questions.length - 1));
    }
  }, [myParticipant, activeQuiz, hasValidated, currentIdx]);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setAuthLoading(true);
    try {
      await signInForChallenge();
    } catch {
      setErrorMsg(copy.errorSignIn);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setActiveChallengeId(null);
    setRoom(null);
    setParticipants([]);
    await signOutFromChallenge();
  };

  const resetLocalQuestionState = () => {
    setCurrentIdx(0);
    setSelectedOptIdx(null);
    setHasValidated(false);
    setSyncingAnswer(false);
  };

  const handleCreateChallenge = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const quiz = quizList.find((q) => q.id === selectedQuizId) || quizList[0];
    if (!quiz) return;

    setErrorMsg(null);
    setBusyAction('create');
    try {
      const code = await createFriendlyChallenge(quiz, user, nickname);
      resetLocalQuestionState();
      setActiveChallengeId(code);
    } catch {
      setErrorMsg(copy.errorGeneric);
    } finally {
      setBusyAction(null);
    }
  };

  const handleJoinRoomByCode = async (rawCode: string) => {
    if (!user) return;
    setErrorMsg(null);
    setBusyAction('join');
    try {
      const { room: joinedRoom } = await joinFriendlyChallenge(rawCode, user, nickname);
      resetLocalQuestionState();
      setActiveChallengeId(joinedRoom.challengeId);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'INVALID_CODE') setErrorMsg(copy.errorInvalidCode);
      else if (code === 'ROOM_NOT_FOUND') setErrorMsg(copy.errorNotFound);
      else if (code === 'ROOM_FINISHED') setErrorMsg(copy.errorFinished);
      else setErrorMsg(copy.errorGeneric);
    } finally {
      setBusyAction(null);
    }
  };

  const handleJoinSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleJoinRoomByCode(joinCodeInput);
  };

  const handleHostTransition = async (nextStatus: 'active' | 'finished') => {
    if (!room) return;
    setErrorMsg(null);
    setBusyAction('status');
    try {
      await updateChallengeStatus(room.challengeId, nextStatus);
    } catch {
      setErrorMsg(copy.errorGeneric);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSelectOption = async (optIndex: number) => {
    if (
      hasValidated ||
      syncingAnswer ||
      !room ||
      !activeQuiz ||
      !user ||
      !myParticipant ||
      myParticipant.completed ||
      room.status !== 'active'
    ) {
      return;
    }

    const question = activeQuiz.questions[currentIdx];
    if (!question) return;

    setSelectedOptIdx(optIndex);
    setHasValidated(true);
    setSyncingAnswer(true);
    setErrorMsg(null);

    const isCorrect = optIndex === question.correctAnswerIndex;
    const nextScore = myParticipant.score + (isCorrect ? 1 : 0);
    const nextAnswered = Math.min(activeQuiz.questions.length, myParticipant.answeredCount + 1);
    const isFinalQuestion = nextAnswered >= activeQuiz.questions.length;

    try {
      await syncParticipantProgress(room.challengeId, user.uid, {
        score: nextScore,
        answeredCount: nextAnswered,
        completed: isFinalQuestion,
      });

      if (isFinalQuestion && !statsRecordedRef.current.has(room.challengeId)) {
        statsRecordedRef.current.add(room.challengeId);
        recordQuizAttempt({
          quizId: activeQuiz.id,
          quizTitle: activeQuiz.title,
          category: activeQuiz.category,
          mode: 'standard',
          correctAnswers: nextScore,
          totalQuestions: activeQuiz.questions.length,
          difficulty: activeQuiz.difficulty,
        });
      }
    } catch {
      setErrorMsg(copy.errorGeneric);
    } finally {
      setSyncingAnswer(false);
    }
  };

  const handleNextQuestion = () => {
    if (!activeQuiz) return;
    setSelectedOptIdx(null);
    setHasValidated(false);
    if (currentIdx < activeQuiz.questions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    }
  };

  const handleCopyInviteLink = async (challengeId: string) => {
    const url = buildChallengeShareUrl(challengeId);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleCopyCode = async (challengeId: string) => {
    try {
      await navigator.clipboard.writeText(challengeId);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleNativeShare = async (challengeRoom: QuizChallengeRoom) => {
    const url = buildChallengeShareUrl(challengeRoom.challengeId);
    const title = getChallengeQuizTitle(challengeRoom, lang);
    const text = `${copy.shareMessagePrefix} ${challengeRoom.challengeId} — ${title}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: copy.title, text, url });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    await handleCopyInviteLink(challengeRoom.challengeId);
  };

  const getStatusLabel = (status: QuizChallengeRoom['status']) => {
    if (status === 'active') return copy.statusActive;
    if (status === 'finished') return copy.statusFinished;
    return copy.statusWaiting;
  };

  // 1. LOADING AUTH GATE
  if (!authReady) {
    return (
      <div className="bg-white border border-[#E6DFD0] rounded-2xl p-12 text-center text-sm text-text-sec">
        <Clock className="w-5 h-5 mx-auto mb-2 text-gold-dark animate-spin" />
        <span>…</span>
      </div>
    );
  }

  // 2. SIGN-IN REQUIRED VIEW
  if (!user || !user.emailVerified) {
    return (
      <div dir={isAr ? 'rtl' : 'ltr'} className="max-w-xl mx-auto font-sans">
        <div className="bg-white border border-[#E6DFD0] rounded-2xl p-7 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-cream-main border border-[#E6DFD0] flex items-center justify-center mx-auto text-emerald-main">
            <Users className="w-6 h-6" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-ink">{copy.signInTitle}</h2>
            <p className="text-sm text-text-sec leading-relaxed max-w-md mx-auto">
              {copy.signInSubtitle}
            </p>
          </div>

          {joinCodeInput && (
            <div className="py-3 px-4 rounded-xl bg-cream-main border border-[#E6DFD0] inline-flex items-center gap-2 text-xs text-ink">
              <span className="text-text-sec">{copy.signInPendingInvite}:</span>
              <span className="font-mono font-bold tabular-nums tracking-wider text-emerald-main">
                {joinCodeInput}
              </span>
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-red-urge font-medium">{errorMsg}</p>
          )}

          <div className="pt-1">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authLoading}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-ink hover:opacity-95 text-gold-light text-sm font-semibold inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              <span>{copy.signInBtn}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. ACTIVE REAL-TIME CHALLENGE ROOM VIEW
  if (activeChallengeId && room) {
    const isHost = room.hostUid === user.uid;
    const roomQuizTitle = getChallengeQuizTitle(room, lang);
    const currentQuestion = activeQuiz?.questions?.[currentIdx];
    const allParticipantsFinished =
      participants.length > 0 && participants.every((p) => p.completed);
    const isPlayerDone = Boolean(myParticipant?.completed) || room.status === 'finished';

    return (
      <div className="space-y-6 font-sans" dir={isAr ? 'rtl' : 'ltr'}>
        {/* TOP ROOM BAR */}
        <div className="bg-white border border-[#E6DFD0] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setActiveChallengeId(null);
                setRoom(null);
                setParticipants([]);
                resetLocalQuestionState();
              }}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-[#E6DFD0] hover:border-gold-main text-xs font-semibold text-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
              <span>{copy.backToLobby}</span>
            </button>

            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-serif font-bold text-ink truncate">
                {roomQuizTitle}
              </h2>
              <p className="text-xs text-text-sec font-mono tabular-nums mt-0.5">
                {room.challengeId}
                {' · '}
                <span className="font-sans font-medium text-emerald-main">
                  {getStatusLabel(room.status)}
                </span>
                {' · '}
                {participants.length}{' '}
                <span className="font-sans">
                  {participants.length === 1
                    ? copy.participantsSingular
                    : copy.participantsPlural}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopyInviteLink(room.challengeId)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-cream-main hover:bg-cream-sec border border-[#E6DFD0] text-xs font-semibold text-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-emerald-main" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-text-sec" />
              )}
              <span>{copiedLink ? copy.copiedBtn : copy.copyLinkBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => handleNativeShare(room)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-cream-main hover:bg-cream-sec border border-[#E6DFD0] text-xs font-semibold text-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-emerald-main" />
              <span>{copy.shareBtn}</span>
            </button>

            {isHost && room.status === 'waiting' && (
              <button
                type="button"
                disabled={busyAction === 'status'}
                onClick={() => handleHostTransition('active')}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-main hover:bg-emerald-med text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{copy.startChallengeBtn}</span>
              </button>
            )}

            {isHost && room.status === 'active' && (
              <button
                type="button"
                disabled={busyAction === 'status'}
                onClick={() => handleHostTransition('finished')}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-ink hover:opacity-90 text-gold-light text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{copy.finishChallengeBtn}</span>
              </button>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="px-4 py-3 rounded-xl bg-red-urge/8 border border-red-urge/25 text-xs text-red-urge font-medium">
            {errorMsg}
          </div>
        )}

        {/* 2-COLUMN LIVE ARENA */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* MAIN GAMEPLAY / WAITING / RESULTS COLUMN */}
          <div className="lg:col-span-8">
            {room.status === 'waiting' ? (
              <div className="bg-white border border-[#E6DFD0] rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="space-y-1.5">
                  <h3 className="text-xl sm:text-2xl font-serif font-bold text-ink">
                    {copy.waitingTitle}
                  </h3>
                  <p className="text-sm text-text-sec leading-relaxed">
                    {isHost ? copy.waitingHostSub : copy.waitingGuestSub}
                  </p>
                </div>

                {/* Big Copyable Invite Code Block */}
                <div className="p-5 rounded-xl bg-ink text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-white/65">{copy.inviteCodeLabel}</p>
                    <p className="text-3xl font-mono font-bold tabular-nums tracking-widest text-gold-light mt-1">
                      {room.challengeId}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyCode(room.challengeId)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedCode ? (
                        <Check className="w-3.5 h-3.5 text-emerald-300" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{room.challengeId}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNativeShare(room)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-gold-main hover:bg-gold-light text-ink text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{copy.shareBtn}</span>
                    </button>
                  </div>
                </div>

                {isHost && (
                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={busyAction === 'status'}
                      onClick={() => handleHostTransition('active')}
                      className="min-h-[46px] px-6 py-3 rounded-xl bg-emerald-main hover:bg-emerald-med text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>{copy.startChallengeBtn}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : !activeQuiz ? (
              <div className="bg-white border border-[#E6DFD0] rounded-2xl p-8 text-center text-sm text-text-sec">
                {copy.quizNotFound}
              </div>
            ) : isPlayerDone ? (
              <div className="bg-white border border-[#E6DFD0] rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-main/10 text-emerald-main flex items-center justify-center shrink-0">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-2xl font-serif font-bold text-ink">
                      {copy.finishedTitle}
                    </h3>
                    <p className="text-sm text-text-sec leading-relaxed">
                      {allParticipantsFinished || room.status === 'finished'
                        ? copy.finishedAllDone
                        : copy.finishedWaitingOthers}
                    </p>
                  </div>
                </div>

                {/* Summary Metrics Strip */}
                <div className="grid grid-cols-3 divide-x divide-[#EDE7DA] border border-[#EDE7DA] rounded-xl overflow-hidden">
                  <div className="p-4">
                    <p className="text-xs text-text-sec">{copy.yourScoreLabel}</p>
                    <p className="text-2xl font-mono font-bold tabular-nums text-emerald-main mt-1">
                      {myParticipant?.score ?? 0}/{room.totalQuestions}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-text-sec">{copy.accuracyLabel}</p>
                    <p className="text-2xl font-mono font-bold tabular-nums text-ink mt-1">
                      {room.totalQuestions > 0
                        ? Math.round(((myParticipant?.score ?? 0) / room.totalQuestions) * 100)
                        : 0}
                      %
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-text-sec">{copy.yourRankLabel}</p>
                    <p className="text-2xl font-mono font-bold tabular-nums text-gold-dark mt-1">
                      {myRank ? `#${myRank}` : '—'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveChallengeId(null);
                      setRoom(null);
                      setParticipants([]);
                      resetLocalQuestionState();
                    }}
                    className="min-h-[42px] px-5 py-2.5 rounded-xl bg-ink text-gold-light text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    {copy.newChallengeBtn}
                  </button>
                </div>
              </div>
            ) : (
              /* LIVE QUESTION INTERFACE */
              <div className="bg-white border border-[#E6DFD0] rounded-2xl p-6 sm:p-8 space-y-6">
                <QuizProgressBar
                  currentIdx={currentIdx}
                  totalQuestions={activeQuiz.questions.length}
                  hasValidated={hasValidated}
                  lang={lang}
                />

                {currentQuestion && (
                  <div className="bg-cream-main/40 p-5 rounded-xl border border-[#EDE7DA]">
                    <h3 className="text-base sm:text-lg font-serif font-bold text-ink leading-relaxed">
                      {currentQuestion.question[lang] || currentQuestion.question.fr}
                    </h3>
                  </div>
                )}

                {currentQuestion && (
                  <div className="grid grid-cols-1 gap-3">
                    {(currentQuestion.options[lang] || currentQuestion.options.fr).map(
                      (opt, oIdx) => {
                        const isSelected = selectedOptIdx === oIdx;
                        const isCorrect = oIdx === currentQuestion.correctAnswerIndex;

                        let layoutStyle =
                          'bg-white border-[#E6DFD0] text-ink hover:border-gold-main';
                        let markerBg = 'bg-cream-main text-text-sec';

                        if (hasValidated) {
                          if (isCorrect) {
                            layoutStyle =
                              'bg-emerald-main/10 border-emerald-med text-emerald-main font-bold';
                            markerBg = 'bg-emerald-main text-white';
                          } else if (isSelected) {
                            layoutStyle =
                              'bg-red-urge/10 border-red-urge text-red-urge';
                            markerBg = 'bg-red-urge text-white';
                          } else {
                            layoutStyle =
                              'bg-white border-[#F0EAE0] opacity-55 text-text-sec';
                          }
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => handleSelectOption(oIdx)}
                            disabled={hasValidated || syncingAnswer}
                            className={`w-full min-h-[52px] p-4 rounded-xl border transition-colors flex items-center justify-between gap-4 cursor-pointer disabled:cursor-default ${
                              isAr ? 'text-right flex-row-reverse' : 'text-left'
                            } text-xs sm:text-sm ${layoutStyle}`}
                          >
                            <span
                              className={`w-6 h-6 rounded-lg text-[11px] font-bold font-mono flex items-center justify-center shrink-0 ${markerBg}`}
                            >
                              {String.fromCharCode(65 + oIdx)}
                            </span>
                            <span className="flex-grow">{opt}</span>
                            {hasValidated && isCorrect && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-main shrink-0" />
                            )}
                            {hasValidated && !isCorrect && isSelected && (
                              <AlertCircle className="w-4 h-4 text-red-urge shrink-0" />
                            )}
                          </button>
                        );
                      }
                    )}
                  </div>
                )}

                {hasValidated && currentQuestion && (
                  <div className="bg-cream-main/50 border border-[#E6DFD0] p-5 rounded-xl space-y-3">
                    <div className="flex items-center gap-2 text-xs font-serif font-bold text-gold-dark">
                      <BookOpen className="w-4 h-4" />
                      <span>{t.quizExplanation}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-text-sec leading-relaxed">
                      {currentQuestion.explanation[lang] || currentQuestion.explanation.fr}
                    </p>
                    {currentIdx < activeQuiz.questions.length - 1 && (
                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={handleNextQuestion}
                          className="min-h-[40px] px-5 py-2 bg-emerald-main hover:bg-emerald-med text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>{t.quizNext}</span>
                          <ChevronRight className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: REAL-TIME FIRESTORE SCOREBOARD */}
          <aside className="lg:col-span-4 bg-white border border-[#E6DFD0] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDE7DA] flex items-center justify-between gap-2">
              <h3 className="text-base font-serif font-bold text-ink">
                {copy.liveScoreboardTitle}
              </h3>
              <span className="text-xs font-mono tabular-nums text-text-sec">
                {participants.length}{' '}
                <span className="font-sans">
                  {participants.length === 1
                    ? copy.participantsSingular
                    : copy.participantsPlural}
                </span>
              </span>
            </div>

            <ul className="divide-y divide-[#F2ECE0]">
              {participants.map((p, idx) => {
                const isMe = p.participantId === user.uid;
                const progressPct =
                  p.totalQuestions > 0
                    ? Math.round((p.answeredCount / p.totalQuestions) * 100)
                    : 0;
                const isLeader = idx === 0 && p.score > 0;

                return (
                  <li
                    key={p.participantId}
                    className={`px-5 py-3.5 space-y-2 ${
                      isMe ? 'bg-emerald-main/[0.05]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 text-xs font-mono font-bold tabular-nums text-text-sec shrink-0 flex items-center gap-1">
                          {isLeader ? (
                            <Crown className="w-3.5 h-3.5 text-gold-main" />
                          ) : (
                            `#${idx + 1}`
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            {p.displayName}
                            {isMe && (
                              <span className="text-xs font-medium text-emerald-main ms-1.5">
                                ({copy.youTag})
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-text-sec">
                            {p.isHost ? `${copy.hostTag} · ` : ''}
                            {p.completed
                              ? copy.doneTag
                              : p.answeredCount > 0
                                ? copy.playingTag
                                : copy.readyTag}
                            {' · '}
                            <span className="font-mono tabular-nums">
                              {p.answeredCount}/{p.totalQuestions}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="text-right font-mono font-bold tabular-nums text-sm text-ink shrink-0">
                        {p.score}
                        <span className="text-xs font-normal text-text-sec">
                          /{p.totalQuestions}
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="h-1.5 w-full rounded-full bg-cream-sec overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          p.completed ? 'bg-emerald-main' : 'bg-gold-main'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
      </div>
    );
  }

  // 4. LOBBY VIEW (CREATE OR JOIN CHALLENGE)
  return (
    <div className="space-y-6 font-sans" dir={isAr ? 'rtl' : 'ltr'}>
      {/* LOBBY HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-3 border-b border-[#E6DFD0]">
        <div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-ink tracking-tight">
            {copy.title}
          </h2>
          <p className="text-xs sm:text-sm text-text-sec mt-1">{copy.subtitle}</p>
        </div>

        <div className="flex items-center gap-3 text-xs text-text-sec shrink-0">
          <span>
            {copy.signedInAs}{' '}
            <strong className="text-ink font-semibold">
              {user.displayName || nickname || copy.youTag}
            </strong>
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E6DFD0] hover:border-ink/30 text-text-sec hover:text-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{copy.signOutBtn}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="px-4 py-3 rounded-xl bg-red-urge/8 border border-red-urge/25 text-xs text-red-urge font-medium">
          {errorMsg}
        </div>
      )}

      {/* 2-COLUMN LOBBY GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* LEFT: CREATE A CHALLENGE */}
        <form
          onSubmit={handleCreateChallenge}
          className="lg:col-span-7 bg-white border border-[#E6DFD0] rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6"
        >
          <div className="space-y-5">
            <div>
              <h3 className="text-lg font-serif font-bold text-ink">{copy.createHeading}</h3>
              <p className="text-xs sm:text-sm text-text-sec mt-0.5">{copy.createDesc}</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-text-sec mb-1.5">
                {copy.nicknameLabel}
              </label>
              <input
                type="text"
                maxLength={40}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={copy.nicknamePlaceholder}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-cream-main/50 border border-[#E0D8C8] text-sm text-ink placeholder:text-text-sec/60 focus:outline-none focus:border-emerald-main"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-text-sec">
                {copy.chooseQuizLabel}
              </label>
              <div className="divide-y divide-[#F0EAE0] border border-[#E6DFD0] rounded-xl overflow-hidden">
                {quizList.map((quiz) => {
                  const selected = quiz.id === selectedQuizId;
                  return (
                    <button
                      key={quiz.id}
                      type="button"
                      onClick={() => setSelectedQuizId(quiz.id)}
                      className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isAr ? 'text-right' : 'text-left'
                      } ${
                        selected
                          ? 'bg-emerald-main/[0.06] text-ink'
                          : 'bg-white hover:bg-cream-main/40 text-ink'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{quiz.title[lang]}</p>
                        <p className="text-xs text-text-sec mt-0.5 font-mono tabular-nums">
                          {quiz.questions.length} Q ·{' '}
                          <span className="font-sans capitalize">{quiz.category}</span>
                        </p>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                          selected
                            ? 'border-emerald-main bg-emerald-main text-white'
                            : 'border-[#CFC5B2]'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={busyAction === 'create' || quizList.length === 0}
            className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-emerald-main hover:bg-emerald-med text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{busyAction === 'create' ? copy.creatingBtn : copy.createBtn}</span>
          </button>
        </form>

        {/* RIGHT: JOIN BY CODE + MY RECENT HOSTED CHALLENGES */}
        <div className="lg:col-span-5 bg-white border border-[#E6DFD0] rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          {/* Join Form */}
          <form onSubmit={handleJoinSubmit} className="space-y-4">
            <div>
              <h3 className="text-lg font-serif font-bold text-ink">{copy.joinHeading}</h3>
              <p className="text-xs sm:text-sm text-text-sec mt-0.5">{copy.joinDesc}</p>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                required
                maxLength={32}
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(normalizeChallengeCode(e.target.value))}
                placeholder={copy.codePlaceholder}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-cream-main/50 border border-[#E0D8C8] text-sm font-mono font-bold tracking-wider uppercase text-ink placeholder:text-text-sec/60 placeholder:font-sans placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:border-emerald-main"
              />
              <button
                type="submit"
                disabled={busyAction === 'join' || !joinCodeInput.trim()}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-ink hover:opacity-95 text-gold-light text-sm font-semibold inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer disabled:opacity-50"
              >
                <DoorOpen className="w-4 h-4" />
                <span>{busyAction === 'join' ? copy.joiningBtn : copy.joinBtn}</span>
              </button>
            </div>
          </form>

          {/* My Hosted Challenges */}
          <div className="pt-5 border-t border-[#EDE7DA] space-y-3 flex-1">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-text-sec">
              {copy.myChallengesHeading}
            </h4>

            {hostedChallenges.length === 0 ? (
              <p className="text-xs text-text-sec leading-relaxed">{copy.noHostedYet}</p>
            ) : (
              <ul className="divide-y divide-[#F2ECE0]">
                {hostedChallenges.map((item) => (
                  <li key={item.challengeId} className="py-2.5">
                    <button
                      type="button"
                      onClick={() => handleJoinRoomByCode(item.challengeId)}
                      className={`w-full flex items-center justify-between gap-3 group cursor-pointer ${
                        isAr ? 'text-right' : 'text-left'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink group-hover:text-emerald-main truncate transition-colors">
                          {getChallengeQuizTitle(item, lang)}
                        </p>
                        <p className="text-xs text-text-sec font-mono tabular-nums mt-0.5">
                          {item.challengeId} ·{' '}
                          <span className="font-sans">{getStatusLabel(item.status)}</span>
                        </p>
                      </div>
                      <ChevronRight
                        className={`w-4 h-4 text-text-sec group-hover:text-emerald-main shrink-0 ${
                          isAr ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
