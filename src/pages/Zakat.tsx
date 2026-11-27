import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calculator,
  Coins,
  Scale,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RotateCcw,
  Copy,
  Check,
  Info,
  ShieldCheck,
  HeartHandshake,
  Save,
  Download,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { Language, Route } from '../types';
import ExportStatsModal from '../components/ExportStatsModal';
import {
  ZakatCurrency,
  NisabStandard,
  GoldKarat,
  ZakatCalculationRecord,
  CURRENCY_SYMBOLS,
  DEFAULT_BULLION_PRICES,
  ZAKAT_STATS_STORAGE_KEY,
  ZAKAT_STATS_UPDATED_EVENT,
  computeZakatAssessment,
  formatZakatAmount,
  loadZakatCalculations,
  saveZakatCalculation,
  toggleZakatCalculationPaid,
  deleteZakatCalculation,
  clearZakatCalculations,
  computeZakatStatsSummary,
} from '../lib/zakat-stats-storage';

interface ZakatProps {
  lang: Language;
  onNavigate?: (route: Route, params?: any) => void;
}

const CURRENCIES: ZakatCurrency[] = ['EUR', 'USD', 'GBP', 'CAD', 'XOF'];
const KARATS: GoldKarat[] = [24, 21, 18];

export default function Zakat({ lang, onNavigate }: ZakatProps) {
  const isAr = lang === 'ar';
  const locale = lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR';

  // Currency & Nisab settings
  const [currency, setCurrency] = useState<ZakatCurrency>('EUR');
  const [nisabStandard, setNisabStandard] = useState<NisabStandard>('silver');
  const [goldPrice, setGoldPrice] = useState<number>(DEFAULT_BULLION_PRICES.EUR.goldPerGram);
  const [silverPrice, setSilverPrice] = useState<number>(DEFAULT_BULLION_PRICES.EUR.silverPerGram);
  const [hawlMet, setHawlMet] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  // Asset inputs
  const [savings, setSavings] = useState<number | ''>('');
  const [goldValue, setGoldValue] = useState<number | ''>('');
  const [goldGrams, setGoldGrams] = useState<number | ''>('');
  const [goldKarat, setGoldKarat] = useState<GoldKarat>(24);
  const [businessStocks, setBusinessStocks] = useState<number | ''>('');
  const [investments, setInvestments] = useState<number | ''>('');
  const [receivables, setReceivables] = useState<number | ''>('');

  // Liability inputs
  const [immediateDebts, setImmediateDebts] = useState<number | ''>('');
  const [monthlyBills, setMonthlyBills] = useState<number | ''>('');
  const [commercialDebts, setCommercialDebts] = useState<number | ''>('');

  // Statistics saving & export state
  const [recordLabel, setRecordLabel] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [savedRecords, setSavedRecords] = useState<ZakatCalculationRecord[]>(() =>
    loadZakatCalculations()
  );
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const currencySymbol = CURRENCY_SYMBOLS[currency];

  // Cross-tab & same-tab sync for saved Zakat statistics
  useEffect(() => {
    const sync = () => setSavedRecords(loadZakatCalculations());
    const handleStorage = (event: StorageEvent) => {
      if (event.key === ZAKAT_STATS_STORAGE_KEY || event.key === null) {
        sync();
      }
    };
    window.addEventListener(ZAKAT_STATS_UPDATED_EVENT, sync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(ZAKAT_STATS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const handleCurrencyChange = (nextCurrency: ZakatCurrency) => {
    setCurrency(nextCurrency);
    setGoldPrice(DEFAULT_BULLION_PRICES[nextCurrency].goldPerGram);
    setSilverPrice(DEFAULT_BULLION_PRICES[nextCurrency].silverPerGram);
  };

  // Live automatic assessment
  const assessmentInput = useMemo(
    () => ({
      currency,
      nisabStandard,
      goldPricePerGram: Number(goldPrice) || 0,
      silverPricePerGram: Number(silverPrice) || 0,
      hawlMet,
      assets: {
        savings: Number(savings) || 0,
        goldValue: Number(goldValue) || 0,
        goldGrams: Number(goldGrams) || 0,
        goldKarat,
        businessStocks: Number(businessStocks) || 0,
        investments: Number(investments) || 0,
        receivables: Number(receivables) || 0,
      },
      liabilities: {
        immediateDebts: Number(immediateDebts) || 0,
        monthlyBills: Number(monthlyBills) || 0,
        commercialDebts: Number(commercialDebts) || 0,
      },
    }),
    [
      currency,
      nisabStandard,
      goldPrice,
      silverPrice,
      hawlMet,
      savings,
      goldValue,
      goldGrams,
      goldKarat,
      businessStocks,
      investments,
      receivables,
      immediateDebts,
      monthlyBills,
      commercialDebts,
    ]
  );

  const assessment = useMemo(
    () => computeZakatAssessment(assessmentInput),
    [assessmentInput]
  );

  const historySummary = useMemo(
    () => computeZakatStatsSummary(savedRecords),
    [savedRecords]
  );

  const handleLoadDemo = () => {
    setCurrency('EUR');
    setGoldPrice(DEFAULT_BULLION_PRICES.EUR.goldPerGram);
    setSilverPrice(DEFAULT_BULLION_PRICES.EUR.silverPerGram);
    setNisabStandard('silver');
    setSavings(7500);
    setGoldValue(600);
    setGoldGrams(20);
    setGoldKarat(21);
    setBusinessStocks(1400);
    setInvestments(2200);
    setReceivables(500);
    setImmediateDebts(800);
    setMonthlyBills(600);
    setCommercialDebts(0);
    setHawlMet(true);
    setSavedFeedback(false);
  };

  const handleReset = () => {
    setSavings('');
    setGoldValue('');
    setGoldGrams('');
    setGoldKarat(24);
    setBusinessStocks('');
    setInvestments('');
    setReceivables('');
    setImmediateDebts('');
    setMonthlyBills('');
    setCommercialDebts('');
    setRecordLabel('');
    setSavedFeedback(false);
  };

  const handleSaveToStats = () => {
    if (assessment.totalAssets <= 0) return;
    const defaultLabel =
      lang === 'ar'
        ? `حساب ${new Date().getFullYear()}`
        : lang === 'en'
          ? `Zakat ${new Date().getFullYear()}`
          : `Bilan Zakat ${new Date().getFullYear()}`;
    saveZakatCalculation(assessmentInput, recordLabel.trim() || defaultLabel);
    setRecordLabel('');
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 3500);
  };

  const handleLoadSavedRecord = (rec: ZakatCalculationRecord) => {
    setCurrency(rec.currency);
    setNisabStandard(rec.nisabStandard);
    setGoldPrice(rec.goldPricePerGram);
    setSilverPrice(rec.silverPricePerGram);
    setHawlMet(rec.hawlMet);
    setSavings(rec.assets.savings || '');
    setGoldValue(rec.assets.goldValue || '');
    setGoldGrams(rec.assets.goldGrams || '');
    setGoldKarat(rec.assets.goldKarat);
    setBusinessStocks(rec.assets.businessStocks || '');
    setInvestments(rec.assets.investments || '');
    setReceivables(rec.assets.receivables || '');
    setImmediateDebts(rec.liabilities.immediateDebts || '');
    setMonthlyBills(rec.liabilities.monthlyBills || '');
    setCommercialDebts(rec.liabilities.commercialDebts || '');
    setRecordLabel(rec.label);
    setSavedFeedback(false);
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  const handleCopySummary = () => {
    const text = `
=== ${lang === 'ar' ? 'تقرير حساب زكاة المال' : lang === 'en' ? 'Zakat al-Maal Calculation Summary' : 'Bilan de Calcul de la Zakat al-Maal'} ===
- ${lang === 'ar' ? 'إجمالي الأصول' : lang === 'en' ? 'Total Assets' : 'Total des actifs'} : ${formatZakatAmount(assessment.totalAssets, currency, locale, false)}
- ${lang === 'ar' ? 'إجمالي الديون' : lang === 'en' ? 'Deductible Liabilities' : 'Dettes déductibles'} : ${formatZakatAmount(assessment.totalLiabilities, currency, locale, false)}
- ${lang === 'ar' ? 'الوعاء الزكوي الصافي' : lang === 'en' ? 'Net Zakatable Wealth' : 'Patrimoine net'} : ${formatZakatAmount(assessment.netWealth, currency, locale, false)}
- ${lang === 'ar' ? 'عتبة النصاب' : lang === 'en' ? 'Nisab Threshold' : 'Seuil du Nissab'} (${nisabStandard === 'gold' ? 'Or 85g' : 'Argent 595g'}) : ${formatZakatAmount(assessment.nisabValue, currency, locale, false)}
- ${lang === 'ar' ? 'شرط الحول' : lang === 'en' ? 'Hawl Requirement' : 'Condition du Hawl'} : ${hawlMet ? (lang === 'ar' ? 'مستوفى' : lang === 'en' ? 'Met' : 'Atteint') : (lang === 'ar' ? 'غير مستوفى' : lang === 'en' ? 'Not met' : 'Non atteint')}
- ${lang === 'ar' ? 'مقدار الزكاة الواجبة (2.5%)' : lang === 'en' ? 'Zakat Due (2.5%)' : 'Zakat à verser (2,5%)'} : ${formatZakatAmount(assessment.zakatDue, currency, locale)}
    `.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 3000);
  };

  const parseNonNegative = (raw: string): number | '' => {
    if (raw === '') return '';
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return '';
    return Math.max(0, parsed);
  };

  const formatRecordDate = (iso: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));

  const faqs = [
    {
      q: {
        fr: "Qu'est-ce que le Nissab et comment le calculer ?",
        en: 'What is the Nisab and how is it calculated?',
        ar: 'ما هو النصاب وكيف يتم حسابه؟',
      },
      a: {
        fr: "Le Nissab est le seuil minimal de patrimoine qu'un musulman doit posséder pour être soumis à l'obligation de la Zakat. La Sunnah a fixé ce seuil à 85 grammes d'or fin (24 carats) ou 595 grammes d'argent pur. De nombreux juristes contemporains recommandent d'utiliser le seuil de l'argent pour les devises actuelles, car cela bénéficie plus largement aux nécessiteux.",
        en: 'Nisab is the minimum threshold of wealth a Muslim must possess to become eligible to pay Zakat. The Sunnah sets this at 85 grams of pure gold (24k) or 595 grams of pure silver. Many contemporary scholars recommend the silver standard for cash and currencies to maximize aid for the poor and needy.',
        ar: 'النصاب هو الحد الأدنى من المال الذي إذا ملكه المسلم وجبت عليه الزكاة. وقد حُدد في السنة النبوية بـ 85 غراماً من الذهب الخالص أو 595 غراماً من الفضة النقية. ويفضل الكثير من العلماء المعاصرين اعتماد نصاب الفضة في الأوراق النقدية رعاية لمصلحة الفقراء والمساكين.',
      },
    },
    {
      q: {
        fr: "Qu'est-ce que la condition du Hawl (l'année lunaire) ?",
        en: 'What is the Hawl requirement (lunar year)?',
        ar: 'ما هو شرط الحول (السنة القمرية)؟',
      },
      a: {
        fr: "Le Hawl correspond à l'écoulement d'une année lunaire complète (environ 354 jours hégiriens) durant laquelle votre patrimoine est resté au-dessus du seuil du Nissab. Si votre solde est passé sous le Nissab au cours de l'année, le décompte du Hawl repart dès que vous réatteignez le Nissab.",
        en: 'Hawl refers to the passing of one complete Islamic lunar year (approx. 354 days) while holding wealth equal to or exceeding the Nisab. If your wealth dips below the Nisab during this period, the cycle resets once you reach it again.',
        ar: 'الحول هو مرور عام هجري كامل (حوالي 354 يوماً) على امتلاك النصاب دون أن ينقص عنه. فإذا نقص المال عن النصاب أثناء العام انقطع الحول ويبدأ حول جديد عند اكتماله مرة أخرى.',
      },
    },
    {
      q: {
        fr: 'Comment calculer la Zakat sur l’or et les stocks commerciaux ?',
        en: 'How is Zakat calculated on gold and commercial inventory?',
        ar: 'كيف تُحسب الزكاة على الذهب وعروض التجارة؟',
      },
      a: {
        fr: "L'or d'épargne (lingots, pièces, bijoux thésaurisés) est évalué selon sa teneur en or pur (24k = 100%, 21k = 87,5%, 18k = 75%) multipliée par le cours du gramme. Les stocks commerciaux destinés à la revente sont évalués à leur valeur marchande au jour du calcul, puis ajoutés à l'épargne pour appliquer le taux de 2,5 %.",
        en: 'Investment gold (bullion, coins, stored jewelry) is valued by its pure gold weight (24k = 100%, 21k = 87.5%, 18k = 75%) times the current price per gram. Commercial inventory held for resale is assessed at current market value on your Zakat date and combined with savings at the 2.5% rate.',
        ar: 'يُقوّم الذهب المدخر بحسب نقائه (عيار 24 بنسبة 100%، عيار 21 بنسبة 87.5%، عيار 18 بنسبة 75%) مضروباً في سعر الغرام، وتُقوّم البضائع المعدة للبيع بقيمتها السوقية الحالية يوم وجوب الزكاة وتُضم إلى السيولة لإخراج 2.5%.',
      },
    },
    {
      q: {
        fr: 'Quelles sont les dettes déductibles du calcul ?',
        en: 'Which liabilities and debts are deductible?',
        ar: 'ما هي الديون التي تُخصم من وعاء الزكاة؟',
      },
      a: {
        fr: 'Seules les dettes exigibles à court terme (dettes échues, factures en souffrance, loyer du mois, échéance immédiate de crédit) sont déductibles. Les emprunts à long terme (comme un crédit immobilier sur 15 ou 20 ans) ne se déduisent pas dans leur totalité.',
        en: 'Only short-term debts due immediately or within the current period are deductible (overdue bills, upcoming installment, current rent). Long-term liabilities such as a 20-year mortgage are not deducted in full.',
        ar: 'تُخصم فقط الديون الحالة وقصيرة الأجل الواجبة السداد حالاً أو خلال الفترة الحالية (كالفواتير المتأخرة وإيجار الشهر وقسط الدين القريب). أما الديون طويلة الأجل فلا يُخصم منها إلا القسط الحال.',
      },
    },
    {
      q: {
        fr: 'À qui doit être versée la Zakat al-Maal ?',
        en: 'Who are the rightful recipients of Zakat?',
        ar: 'لمن تُصرف زكاة المال وفق القرآن الكريم؟',
      },
      a: {
        fr: "Allah le Très-Haut a défini les 8 catégories éligibles dans la Sourate At-Tawbah (verset 60) : les pauvres (Al-Fuqara), les nécessiteux (Al-Masakin), les collecteurs mandatés, les cœurs à rallier, l'affranchissement des captifs, les personnes lourdement endettées, dans le sentier d'Allah, et le voyageur indigent.",
        en: 'Allah clearly specified the 8 categories in Surah At-Tawbah (9:60): the poor (al-Fuqara), the needy (al-Masakin), Zakat administrators, those whose hearts are to be reconciled, freeing captives, those burdened with debt, in the cause of Allah, and the stranded wayfarer.',
        ar: 'حدد الله تعالى مصارف الزكاة الثمانية في سورة التوبة (الآية 60): الفقراء والمساكين والعاملين عليها والمؤلفة قلوبهم وفي الرقاب والغارمين وفي سبيل الله وابن السبيل.',
      },
    },
  ];

  const remainingToNisab = Math.max(0, assessment.nisabValue - assessment.netWealth);

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={`islamic-pattern min-h-screen pb-20 ${isAr ? 'text-right' : 'text-left'}`}
    >
      {/* HERO HEADER */}
      <section className="bg-ink text-white py-12 sm:py-16 border-b border-gold-main/20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <p className="text-xs font-medium text-gold-light tracking-wide">
            {lang === 'ar'
              ? 'الركن الثالث من أركان الإسلام · حساب دقيق وفق النصاب والحول'
              : lang === 'en'
                ? 'Third Pillar of Islam · Automatic Nisab & Hawl Calculation'
                : '3ème Pilier de l’Islam · Calcul automatique selon le Nissab et le Hawl'}
          </p>

          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-white tracking-tight text-balance">
            {lang === 'ar'
              ? 'حاسبة زكاة المال الشرعية'
              : lang === 'en'
                ? 'Interactive Zakat al-Maal Calculator'
                : 'Calculateur de Zakat al-Maal'}
          </h1>

          <p
            className="font-amiri text-gold-light text-lg sm:text-xl select-none max-w-xl mx-auto"
            dir="rtl"
          >
            « خُذْ مِنْ أَمْوَالِهِمْ صَدَقَةً تُطَهِّرُهُمْ وَتُزَكِّيهِم بِهَا »
          </p>

          <p className="text-sm text-stone-300 max-w-2xl mx-auto leading-relaxed font-sans">
            {lang === 'ar'
              ? 'أدخل أصولك (المدخرات، الذهب، البضائع والأسهم) لحساب الزكاة الواجبة تلقائياً وحفظ نتائجك في إحصائياتك الشخصية.'
              : lang === 'en'
                ? 'Enter your zakatable assets (savings, gold, commercial stocks, and investments) to automatically calculate your Zakat due against the Nisab threshold and save it to your statistics.'
                : 'Saisissez vos actifs (épargne, or, stocks commerciaux et placements) pour calculer automatiquement votre Zakat selon les règles du Nissab et enregistrer le bilan dans vos statistiques.'}
          </p>

          {/* Quick Utility Actions */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleLoadDemo}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-white/10 hover:bg-gold-main/20 text-gold-light border border-white/15 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>
                {lang === 'ar'
                  ? 'تجربة مثال توضيحي'
                  : lang === 'en'
                    ? 'Load example'
                    : 'Remplir un exemple type'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-stone-300 border border-white/10 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {lang === 'ar' ? 'إعادة ضبط' : lang === 'en' ? 'Reset' : 'Réinitialiser'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/12 text-white border border-gold-main/30 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-gold-light" />
              <span>
                {lang === 'ar'
                  ? 'تصدير الإحصائيات'
                  : lang === 'en'
                    ? 'Export Statistics'
                    : 'Exporter mes statistiques'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* MAIN CALCULATOR WORKSPACE */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-20 space-y-10">
        {/* PARAMETERS TOOLBAR: CURRENCY, NISAB STANDARD & BULLION PRICE */}
        <div className="bg-white rounded-2xl border border-[#E6DFD0] p-4 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Currency Selector */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-ink whitespace-nowrap inline-flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-gold-dark shrink-0" />
                <span>
                  {lang === 'ar' ? 'العملة' : lang === 'en' ? 'Currency' : 'Devise'}
                </span>
              </span>
              <div
                role="tablist"
                aria-label={lang === 'ar' ? 'العملة' : lang === 'en' ? 'Currency' : 'Devise'}
                className="inline-flex items-center gap-1 bg-cream-main p-1 rounded-xl border border-[#E6DFD0]"
              >
                {CURRENCIES.map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    role="tab"
                    aria-selected={currency === curr}
                    onClick={() => handleCurrencyChange(curr)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      currency === curr
                        ? 'bg-ink text-gold-light'
                        : 'text-text-sec hover:text-ink'
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
            </div>

            {/* Nisab Standard Selector + Live Threshold Readout */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-ink whitespace-nowrap inline-flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-emerald-main shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'معيار النصاب'
                    : lang === 'en'
                      ? 'Nisab Standard'
                      : 'Référence du Nissab'}
                </span>
              </span>

              <div
                role="tablist"
                aria-label="Nisab Standard"
                className="inline-flex items-center gap-1 bg-cream-main p-1 rounded-xl border border-[#E6DFD0]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={nisabStandard === 'silver'}
                  onClick={() => setNisabStandard('silver')}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    nisabStandard === 'silver'
                      ? 'bg-emerald-main text-white'
                      : 'text-text-sec hover:text-ink'
                  }`}
                >
                  {lang === 'ar'
                    ? 'الفضة (595 غ)'
                    : lang === 'en'
                      ? 'Silver (595g)'
                      : 'Argent (595g)'}
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={nisabStandard === 'gold'}
                  onClick={() => setNisabStandard('gold')}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    nisabStandard === 'gold'
                      ? 'bg-gold-main text-ink'
                      : 'text-text-sec hover:text-ink'
                  }`}
                >
                  {lang === 'ar'
                    ? 'الذهب (85 غ)'
                    : lang === 'en'
                      ? 'Gold (85g)'
                      : 'Or (85g)'}
                </button>
              </div>

              <div className="text-xs text-text-sec font-mono tabular-nums whitespace-nowrap">
                <span className="font-sans">
                  {lang === 'ar'
                    ? 'قيمة النصاب: '
                    : lang === 'en'
                      ? 'Nisab: '
                      : 'Seuil : '}
                </span>
                <strong className="text-sm text-ink">
                  {formatZakatAmount(assessment.nisabValue, currency, locale, false)}
                </strong>
              </div>
            </div>
          </div>

          {/* Customizable Bullion Prices Row */}
          <div className="mt-4 pt-3.5 border-t border-[#EDE7DA] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-text-sec">
            <span className="inline-flex items-start sm:items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-gold-dark shrink-0 mt-0.5 sm:mt-0" />
              <span>
                {nisabStandard === 'silver'
                  ? lang === 'ar'
                    ? 'يُحسب النصاب على 595 غراماً من الفضة النقية (أحوط للفقراء).'
                    : lang === 'en'
                      ? 'Nisab based on 595g of pure silver (recommended by many scholars for cash savings).'
                      : 'Nissab calculé sur 595g d’argent pur (recommandé par de nombreux savants pour les liquidités).'
                  : lang === 'ar'
                    ? 'يُحسب النصاب على 85 غراماً من الذهب الخالص عيار 24.'
                    : lang === 'en'
                      ? 'Nisab based on 85g of pure 24k gold.'
                      : 'Nissab calculé sur 85g d’or pur 24 carats.'}
              </span>
            </span>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="flex items-center gap-1.5">
                <label htmlFor="price-gold-gram" className="text-[11px] text-text-sec whitespace-nowrap">
                  {lang === 'ar' ? 'سعر الذهب/غ:' : lang === 'en' ? 'Gold/g:' : 'Or 24k/g :'}
                </label>
                <input
                  id="price-gold-gram"
                  type="number"
                  min="0"
                  step={currency === 'XOF' ? '100' : '0.5'}
                  value={goldPrice}
                  onChange={(e) => setGoldPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-20 min-h-[32px] px-2 py-1 text-xs font-mono tabular-nums font-bold border border-[#E0D8C8] rounded-lg text-ink text-center bg-cream-main/40 focus:outline-none focus:border-emerald-main"
                />
                <span className="text-[11px] font-mono text-text-sec">{currencySymbol}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <label htmlFor="price-silver-gram" className="text-[11px] text-text-sec whitespace-nowrap">
                  {lang === 'ar' ? 'سعر الفضة/غ:' : lang === 'en' ? 'Silver/g:' : 'Argent/g :'}
                </label>
                <input
                  id="price-silver-gram"
                  type="number"
                  min="0"
                  step={currency === 'XOF' ? '10' : '0.05'}
                  value={silverPrice}
                  onChange={(e) => setSilverPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-20 min-h-[32px] px-2 py-1 text-xs font-mono tabular-nums font-bold border border-[#E0D8C8] rounded-lg text-ink text-center bg-cream-main/40 focus:outline-none focus:border-emerald-main"
                />
                <span className="text-[11px] font-mono text-text-sec">{currencySymbol}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2-COLUMN CALCULATOR GRID: INPUTS (7 COLS) + STICKY ASSESSMENT (5 COLS) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT 7 COLS: ASSETS, LIABILITIES & HAWL */}
          <div className="lg:col-span-7 space-y-6">
            {/* SECTION 01: ZAKATABLE ASSETS */}
            <div className="bg-white rounded-2xl border border-[#E6DFD0] p-6 sm:p-7 space-y-5">
              <div className="flex items-baseline justify-between gap-4 pb-3.5 border-b border-[#EDE7DA]">
                <div>
                  <h2 className="text-lg font-serif font-bold text-ink">
                    {lang === 'ar'
                      ? '01. الأصول والأموال الزكوية'
                      : lang === 'en'
                        ? '01. Zakatable Assets'
                        : '01. Vos Actifs Soumis à la Zakat'}
                  </h2>
                  <p className="text-xs text-text-sec mt-0.5">
                    {lang === 'ar'
                      ? 'المدخرات، الذهب، عروض التجارة والاستثمارات السائلة'
                      : lang === 'en'
                        ? 'Savings, gold bullion, commercial stocks, and liquid investments'
                        : 'Épargne, or, stocks commerciaux et investissements liquides'}
                  </p>
                </div>

                <span className="font-mono tabular-nums font-bold text-sm text-emerald-main whitespace-nowrap shrink-0">
                  + {formatZakatAmount(assessment.totalAssets, currency, locale, false)}
                </span>
              </div>

              <div className="space-y-4">
                {/* 1. Savings & Cash */}
                <div>
                  <div className="flex flex-wrap justify-between items-baseline gap-1 mb-1.5 text-xs">
                    <label htmlFor="input-savings" className="font-semibold text-ink">
                      {lang === 'ar'
                        ? 'المدخرات والسيولة النقدية والحسابات البنكية'
                        : lang === 'en'
                          ? 'Savings, Cash & Bank Accounts'
                          : 'Épargne, espèces & comptes bancaires'}
                    </label>
                    <span className="text-[11px] text-text-sec">
                      {lang === 'ar'
                        ? 'في البنك أو المنزل'
                        : lang === 'en'
                          ? 'Checking, savings & cash on hand'
                          : 'Livrets, comptes courants, espèces'}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="input-savings"
                      type="number"
                      min="0"
                      placeholder="0"
                      value={savings}
                      onChange={(e) => setSavings(parseNonNegative(e.target.value))}
                      className={`w-full min-h-[44px] py-2.5 bg-cream-main/40 border border-[#E0D8C8] rounded-xl font-mono tabular-nums text-ink text-sm focus:border-emerald-main focus:bg-white focus:outline-none transition-colors ${
                        isAr ? 'pr-4 pl-14' : 'pl-4 pr-14'
                      }`}
                    />
                    <span
                      className={`absolute top-1/2 -translate-y-1/2 ${
                        isAr ? 'left-3.5' : 'right-3.5'
                      } text-xs font-mono font-bold text-text-sec select-none`}
                    >
                      {currencySymbol}
                    </span>
                  </div>
                </div>

                {/* 2. Gold & Precious Metals (Direct value + Optional Weight in Grams) */}
                <div className="pt-3 border-t border-[#F2ECE0] space-y-3">
                  <div className="flex flex-wrap justify-between items-baseline gap-1 text-xs">
                    <label htmlFor="input-gold-value" className="font-semibold text-ink">
                      {lang === 'ar'
                        ? 'الذهب والفضة والمعادن الثمينة'
                        : lang === 'en'
                          ? 'Gold, Silver & Precious Metals'
                          : 'Or, argent & métaux précieux'}
                    </label>
                    <span className="text-[11px] font-mono tabular-nums text-gold-dark font-semibold">
                      {lang === 'ar' ? 'الإجمالي: ' : lang === 'en' ? 'Subtotal: ' : 'Sous-total : '}
                      {formatZakatAmount(assessment.totalGoldAndSilver, currency, locale, false)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    {/* Monetary value */}
                    <div className="sm:col-span-5">
                      <label
                        htmlFor="input-gold-value"
                        className="block text-[11px] text-text-sec mb-1"
                      >
                        {lang === 'ar'
                          ? 'القيمة النقدية المقدّرة'
                          : lang === 'en'
                            ? 'Estimated value'
                            : 'Valeur estimée (or/argent)'}
                      </label>
                      <div className="relative">
                        <input
                          id="input-gold-value"
                          type="number"
                          min="0"
                          placeholder="0"
                          value={goldValue}
                          onChange={(e) => setGoldValue(parseNonNegative(e.target.value))}
                          className={`w-full min-h-[44px] py-2.5 bg-cream-main/40 border border-[#E0D8C8] rounded-xl font-mono tabular-nums text-ink text-sm focus:border-emerald-main focus:bg-white focus:outline-none transition-colors ${
                            isAr ? 'pr-3.5 pl-12' : 'pl-3.5 pr-12'
                          }`}
                        />
                        <span
                          className={`absolute top-1/2 -translate-y-1/2 ${
                            isAr ? 'left-3' : 'right-3'
                          } text-xs font-mono font-bold text-text-sec select-none`}
                        >
                          {currencySymbol}
                        </span>
                      </div>
                    </div>

                    {/* Weight in grams */}
                    <div className="sm:col-span-4">
                      <label
                        htmlFor="input-gold-grams"
                        className="block text-[11px] text-text-sec mb-1"
                      >
                        {lang === 'ar'
                          ? 'أو وزن الذهب (غرام)'
                          : lang === 'en'
                            ? 'Or gold weight (grams)'
                            : 'Ou poids en or (grammes)'}
                      </label>
                      <div className="relative">
                        <input
                          id="input-gold-grams"
                          type="number"
                          min="0"
                          step="0.5"
                          placeholder="0"
                          value={goldGrams}
                          onChange={(e) => setGoldGrams(parseNonNegative(e.target.value))}
                          className={`w-full min-h-[44px] py-2.5 bg-cream-main/40 border border-[#E0D8C8] rounded-xl font-mono tabular-nums text-ink text-sm focus:border-emerald-main focus:bg-white focus:outline-none transition-colors ${
                            isAr ? 'pr-3.5 pl-9' : 'pl-3.5 pr-9'
                          }`}
                        />
                        <span
                          className={`absolute top-1/2 -translate-y-1/2 ${
                            isAr ? 'left-3' : 'right-3'
                          } text-xs font-mono font-bold text-text-sec select-none`}
                        >
                          g
                        </span>
                      </div>
                    </div>

                    {/* Karat selector */}
                    <div className="sm:col-span-3">
                      <span className="block text-[11px] text-text-sec mb-1">
                        {lang === 'ar' ? 'العيار' : lang === 'en' ? 'Purity' : 'Carat'}
                      </span>
                      <div className="grid grid-cols-3 gap-1 bg-cream-main p-1 rounded-xl border border-[#E0D8C8] min-h-[44px] items-center">
                        {KARATS.map((karat) => (
                          <button
                            key={karat}
                            type="button"
                            onClick={() => setGoldKarat(karat)}
                            aria-pressed={goldKarat === karat}
                            className={`h-8 rounded-lg text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                              goldKarat === karat
                                ? 'bg-ink text-gold-light'
                                : 'text-text-sec hover:text-ink'
                            }`}
                          >
                            {karat}k
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {assessment.goldGramsValue > 0 && (
                    <p className="text-[11px] text-text-sec font-mono tabular-nums">
                      {goldGrams}g ({goldKarat}k) ={' '}
                      <span className="font-semibold text-ink">
                        {formatZakatAmount(assessment.goldGramsValue, currency, locale, false)}
                      </span>
                    </p>
                  )}
                </div>

                {/* 3. Commercial Stocks & Inventory */}
                <div className="pt-3 border-t border-[#F2ECE0]">
                  <div className="flex flex-wrap justify-between items-baseline gap-1 mb-1.5 text-xs">
                    <label htmlFor="input-stocks" className="font-semibold text-ink">
                      {lang === 'ar'
                        ? 'عروض التجارة والمخزون المعد للبيع'
                        : lang === 'en'
                          ? 'Business Stocks & Merchandise for Resale'
                          : 'Stocks commerciaux & marchandises à la vente'}
                    </label>
                    <span className="text-[11px] text-text-sec">
                      {lang === 'ar'
                        ? 'القيمة السوقية الحالية'
                        : lang === 'en'
                          ? 'Current market value'
                          : 'Valeur marchande actuelle'}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="input-stocks"
                      type="number"
                      min="0"
                      placeholder="0"
                      value={businessStocks}
                      onChange={(e) => setBusinessStocks(parseNonNegative(e.target.value))}
                      className={`w-full min-h-[44px] py-2.5 bg-cream-main/40 border border-[#E0D8C8] rounded-xl font-mono tabular-nums text-ink text-sm focus:border-emerald-main focus:bg-white focus:outline-none transition-colors ${
                        isAr ? 'pr-4 pl-14' : 'pl-4 pr-14'
                      }`}
                    />
                    <span
                      className={`absolute top-1/2 -translate-y-1/2 ${
                        isAr ? 'left-3.5' : 'right-3.5'
                      } text-xs font-mono font-bold text-text-sec select-none`}
                    >
                      {currencySymbol}
                    </span>
                  </div>
                </div>

                {/* 4. Financial Investments / Shares */}
                <div>
                  <div className="flex flex-wrap justify-between items-baseline gap-1 mb-1.5 text-xs">
                    <label htmlFor="input-investments" className="font-semibold text-ink">
                      {lang === 'ar'
                        ? 'الأسهم وصناديق الاستثمار والأصول السائلة'
                        : lang === 'en'
                          ? 'Shares, ETFs & Liquid Investments'
                          : 'Actions, placements & investissements liquides'}
                    </label>
                    <span className="text-[11px] text-text-sec">
                      {lang === 'ar'
                        ? 'الجزء الزكوي أو المتداول'
                        : lang === 'en'
                          ? 'Zakatable portfolio value'
                          : 'Valeur liquidative ou dividendes'}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="input-investments"
                      type="number"
                      min="0"
                      placeholder="0"
                      value={investments}
                      onChange={(e) => setInvestments(parseNonNegative(e.target.value))}
                      className={`w-full min-h-[44px] py-2.5 bg-cream-main/40 border border-[#E0D8C8] rounded-xl font-mono tabular-nums text-ink text-sm focus:border-emerald-main focus:bg-white focus:outline-none transition-colors ${
                        isAr ? 'pr-4 pl-14' : 'pl-4 pr-14'
                      }`}
                    />
                    <span
                      className={`absolute top-1/2 -translate-y-1/2 ${
                        isAr ? 'left-3.5' : 'right-3.5'
                      } text-xs font-mono font-bold text-text-sec select-none`}
                    >
                      {currencySymbol}
                    </span>
                  </div>
                </div>

                {/* 5. Good Receivables */}
                <div>
                  <div className="flex flex-wrap justify-between items-baseline gap-1 mb-1.5 text-xs">
                    <label htmlFor="input-receivables" className="font-semibold text-ink">
                      {lang === 'ar'
                        ? 'الديون المرجو سدادها (أموال أقرضتها)'
                        : lang === 'en'
                          ? 'Recoverable Receivables (Money Loaned)'
                          : 'Créances certaines & argent prêté recouvrable'}
                    </label>
                    <span className="text-[11px] text-text-sec">
                      {lang === 'ar'
                        ? 'المؤكد استرجاعها'
                        : lang === 'en'
                          ? 'Expected to be repaid'
                          : 'Remboursement certain'}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="input-receivables"
                      type="number"
                      min="0"
                      placeholder="0"
                      value={receivables}
                      onChange={(e) => setReceivables(parseNonNegative(e.target.value))}
                      className={`w-full min-h-[44px] py-2.5 bg-cream-main/40 border border-[#E0D8C8] rounded-xl font-mono tabular-nums text-ink text-sm focus:border-emerald-main focus:bg-white focus:outline-none transition-colors ${
                        isAr ? 'pr-4 pl-14' : 'pl-4 pr-14'
                      }`}
                    />
                    <span
                      className={`absolute top-1/2 -translate-y-1/2 ${
                        isAr ? 'left-3.5' : 'right-3.5'
                      } text-xs font-mono font-bold text-text-sec select-none`}
                    >
                      {currencySymbol}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 02: DEDUCTIBLE LIABILITIES */}
            <div className="bg-white rounded-2xl border border-[#E6DFD0] p-6 sm:p-7 space-y-5">
              <div className="flex items-baseline justify-between gap-4 pb-3.5 border-b border-[#EDE7DA]">
                <div>
                  <h2 className="text-lg font-serif font-bold text-ink">
                    {lang === 'ar'
                      ? '02. الديون والالتزامات الواجبة الخصم'
                      : lang === 'en'
                        ? '02. Deductible Short-Term Liabilities'
                        : '02. Dettes & Passifs Déductibles'}
                  </h2>
                  <p className="text-xs text-text-sec mt-0.5">
                    {lang === 'ar'
                      ? 'الديون الحالة والفواتير المستحقة فوراً فقط'
                      : lang === 'en'
                        ? 'Only immediate short-term debts and due bills'
                        : 'Uniquement les dettes échues et dépenses immédiatement exigibles'}
                  </p>
                </div>

                <span className="font-mono tabular-nums font-bold text-sm text-red-urge whitespace-nowrap shrink-0">
                  - {formatZakatAmount(assessment.totalLiabilities, currency, locale, false)}
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex flex-wrap justify-between items-baseline gap-1 mb-1.5 text-xs">
                    <label htmlFor="input-debts" className="font-semibold text-ink">
                      {lang === 'ar'
                        ? 'ديون مستحقة السداد الفوري'
                        : lang === 'en'
                          ? 'Immediate Due Debts'
                          : 'Dettes échues & factures en retard'}
                    </label>
                    <span className="text-[11px] text-text-sec">
                      {lang === 'ar' ? 'واجبة الأداء حالاً' : lang === 'en' ? 'Due now' : 'Exigibles ce mois-ci'}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="input-debts"
                      type="number"
                      min="0"
                      placeholder="0"
                      value={immediateDebts}
                      onChange={(e) => setImmediateDebts(parseNonNegative(e.target.value))}
                      className={`w-full min-h-[44px] py-2.5 bg-cream-main/40 border border-[#E0D8C8] rounded-xl font-mono tabular-nums text-ink text-sm focus:border-red-urge focus:bg-white focus:outline-none transition-colors ${
                        isAr ? 'pr-4 pl-14' : 'pl-4 pr-14'
                      }`}
                    />
                    <span
                      className={`absolute top-1/2 -translate-y-1/2 ${
                        isAr ? 'left-3.5' : 'right-3.5'
                      } text-xs font-mono font-bold text-text-sec select-none`}
                    >
                      {currencySymbol}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap justify-between items-baseline gap-1 mb-1.5 text-xs">
                    <label htmlFor="input-bills" className="font-semibold text-ink">
                      {lang === 'ar'
                        ? 'الإيجار الحالي أو القسط المستحق'
                        : lang === 'en'
                          ? 'Current Rent / Immediate Loan Installment'
                          : 'Échéance immédiate de crédit ou loyer du mois'}
                    </label>
                    <span className="text-[11px] text-text-sec">
                      {lang === 'ar'
                        ? 'القسط الحالي فقط'
                        : lang === 'en'
                          ? 'Current installment only'
                          : 'Uniquement l’échéance du mois'}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="input-bills"
                      type="number"
                      min="0"
                      placeholder="0"
                      value={monthlyBills}
                      onChange={(e) => setMonthlyBills(parseNonNegative(e.target.value))}
                      className={`w-full min-h-[44px] py-2.5 bg-cream-main/40 border border-[#E0D8C8] rounded-xl font-mono tabular-nums text-ink text-sm focus:border-red-urge focus:bg-white focus:outline-none transition-colors ${
                        isAr ? 'pr-4 pl-14' : 'pl-4 pr-14'
                      }`}
                    />
                    <span
                      className={`absolute top-1/2 -translate-y-1/2 ${
                        isAr ? 'left-3.5' : 'right-3.5'
                      } text-xs font-mono font-bold text-text-sec select-none`}
                    >
                      {currencySymbol}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap justify-between items-baseline gap-1 mb-1.5 text-xs">
                    <label htmlFor="input-commdebts" className="font-semibold text-ink">
                      {lang === 'ar'
                        ? 'مستحقات الموردين والرواتب الواجبة'
                        : lang === 'en'
                          ? 'Due Supplier Invoices / Salaries'
                          : 'Engagements commerciaux ou salaires dus'}
                    </label>
                    <span className="text-[11px] text-text-sec">
                      {lang === 'ar'
                        ? 'للتجار وأصحاب الأعمال'
                        : lang === 'en'
                          ? 'For merchants & business owners'
                          : 'Pour commerçants & entrepreneurs'}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="input-commdebts"
                      type="number"
                      min="0"
                      placeholder="0"
                      value={commercialDebts}
                      onChange={(e) => setCommercialDebts(parseNonNegative(e.target.value))}
                      className={`w-full min-h-[44px] py-2.5 bg-cream-main/40 border border-[#E0D8C8] rounded-xl font-mono tabular-nums text-ink text-sm focus:border-red-urge focus:bg-white focus:outline-none transition-colors ${
                        isAr ? 'pr-4 pl-14' : 'pl-4 pr-14'
                      }`}
                    />
                    <span
                      className={`absolute top-1/2 -translate-y-1/2 ${
                        isAr ? 'left-3.5' : 'right-3.5'
                      } text-xs font-mono font-bold text-text-sec select-none`}
                    >
                      {currencySymbol}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 03: HAWL CONDITION */}
            <div className="bg-white rounded-2xl border border-[#E6DFD0] p-5">
              <label className="flex items-start gap-3.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hawlMet}
                  onChange={(e) => setHawlMet(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-[#CFC5B2] text-emerald-main focus:ring-emerald-main accent-emerald-main cursor-pointer shrink-0"
                />
                <div className="text-xs space-y-1">
                  <span className="font-bold text-ink block">
                    {lang === 'ar'
                      ? 'تحقّق شرط الحول الكامل (سنة قمرية كاملة — 354 يوماً تقريباً)'
                      : lang === 'en'
                        ? 'Hawl condition met (held above Nisab for one full lunar year ~354 days)'
                        : 'J’ai possédé ce patrimoine au-dessus du Nissab pendant une année lunaire complète (Hawl)'}
                  </span>
                  <span className="text-text-sec leading-relaxed block">
                    {lang === 'ar'
                      ? 'الزكاة لا تجب إلا إذا بلغ المال النصاب وحال عليه الحول الهجري كاملاً.'
                      : lang === 'en'
                        ? 'Zakat becomes obligatory only when net zakatable wealth reaches the Nisab and remains above it for one complete Hijri year.'
                        : 'La Zakat n’est obligatoire que si votre patrimoine net atteint le Nissab durant une année lunaire sans discontinuer.'}
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* RIGHT 5 COLS: STICKY RESULTS SCORECARD & SAVE TO STATS */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <div className="bg-white rounded-2xl border border-[#E6DFD0] overflow-hidden">
              {/* Dark Ink Summary Header */}
              <div className="bg-ink text-white p-6 space-y-2.5 border-b border-gold-main/25">
                <p className="text-xs font-medium text-gold-light">
                  {lang === 'ar'
                    ? 'زكاة المال الواجبة (2.5%)'
                    : lang === 'en'
                      ? 'Zakat al-Maal Due (2.5%)'
                      : 'Zakat al-Maal à verser (2,5 %)'}
                </p>

                <div className="text-3xl sm:text-4xl font-mono font-bold tabular-nums text-white tracking-tight">
                  {formatZakatAmount(assessment.zakatDue, currency, locale)}
                </div>

                {/* Explicit icon + text status (no hue-only signaling) */}
                <div
                  className={`flex items-start gap-2 text-xs leading-snug pt-1 ${
                    assessment.isEligible ? 'text-emerald-light' : 'text-stone-300'
                  }`}
                >
                  {assessment.isEligible ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-light" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-gold-light" />
                  )}
                  <span>
                    {assessment.isEligible
                      ? lang === 'ar'
                        ? 'تم بلوغ النصاب ومرور الحول — الزكاة واجبة'
                        : lang === 'en'
                          ? 'Nisab reached & Hawl met — Zakat is due'
                          : 'Nissab atteint et Hawl rempli — Zakat exigible'
                      : !hawlMet && assessment.nisabReached
                        ? lang === 'ar'
                          ? 'النصاب مكتمل لكن شرط الحول لم يكتمل بعد'
                          : lang === 'en'
                            ? 'Nisab reached, but the lunar year (Hawl) is not yet completed'
                            : 'Nissab atteint, mais le Hawl (année lunaire) n’est pas encore révolu'
                        : lang === 'ar'
                          ? `المال الصافي دون حد النصاب (متبقي ${formatZakatAmount(remainingToNisab, currency, locale, false)})`
                          : lang === 'en'
                            ? `Below Nisab threshold (${formatZakatAmount(remainingToNisab, currency, locale, false)} below)`
                            : `Patrimoine net sous le Nissab (manque ${formatZakatAmount(remainingToNisab, currency, locale, false)})`}
                  </span>
                </div>
              </div>

              {/* Financial Breakdown & Progress */}
              <div className="p-6 space-y-5">
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-text-sec">
                      {lang === 'ar'
                        ? 'إجمالي الأصول'
                        : lang === 'en'
                          ? 'Total zakatable assets'
                          : 'Total des actifs'}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-emerald-main">
                      +{formatZakatAmount(assessment.totalAssets, currency, locale, false)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center gap-2">
                    <span className="text-text-sec">
                      {lang === 'ar'
                        ? 'الديون المخصومة'
                        : lang === 'en'
                          ? 'Deductible liabilities'
                          : 'Dettes déductibles'}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-red-urge">
                      -{formatZakatAmount(assessment.totalLiabilities, currency, locale, false)}
                    </span>
                  </div>

                  <div className="border-t border-[#EDE7DA] my-1.5" />

                  <div className="flex justify-between items-center gap-2 text-sm font-bold text-ink">
                    <span>
                      {lang === 'ar'
                        ? 'الوعاء الزكوي الصافي'
                        : lang === 'en'
                          ? 'Net zakatable wealth'
                          : 'Patrimoine net imposable'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatZakatAmount(assessment.netWealth, currency, locale, false)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center gap-2">
                    <span className="text-text-sec">
                      {lang === 'ar'
                        ? `عتبة النصاب (${nisabStandard === 'gold' ? 'ذهب 85 غ' : 'فضة 595 غ'})`
                        : lang === 'en'
                          ? `Nisab threshold (${nisabStandard === 'gold' ? 'Gold 85g' : 'Silver 595g'})`
                          : `Seuil du Nissab (${nisabStandard === 'gold' ? 'Or 85g' : 'Argent 595g'})`}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-gold-dark">
                      {formatZakatAmount(assessment.nisabValue, currency, locale, false)}
                    </span>
                  </div>

                  {/* Nisab Coverage Bar */}
                  <div className="space-y-1.5 pt-2">
                    <div className="flex justify-between text-[11px] font-mono tabular-nums text-text-sec">
                      <span className="font-sans">
                        {lang === 'ar'
                          ? 'نسبة بلوغ النصاب'
                          : lang === 'en'
                            ? 'Nisab threshold coverage'
                            : 'Couverture du Nissab'}
                      </span>
                      <span className="font-semibold text-ink">
                        {assessment.nisabCoveragePct}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-cream-main rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          assessment.nisabReached ? 'bg-emerald-main' : 'bg-gold-main'
                        }`}
                        style={{ width: `${assessment.nisabCoveragePct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* SAVE TO PERSONAL STATISTICS */}
                <div className="pt-4 border-t border-[#EDE7DA] space-y-2.5">
                  <label
                    htmlFor="zakat-record-label"
                    className="block text-xs font-semibold text-ink"
                  >
                    {lang === 'ar'
                      ? 'تسمية اختيارية للحفظ في الإحصائيات'
                      : lang === 'en'
                        ? 'Optional label to save in your statistics'
                        : 'Libellé optionnel pour vos statistiques'}
                  </label>
                  <input
                    id="zakat-record-label"
                    type="text"
                    maxLength={80}
                    value={recordLabel}
                    onChange={(e) => setRecordLabel(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'مثال: زكاة رمضان 1447'
                        : lang === 'en'
                          ? 'e.g. Ramadan 1447 / Annual Zakat'
                          : 'Ex. Zakat Ramadan 1447 / Bilan annuel'
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-cream-main/50 border border-[#E0D8C8] text-xs sm:text-sm text-ink placeholder:text-text-sec/60 focus:outline-none focus:border-emerald-main"
                  />

                  <button
                    type="button"
                    disabled={assessment.totalAssets <= 0}
                    onClick={handleSaveToStats}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-main hover:bg-emerald-med disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {savedFeedback ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'تم الحفظ في إحصائياتك بنجاح'
                            : lang === 'en'
                              ? 'Saved to your statistics'
                              : 'Enregistré dans vos statistiques'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'حفظ الحساب في إحصائياتي'
                            : lang === 'en'
                              ? 'Save calculation to statistics'
                              : 'Enregistrer dans mes statistiques'}
                        </span>
                      </>
                    )}
                  </button>

                  {assessment.totalAssets <= 0 && (
                    <p className="text-[11px] text-text-sec text-center">
                      {lang === 'ar'
                        ? 'أدخل أصولك لتفعيل خيار الحفظ في الإحصائيات.'
                        : lang === 'en'
                          ? 'Enter at least one asset amount to save a record.'
                          : 'Saisissez au moins un actif pour enregistrer ce bilan.'}
                    </p>
                  )}
                </div>

                {/* SECONDARY ACTIONS */}
                <div className="space-y-2 pt-2 border-t border-[#EDE7DA]">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="w-full min-h-[42px] py-2 px-4 bg-cream-main hover:bg-cream-sec text-ink text-xs font-bold rounded-xl border border-[#E6DFD0] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-main" />
                        <span>
                          {lang === 'ar'
                            ? 'تم نسخ التقرير'
                            : lang === 'en'
                              ? 'Summary copied'
                              : 'Récapitulatif copié'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-gold-dark" />
                        <span>
                          {lang === 'ar'
                            ? 'نسخ ملخص الحساب'
                            : lang === 'en'
                              ? 'Copy calculation summary'
                              : 'Copier le récapitulatif'}
                        </span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate && onNavigate('dons')}
                    className="w-full min-h-[44px] py-2.5 px-4 bg-gold-main hover:bg-gold-light text-ink text-xs sm:text-sm font-bold rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <HeartHandshake className="w-4 h-4 text-ink shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'صرف الزكاة أو التبرع للمشاريع'
                        : lang === 'en'
                          ? 'Fulfill Zakat / Donate'
                          : 'S’acquitter de la Zakat / Faire un don'}
                    </span>
                    <ArrowRight className={`w-4 h-4 shrink-0 ${isAr ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                <p className="text-[11px] text-text-sec text-center italic">
                  {lang === 'ar'
                    ? '« مَا نَقَصَتْ صَدَقَةٌ مِنْ مَالٍ » — رواه مسلم'
                    : lang === 'en'
                      ? '“Charity never decreases wealth.” — Sahih Muslim'
                      : '« Jamais aumône n’a diminué une richesse. » — Rapporté par Muslim'}
                </p>
              </div>
            </div>

            {/* FIQH REMINDER */}
            <div className="bg-white border border-[#E6DFD0] rounded-2xl p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-main">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'تذكير شرعي'
                    : lang === 'en'
                      ? 'Jurisprudence note'
                      : 'Rappel de jurisprudence'}
                </span>
              </div>
              <p className="text-xs text-text-sec leading-relaxed">
                {lang === 'ar'
                  ? 'هذه الحاسبة أداة مساعدة لحساب زكاة المال وفق الراجح من أقوال أهل العلم. في الحالات المالية المعقدة يُستحسن استشارة عالم متخصص.'
                  : lang === 'en'
                    ? 'This calculator follows mainstream scholarly rulings on Zakat al-Maal. For complex corporate holdings or shared estates, consult a qualified scholar.'
                    : 'Ce calculateur suit les avis majoritaires sur la Zakat al-Maal. Pour des montages complexes (sociétés, indivisions), consultez un juriste qualifié.'}
              </p>
            </div>
          </div>
        </div>

        {/* SAVED ZAKAT STATISTICS & HISTORY SECTION */}
        <section
          aria-label={
            lang === 'ar'
              ? 'إحصائيات وسجل حسابات الزكاة'
              : lang === 'en'
                ? 'Saved Zakat Statistics & History'
                : 'Statistiques et historique de vos calculs de Zakat'
          }
          className="bg-white border border-[#E6DFD0] rounded-2xl overflow-hidden"
        >
          {/* Header Toolbar */}
          <div className="px-6 py-5 border-b border-[#EDE7DA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-serif font-bold text-ink">
                {lang === 'ar'
                  ? 'سجل وإحصائيات الزكاة المحفوظة'
                  : lang === 'en'
                    ? 'Saved Zakat Statistics'
                    : 'Mes Statistiques & Historique de Zakat'}
              </h2>
              <p className="text-xs text-text-sec mt-1 font-mono tabular-nums">
                {historySummary.totalSaved}{' '}
                <span className="font-sans">
                  {lang === 'ar'
                    ? 'حساب محفوظ محلياً'
                    : lang === 'en'
                      ? historySummary.totalSaved === 1
                        ? 'saved calculation'
                        : 'saved calculations'
                      : historySummary.totalSaved <= 1
                        ? 'calcul enregistré'
                        : 'calculs enregistrés'}
                </span>
                {' · '}
                <span className="font-sans">
                  {lang === 'ar'
                    ? 'مدمج تلقائياً في تصدير JSON و PDF'
                    : lang === 'en'
                      ? 'Included in JSON & PDF statistics exports'
                      : 'Inclus dans vos exports JSON et PDF'}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowExportModal(true)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E6DFD0] bg-white hover:border-gold-main text-ink text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-gold-dark" />
                <span>
                  {lang === 'ar'
                    ? 'تصدير JSON / PDF'
                    : lang === 'en'
                      ? 'Export JSON / PDF'
                      : 'Exporter JSON / PDF'}
                </span>
              </button>

              {savedRecords.length > 0 && (
                confirmClearHistory ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        clearZakatCalculations();
                        setConfirmClearHistory(false);
                      }}
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-red-urge text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      {lang === 'ar' ? 'تأكيد المسح' : lang === 'en' ? 'Confirm' : 'Confirmer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearHistory(false)}
                      className="min-h-[40px] px-3 py-2 rounded-xl border border-[#E6DFD0] text-xs font-semibold text-text-sec hover:text-ink whitespace-nowrap cursor-pointer"
                    >
                      {lang === 'ar' ? 'إلغاء' : lang === 'en' ? 'Cancel' : 'Annuler'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearHistory(true)}
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-[#E6DFD0] text-xs font-semibold text-text-sec hover:text-red-urge hover:border-red-urge/30 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'ar' ? 'مسح السجل' : lang === 'en' ? 'Clear' : 'Effacer'}
                    </span>
                  </button>
                )
              )}
            </div>
          </div>

          {/* 3-Column KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#EDE7DA] border-b border-[#EDE7DA] bg-cream-main/30">
            <div className="px-6 py-4">
              <p className="text-xs text-text-sec">
                {lang === 'ar'
                  ? 'الحسابات المحفوظة'
                  : lang === 'en'
                    ? 'Saved Calculations'
                    : 'Calculs enregistrés'}
              </p>
              <p className="text-2xl font-mono font-bold tabular-nums text-ink mt-1">
                {historySummary.totalSaved}
              </p>
            </div>

            <div className="px-6 py-4">
              <p className="text-xs text-text-sec">
                {lang === 'ar'
                  ? 'المستحقة / المؤداة'
                  : lang === 'en'
                    ? 'Eligible / Marked Paid'
                    : 'Éligibles / Acquittées'}
              </p>
              <p className="text-2xl font-mono font-bold tabular-nums text-emerald-main mt-1">
                {historySummary.paidCount}
                <span className="text-sm text-text-sec font-normal">
                  {' '}
                  / {historySummary.eligibleCount}
                </span>
              </p>
            </div>

            <div className="px-6 py-4">
              <p className="text-xs text-text-sec">
                {lang === 'ar'
                  ? 'آخر مبلغ زكاة محسوب'
                  : lang === 'en'
                    ? 'Latest Calculated Zakat'
                    : 'Dernière Zakat calculée'}
              </p>
              <p className="text-2xl font-mono font-bold tabular-nums text-ink mt-1">
                {historySummary.latestRecord
                  ? formatZakatAmount(
                      historySummary.latestRecord.zakatDue,
                      historySummary.latestRecord.currency,
                      locale
                    )
                  : '—'}
              </p>
            </div>
          </div>

          {/* Records List or Empty State */}
          {savedRecords.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2.5">
              <p className="text-base font-serif font-bold text-ink">
                {lang === 'ar'
                  ? 'لم تحفظ أي حساب للزكاة بعد'
                  : lang === 'en'
                    ? 'No Zakat calculations saved yet'
                    : 'Aucun calcul de Zakat enregistré pour le moment'}
              </p>
              <p className="text-xs sm:text-sm text-text-sec max-w-md mx-auto leading-relaxed">
                {lang === 'ar'
                  ? 'املأ أصولك أعلاه ثم اضغط على «حفظ الحساب في إحصائياتي» لمتابعة زكاتك السنوية وتصديرها ضمن تقاريرك.'
                  : lang === 'en'
                    ? 'Enter your assets above and click “Save calculation to statistics” to track your annual Zakat and include it in your PDF and JSON reports.'
                    : 'Renseignez vos actifs ci-dessus puis cliquez sur « Enregistrer dans mes statistiques » pour conserver l’historique de vos bilans et les inclure dans vos exports.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#EDE7DA] bg-cream-main/50 text-[11px] font-semibold uppercase tracking-wider text-text-sec">
                    <th className={`py-3 px-6 ${isAr ? 'text-right' : 'text-left'}`}>
                      {lang === 'ar' ? 'الحساب والتفاصيل' : lang === 'en' ? 'Calculation & Assets' : 'Bilan & Actifs'}
                    </th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">
                      {lang === 'ar' ? 'الوعاء الصافي' : lang === 'en' ? 'Net Wealth' : 'Patrimoine net'}
                    </th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">
                      {lang === 'ar' ? 'الزكاة (2.5%)' : lang === 'en' ? 'Zakat Due' : 'Zakat due'}
                    </th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">
                      {lang === 'ar' ? 'الحالة' : lang === 'en' ? 'Status' : 'Statut'}
                    </th>
                    <th className="py-3 px-6 text-right whitespace-nowrap">
                      {lang === 'ar' ? 'إجراءات' : lang === 'en' ? 'Actions' : 'Actions'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2ECE0]">
                  {savedRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-cream-main/35 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="font-semibold text-ink leading-snug">
                          {rec.label || (lang === 'ar' ? 'حساب الزكاة' : lang === 'en' ? 'Zakat Calculation' : 'Calcul Zakat')}
                        </div>
                        <div className="text-xs text-text-sec mt-0.5 flex flex-wrap items-center gap-x-1.5">
                          <span className="font-mono tabular-nums">{formatRecordDate(rec.createdAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {rec.nisabStandard === 'gold'
                              ? lang === 'ar'
                                ? 'نصاب الذهب 85 غ'
                                : lang === 'en'
                                  ? 'Gold 85g Nisab'
                                  : 'Nissab Or 85g'
                              : lang === 'ar'
                                ? 'نصاب الفضة 595 غ'
                                : lang === 'en'
                                  ? 'Silver 595g Nisab'
                                  : 'Nissab Argent 595g'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {lang === 'ar' ? 'مدخرات ' : lang === 'en' ? 'Savings ' : 'Épargne '}
                            {formatZakatAmount(rec.assets.savings, rec.currency, locale, false)}
                            {rec.totalGoldAndSilver > 0 &&
                              ` · ${lang === 'ar' ? 'ذهب ' : lang === 'en' ? 'Gold ' : 'Or '}${formatZakatAmount(rec.totalGoldAndSilver, rec.currency, locale, false)}`}
                            {rec.assets.businessStocks > 0 &&
                              ` · ${lang === 'ar' ? 'مخزون ' : lang === 'en' ? 'Stocks ' : 'Stocks '}${formatZakatAmount(rec.assets.businessStocks, rec.currency, locale, false)}`}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap text-ink">
                        {formatZakatAmount(rec.netWealth, rec.currency, locale, false)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap text-emerald-main">
                        {formatZakatAmount(rec.zakatDue, rec.currency, locale)}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {rec.isEligible ? (
                          <button
                            type="button"
                            onClick={() => toggleZakatCalculationPaid(rec.id)}
                            className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                              rec.status === 'paid'
                                ? 'bg-emerald-main/12 text-emerald-main'
                                : 'bg-cream-main border border-[#E0D8C8] text-ink hover:border-emerald-main'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {rec.status === 'paid'
                                ? lang === 'ar'
                                  ? 'مؤداة'
                                  : lang === 'en'
                                    ? 'Paid'
                                    : 'Acquittée'
                                : lang === 'ar'
                                  ? 'تأكيد الأداء'
                                  : lang === 'en'
                                    ? 'Mark paid'
                                    : 'Marquer acquittée'}
                            </span>
                          </button>
                        ) : (
                          <span className="text-xs text-text-sec">
                            {lang === 'ar'
                              ? 'غير واجبة'
                              : lang === 'en'
                                ? 'Not due'
                                : 'Non exigible'}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleLoadSavedRecord(rec)}
                            title={
                              lang === 'ar'
                                ? 'تحميل في الحاسبة'
                                : lang === 'en'
                                  ? 'Load in calculator'
                                  : 'Recharger dans le calculateur'
                            }
                            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#E6DFD0] text-xs font-semibold text-ink hover:border-gold-main inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <RefreshCw className="w-3.5 h-3.5 text-gold-dark" />
                            <span className="hidden sm:inline">
                              {lang === 'ar' ? 'تحميل' : lang === 'en' ? 'Load' : 'Recharger'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteZakatCalculation(rec.id)}
                            aria-label={
                              lang === 'ar'
                                ? 'حذف السجل'
                                : lang === 'en'
                                  ? 'Delete calculation'
                                  : 'Supprimer ce calcul'
                            }
                            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-text-sec hover:text-red-urge hover:bg-red-urge/5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* SECTION: ISLAMIC RULES & FREQUENT QUESTIONS (FIQH ACCORDION) */}
        <section className="bg-white rounded-2xl border border-[#E6DFD0] p-6 sm:p-10 space-y-6">
          <div className="space-y-2 text-center max-w-2xl mx-auto">
            <p className="text-xs font-medium text-gold-dark tracking-wide">
              {lang === 'ar'
                ? 'فقه الزكاة وضوابطها الشرعية'
                : lang === 'en'
                  ? 'Islamic Guidelines & Jurisprudence'
                  : 'Comprendre les règles de la Zakat'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-ink">
              {lang === 'ar'
                ? 'أسئلة شائعة وأحكام شرعية'
                : lang === 'en'
                  ? 'Frequently Asked Questions & Rulings'
                  : 'Guide Pratique & Questions Fréquentes'}
            </h2>
            <p className="text-xs sm:text-sm text-text-sec font-sans">
              {lang === 'ar'
                ? 'إجابات واضحة وموثقة من القرآن الكريم وصحيح السنة النبوية.'
                : lang === 'en'
                  ? 'Clear, referenced answers to understand the conditions, calculation rules, and recipients of Zakat.'
                  : 'Les réponses claires et référencées pour comprendre le sens, les conditions et les bénéficiaires de la Zakat.'}
            </p>
          </div>

          <div className="max-w-3xl mx-auto divide-y divide-[#EDE7DA] border border-[#E6DFD0] rounded-2xl overflow-hidden">
            {faqs.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setActiveFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className={`w-full px-5 py-4 font-serif font-bold text-sm text-ink hover:text-gold-dark transition-colors flex items-center justify-between gap-4 cursor-pointer ${
                      isOpen ? 'bg-cream-main/50' : 'bg-white'
                    } ${isAr ? 'text-right' : 'text-left'}`}
                  >
                    <span>{faq.q[lang] || faq.q.fr}</span>
                    <span className="text-gold-dark text-lg font-mono shrink-0">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="px-5 pb-4 pt-1 text-xs sm:text-sm text-text-sec font-sans leading-relaxed bg-cream-main/25"
                      >
                        <p>{faq.a[lang] || faq.a.fr}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Verset 60 Sourate At-Tawbah Callout */}
          <div className="max-w-3xl mx-auto mt-6 bg-ink text-white rounded-2xl p-6 sm:p-8 space-y-4 border border-gold-main/25">
            <div className="flex items-center gap-2 text-gold-light text-xs font-semibold">
              <BookOpen className="w-4 h-4 text-gold-main shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'الآية الكريمة المحددة لمصارف الزكاة (سورة التوبة 60)'
                  : lang === 'en'
                    ? 'The 8 Quranic Categories of Zakat Recipients (Surah At-Tawbah 9:60)'
                    : 'Les 8 catégories de bénéficiaires fixées par le Coran (Sourate At-Tawbah 9:60)'}
              </span>
            </div>

            <p
              className="font-amiri text-gold-light text-lg sm:text-xl leading-relaxed text-right"
              dir="rtl"
            >
              « إِنَّمَا الصَّدَقَاتُ لِلْفُقَرَاءِ وَالْمَسَاكِينِ وَالْعَامِلِينَ عَلَيْهَا وَالْمُؤَلَّفَةِ قُلُوبُهُمْ وَفِي الرِّقَابِ وَالْغَارِمِينَ وَفِي سَبِيلِ اللَّهِ وَابْنِ السَّبِيلِ ۖ فَرِيضَةً مِّنَ اللَّهِ ۗ وَاللَّهُ عَلِيمٌ حَكِيمٌ »
            </p>

            <p className="text-xs text-stone-300 font-sans leading-relaxed">
              {lang === 'ar'
                ? '«إنما الصدقات للفقراء والمساكين... فريضة من الله والله عليم حكيم» — سورة التوبة، الآية 60'
                : lang === 'en'
                  ? '“Zakat expenditures are only for the poor and for the needy and for those employed to collect it and for bringing hearts together and for freeing captives and for those in debt and for the cause of Allah and for the stranded traveler — an obligation imposed by Allah. And Allah is Knowing and Wise.” — Surah At-Tawbah, 9:60'
                  : '« Les aumônes sont destinées uniquement aux pauvres, aux indigents, à ceux qui y travaillent, à ceux dont les cœurs sont à rallier, à l’affranchissement des jougs, aux endettés, dans le sentier d’Allah, et au voyageur en détresse. C’est un décret d’Allah ! Et Allah est Omniscient et Sage. » — Sourate At-Tawbah, V. 60'}
            </p>
          </div>
        </section>
      </main>

      <ExportStatsModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        lang={lang}
      />
    </div>
  );
}
