import { Language } from '../types';

export type GlossaryCategoryKey =
  | 'Aqidah'
  | 'Ibadah'
  | 'Akhlaq'
  | 'Fiqh'
  | 'Quran & Sunnah'
  | 'Concept';

export interface GlossaryTerm {
  id: string;
  termAr: string;
  transliteration: string;
  rootAr?: string;
  category: GlossaryCategoryKey;
  categoryFr: string;
  categoryEn: string;
  categoryAr: string;
  translationFr: string;
  translationEn: string;
  translationAr: string;
  definitionFr: string;
  definitionEn: string;
  definitionAr: string;
  referenceQuoteAr?: string;
  referenceQuoteFr?: string;
  referenceQuoteEn?: string;
  referenceSource?: string;
  aliases?: string[];
  tags: string[];
  relatedIds?: string[];
}

export function getGlossaryTranslation(term: GlossaryTerm, lang: Language): string {
  if (lang === 'ar') return term.translationAr;
  if (lang === 'en') return term.translationEn;
  return term.translationFr;
}

export function getGlossaryDefinition(term: GlossaryTerm, lang: Language): string {
  if (lang === 'ar') return term.definitionAr;
  if (lang === 'en') return term.definitionEn;
  return term.definitionFr;
}

export const islamicGlossaryData: GlossaryTerm[] = [
  {
    id: 'tawhid',
    termAr: 'التَّوْحِيد',
    transliteration: 'Tawḥīd',
    rootAr: 'و ح د',
    category: 'Aqidah',
    categoryFr: 'Croyance (Aqidah)',
    categoryEn: 'Creed (Aqidah)',
    categoryAr: 'العقيدة',
    translationFr: 'Unicité absolue d’Allah',
    translationEn: 'Absolute Oneness of Allah',
    translationAr: 'إفراد الله تعالى بالربوبية والألوهية والأسماء والصفات',
    definitionFr:
      'Fondement central de l’Islam affirmant qu’Allah est l’Unique Créateur, Pourvoyeur et Souverain de l’univers, seul digne d’adoration, sans associé ni égal.',
    definitionEn:
      'The foundational principle of Islam affirming that Allah alone is Creator, Sustainer, and worthy of worship, with no partner or equal.',
    definitionAr:
      'أصل الإسلام وأساسه الذي بُعث به جميع الأنبياء، وهو الإقرار بأن الله وحده الخالق المدبر المستحق للعبادة دون سواه.',
    referenceQuoteAr: 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ',
    referenceQuoteFr: 'Dis : Il est Allah, Unique. Allah, Le Seul à être imploré pour ce que nous désirons.',
    referenceQuoteEn: 'Say, "He is Allah, [who is] One, Allah, the Eternal Refuge."',
    referenceSource: 'Coran 112:1-2',
    aliases: ['Tawhid', 'At-Tawhid', 'التوحيد'],
    tags: ['tawhid', 'unicite', 'aqidah', 'foi', 'allah'],
    relatedIds: ['shahada', 'iman', 'ihsan'],
  },
  {
    id: 'iman',
    termAr: 'الإِيمَان',
    transliteration: 'Īmān',
    rootAr: 'أ م ن',
    category: 'Aqidah',
    categoryFr: 'Croyance (Aqidah)',
    categoryEn: 'Creed (Aqidah)',
    categoryAr: 'العقيدة',
    translationFr: 'La Foi intérieure',
    translationEn: 'Faith & Inner Conviction',
    translationAr: 'التصديق الجازم بالقلب والإقرار والعمل',
    definitionFr:
      'Conviction profonde du cœur reposant sur les six piliers de la foi : croire en Allah, en Ses anges, en Ses livres, en Ses messagers, au Jour Dernier et au destin (Qadar).',
    definitionEn:
      'Deep conviction grounded in the six articles of faith: belief in Allah, His angels, His scriptures, His messengers, the Last Day, and divine decree (Qadar).',
    definitionAr:
      'الإيمان يقوم على ستة أركان: الإيمان بالله وملائكته وكتبه ورسله واليوم الآخر والقدر خيره وشره، وهو يزيد بالطاعة والعلم.',
    aliases: ['Iman', 'Al-Iman', 'الإيمان'],
    tags: ['iman', 'foi', 'croyance', 'aqidah'],
    relatedIds: ['tawhid', 'ihsan', 'taqwa'],
  },
  {
    id: 'taqwa',
    termAr: 'التَّقْوَى',
    transliteration: 'Taqwā',
    rootAr: 'و ق ي',
    category: 'Akhlaq',
    categoryFr: 'Éthique & Sagesse',
    categoryEn: 'Ethics & Virtues',
    categoryAr: 'الأخلاق',
    translationFr: 'Piété vigilante et conscience d’Allah',
    translationEn: 'God-Consciousness & Piety',
    translationAr: 'الوقاية بطاعة الله واجتناب معاصيه',
    definitionFr:
      'Conscience permanente de la présence d’Allah qui pousse le croyant vers la droiture, l’humilité et le bien tout en le protégeant de ce qui nuit à son âme.',
    definitionEn:
      'Mindful awareness of Allah’s presence that inspires integrity, humility, and righteousness while shielding the heart from harm.',
    definitionAr:
      'أن تجعل بينك وبين ما يضرك في دينك ودنياك وقايةً بامتثال أوامر الله واجتناب نواهيه مع استشعار مراقبته في السر والعلن.',
    referenceQuoteAr: 'إِنَّ أَكْرَمَكُمْ عِندَ اللَّهِ أَتْقَاكُمْ',
    referenceQuoteFr: 'Le plus noble d’entre vous auprès d’Allah est le plus pieux.',
    referenceQuoteEn: 'Indeed, the most noble of you in the sight of Allah is the most righteous of you.',
    referenceSource: 'Coran 49:13',
    aliases: ['Taqwa', 'At-Taqwa', 'التقوى'],
    tags: ['taqwa', 'piete', 'conscience', 'spiritualite'],
    relatedIds: ['ihsan', 'sabr', 'tawakkul'],
  },
  {
    id: 'ihsan',
    termAr: 'الإِحْسَان',
    transliteration: 'Iḥsān',
    rootAr: 'ح س ن',
    category: 'Akhlaq',
    categoryFr: 'Éthique & Sagesse',
    categoryEn: 'Ethics & Virtues',
    categoryAr: 'الأخلاق',
    translationFr: 'Excellence spirituelle et bienfaisance',
    translationEn: 'Spiritual Excellence & Benevolence',
    translationAr: 'إتقان العبادة ومراقبة الله والإحسان إلى الخلق',
    definitionFr:
      'Degré le plus élevé de la spiritualité : adorer Allah comme si on Le voyait, sachant que Lui nous voit, et accomplir chaque acte envers autrui avec soin et bonté.',
    definitionEn:
      'The highest dimension of faith: worshipping Allah as though you see Him, knowing that He sees you, and bringing care, beauty, and kindness to every deed.',
    definitionAr:
      'أعلى مراتب الدين: أن تعبد الله كأنك تراه فإن لم تكن تراه فإنه يراك، ويشمل إتقان العمل والرفق بالناس وبذل الخير.',
    referenceQuoteAr: 'أَنْ تَعْبُدَ اللَّهَ كَأَنَّكَ تَرَاهُ، فَإِنْ لَمْ تَكُنْ تَرَاهُ فَإِنَّهُ يَرَاكَ',
    referenceQuoteFr: 'C’est d’adorer Allah comme si tu Le voyais, car si tu ne Le vois pas, Lui certes te voit.',
    referenceQuoteEn: 'It is to worship Allah as though you see Him, and if you cannot see Him, know that He sees you.',
    referenceSource: 'Sahih Muslim',
    aliases: ['Ihsan', 'Al-Ihsan', 'الإحسان'],
    tags: ['ihsan', 'excellence', 'bienfaisance', 'spiritualite'],
    relatedIds: ['iman', 'taqwa', 'tawhid'],
  },
  {
    id: 'sabr',
    termAr: 'الصَّبْر',
    transliteration: 'Ṣabr',
    rootAr: 'ص ب ر',
    category: 'Akhlaq',
    categoryFr: 'Éthique & Sagesse',
    categoryEn: 'Ethics & Virtues',
    categoryAr: 'الأخلاق',
    translationFr: 'Patience active et persévérance',
    translationEn: 'Steadfast Patience & Perseverance',
    translationAr: 'حبس النفس على الطاعة وعن المعصية وعند البلاء',
    definitionFr:
      'Maîtrise de soi et constance dans l’effort : persévérer dans l’obéissance, résister aux tentations et accueillir les épreuves avec dignité et espérance.',
    definitionEn:
      'Active steadfastness of heart: staying consistent in good deeds, restraining oneself from harm, and meeting hardship with poise and hope.',
    definitionAr:
      'ثبات القلب والنفس على الحق، ويشمل الصبر على طاعة الله، والصبر عن معصيته، والصبر على أقداره المؤلمة دون جزع.',
    referenceQuoteAr: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    referenceQuoteFr: 'Certes, Allah est avec les endurants.',
    referenceQuoteEn: 'Indeed, Allah is with the patient.',
    referenceSource: 'Coran 2:153',
    aliases: ['Sabr', 'As-Sabr', 'الصبر'],
    tags: ['sabr', 'patience', 'endurance', 'epreuve'],
    relatedIds: ['tawakkul', 'taqwa', 'dua'],
  },
  {
    id: 'tawakkul',
    termAr: 'التَّوَكُّل',
    transliteration: 'Tawakkul',
    rootAr: 'و ك ل',
    category: 'Akhlaq',
    categoryFr: 'Éthique & Sagesse',
    categoryEn: 'Ethics & Virtues',
    categoryAr: 'الأخلاق',
    translationFr: 'Confiance sereine en Allah',
    translationEn: 'Reliance & Trust in Allah',
    translationAr: 'صدق اعتماد القلب على الله مع الأخذ بالأسباب',
    definitionFr:
      'Fournir tous les efforts concrets nécessaires puis remettre paisiblement l’issue à Allah. Il allie responsabilité active et apaisement intérieur.',
    definitionEn:
      'Taking diligent, practical steps while entrusting the final outcome peacefully to Allah, uniting responsible effort with inner serenity.',
    definitionAr:
      'الجمع المتوازن بين بذل الأسباب المشروعة بإتقان وتفويض النتائج إلى الله بقلب مطمئن راضٍ.',
    referenceQuoteAr: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    referenceQuoteFr: 'Et quiconque place sa confiance en Allah, Il lui suffit.',
    referenceQuoteEn: 'And whoever relies upon Allah—then He is sufficient for him.',
    referenceSource: 'Coran 65:3',
    aliases: ['Tawakkul', 'At-Tawakkul', 'التوكل'],
    tags: ['tawakkul', 'confiance', 'serenite', 'foi'],
    relatedIds: ['sabr', 'dua', 'taqwa'],
  },
  {
    id: 'barakah',
    termAr: 'البَرَكَة',
    transliteration: 'Barakah',
    rootAr: 'ب ر ك',
    category: 'Concept',
    categoryFr: 'Concepts clés',
    categoryEn: 'Key Concepts',
    categoryAr: 'مفاهيم إسلامية',
    translationFr: 'Bénédiction divine et abondance durable',
    translationEn: 'Divine Blessing & Lasting Abundance',
    translationAr: 'نماء الخير وثبوته بفضل الله تعالى',
    definitionFr:
      'Grâce placée par Allah dans un temps, un bien, un foyer ou une œuvre sincère, permettant à des moyens modestes de porter des fruits profonds et durables.',
    definitionEn:
      'Unseen divine blessing placed by Allah in time, provision, knowledge, or sincere work so that modest means bring abundant benefit and peace.',
    definitionAr:
      'الخير الإلهي الذي يحل في الوقت أو الرزق أو العلم أو الأهل، فيبارك القليل ويجعل فيه نفعاً عظيماً وأثراً طيباً.',
    aliases: ['Baraka', 'Barakah', 'Al-Baraka', 'البركة'],
    tags: ['barakah', 'baraka', 'benediction', 'abondance'],
    relatedIds: ['sadaqah', 'sadaqa-jariya', 'dua'],
  },
  {
    id: 'shahada',
    termAr: 'الشَّهَادَة',
    transliteration: 'Shahādah',
    rootAr: 'ش ه د',
    category: 'Ibadah',
    categoryFr: 'Adoration (Ibadah)',
    categoryEn: 'Worship (Ibadah)',
    categoryAr: 'العبادات',
    translationFr: 'Attestation de foi (1er pilier)',
    translationEn: 'Testimony of Faith (1st Pillar)',
    translationAr: 'الركن الأول من أركان الإسلام',
    definitionFr:
      'Premier pilier de l’Islam : attester sincèrement qu’il n’y a nulle divinité digne d’adoration hormis Allah et que Muhammad ﷺ est Son messager.',
    definitionEn:
      'The first Pillar of Islam: testifying sincerely that there is no deity worthy of worship except Allah and that Muhammad ﷺ is His Messenger.',
    definitionAr:
      'شهادة أن لا إله إلا الله وأن محمداً رسول الله، وهي أساس الإسلام وبوابة الدخول فيه.',
    aliases: ['Shahada', 'Chahada', 'الشهادة', 'الشهادتان'],
    tags: ['shahada', 'pilier', 'foi', 'attestation'],
    relatedIds: ['tawhid', 'salat', 'iman'],
  },
  {
    id: 'salat',
    termAr: 'الصَّلَاة',
    transliteration: 'Ṣalāt',
    rootAr: 'ص ل و',
    category: 'Ibadah',
    categoryFr: 'Adoration (Ibadah)',
    categoryEn: 'Worship (Ibadah)',
    categoryAr: 'العبادات',
    translationFr: 'Prière rituelle quotidienne (2e pilier)',
    translationEn: 'Five Daily Prayers (2nd Pillar)',
    translationAr: 'الصلوات الخمس المفروضة (الركن الثاني)',
    definitionFr:
      'Deuxième pilier de l’Islam réunissant cinq rendez-vous quotidiens avec Allah (Fajr, Dhuhr, Asr, Maghrib, Isha), accomplis après les ablutions face à la Qibla.',
    definitionEn:
      'The second Pillar of Islam: five daily prayers (Fajr, Dhuhr, Asr, Maghrib, Isha) performed after Wudu facing the Qibla, anchoring the believer’s day.',
    definitionAr:
      'عمود الدين والركن الثاني من أركان الإسلام، وهي خمس صلوات يومية تؤدى بعد الوضوء واستقبال القبلة في أوقات محددة.',
    aliases: ['Salat', 'Salah', 'As-Salat', 'الصلاة'],
    tags: ['salat', 'priere', 'pilier', 'adoration', 'fajr'],
    relatedIds: ['wudu', 'qibla', 'adhkar', 'dua'],
  },
  {
    id: 'wudu',
    termAr: 'الوُضُوء',
    transliteration: 'Wuḍūʾ',
    rootAr: 'و ض أ',
    category: 'Ibadah',
    categoryFr: 'Adoration (Ibadah)',
    categoryEn: 'Worship (Ibadah)',
    categoryAr: 'العبادات',
    translationFr: 'Ablutions rituelles',
    translationEn: 'Ritual Ablution',
    translationAr: 'الطهارة المائية قبل الصلاة',
    definitionFr:
      'Purification à l’eau claire (mains, visage, avant-bras, tête et pieds) effectuée avant la prière, préparant le corps et le cœur au recueillement.',
    definitionEn:
      'Ritual washing with clean water (hands, face, arms, head, and feet) performed prior to prayer, marking a mindful transition into worship.',
    definitionAr:
      'طهارة مخصوصة بالماء الطهور لغسل الوجه واليدين ومسح الرأس وغسل الرجلين، وهي شرط لصحة الصلاة وتهيئة للروح والبدن.',
    aliases: ['Wudu', 'Woudou', 'Ablutions', 'الوضوء'],
    tags: ['wudu', 'ablutions', 'purification', 'priere'],
    relatedIds: ['salat', 'qibla'],
  },
  {
    id: 'qibla',
    termAr: 'القِبْلَة',
    transliteration: 'Qiblah',
    rootAr: 'ق ب ل',
    category: 'Ibadah',
    categoryFr: 'Adoration (Ibadah)',
    categoryEn: 'Worship (Ibadah)',
    categoryAr: 'العبادات',
    translationFr: 'Direction de la Kaaba pour la prière',
    translationEn: 'Direction of the Kaaba in Makkah',
    translationAr: 'اتجاه الكعبة المشرفة في الصلاة',
    definitionFr:
      'Orientation vers la Kaaba à La Mecque adoptée par tous les musulmans dans le monde lors de la Salat, symbole d’unité spirituelle autour du Dieu Unique.',
    definitionEn:
      'The direction of the sacred Kaaba in Makkah faced by Muslims worldwide during Salat, symbolizing spiritual unity before the One God.',
    definitionAr:
      'جهة الكعبة المشرفة بمكة المكرمة التي يستقبلها المسلمون في كل أنحاء الأرض عند أداء الصلاة رمزاً لوحدة الأمة.',
    aliases: ['Qibla', 'Kibla', 'القبلة'],
    tags: ['qibla', 'kaaba', 'mecque', 'priere'],
    relatedIds: ['salat', 'hajj'],
  },
  {
    id: 'zakat',
    termAr: 'الزَّكَاة',
    transliteration: 'Zakāt',
    rootAr: 'ز ك و',
    category: 'Fiqh',
    categoryFr: 'Jurisprudence (Fiqh)',
    categoryEn: 'Jurisprudence (Fiqh)',
    categoryAr: 'الفقه',
    translationFr: 'Aumône légale obligatoire (3e pilier)',
    translationEn: 'Obligatory Almsgiving (3rd Pillar)',
    translationAr: 'الركن الثالث من أركان الإسلام (2.5% سنوياً)',
    definitionFr:
      'Troisième pilier de l’Islam signifiant « purification et croissance ». Elle correspond à 2,5 % de l’épargne annuelle dépassant le seuil du Nisab, redistribuée aux ayants droit.',
    definitionEn:
      'The third Pillar of Islam, meaning "purification and growth": an annual 2.5% obligatory share of qualifying wealth above the Nisab threshold distributed to eligible recipients.',
    definitionAr:
      'فريضة مالية سنوية بنسبة 2.5% تجب في المال الذي بلغ النصاب وحال عليه الحول، وتُصرف للمستحقين لتطهير المال وتحقيق التكافل.',
    referenceQuoteAr: 'خُذْ مِنْ أَمْوَالِهِمْ صَدَقَةً تُطَهِّرُهُمْ وَتُزَكِّيهِم بِهَا',
    referenceQuoteFr: 'Prélève de leurs biens une aumône par laquelle tu les purifies et les bénis.',
    referenceQuoteEn: 'Take from their wealth a charity by which you purify them and cause them increase.',
    referenceSource: 'Coran 9:103',
    aliases: ['Zakat', 'Zakah', 'الزكاة'],
    tags: ['zakat', 'aumone', 'pilier', 'nisab', 'solidarite'],
    relatedIds: ['nisab', 'sadaqah', 'sadaqa-jariya'],
  },
  {
    id: 'nisab',
    termAr: 'النِّصَاب',
    transliteration: 'Niṣāb',
    rootAr: 'ن ص ب',
    category: 'Fiqh',
    categoryFr: 'Jurisprudence (Fiqh)',
    categoryEn: 'Jurisprudence (Fiqh)',
    categoryAr: 'الفقه',
    translationFr: 'Seuil minimal déclenchant la Zakat',
    translationEn: 'Minimum Wealth Threshold for Zakat',
    translationAr: 'القدر المحدد من المال الذي تجب فيه الزكاة',
    definitionFr:
      'Seuil de richesse équivalant à 85 g d’or pur ou 595 g d’argent. Si l’épargne nette atteint ce seuil durant une année lunaire (Hawl), la Zakat devient obligatoire.',
    definitionEn:
      'The wealth benchmark equal to 85g of pure gold or 595g of silver. When net savings stay at or above Nisab for one lunar year (Hawl), Zakat becomes due.',
    definitionAr:
      'الحد الأدنى للمال الزكوي، ويُقدّر بقيمة 85 غراماً من الذهب الخالص أو 595 غراماً من الفضة عند تمام الحول الهجري.',
    aliases: ['Nisab', 'Nissab', 'النصاب'],
    tags: ['nisab', 'zakat', 'fiqh', 'or', 'epargne'],
    relatedIds: ['zakat', 'sadaqah'],
  },
  {
    id: 'sadaqah',
    termAr: 'الصَّدَقَة',
    transliteration: 'Ṣadaqah',
    rootAr: 'ص د ق',
    category: 'Ibadah',
    categoryFr: 'Adoration (Ibadah)',
    categoryEn: 'Worship (Ibadah)',
    categoryAr: 'العبادات',
    translationFr: 'Aumône volontaire et bienfaisance',
    translationEn: 'Voluntary Charity & Kindness',
    translationAr: 'الإنفاق التطوعي وكل معروف لوجه الله',
    definitionFr:
      'Tout don matériel ou geste désintéressé offert par amour d’Allah, sans minimum ni date imposée : aide financière, sourire, parole bienveillante ou service rendu.',
    definitionEn:
      'Any voluntary charitable gift or selfless act offered for Allah’s sake—whether financial aid, a warm smile, kind speech, or lending a helping hand.',
    definitionAr:
      'كل ما يُبذل تطوعاً ابتغاء وجه الله، وتشمل المال والطعام والكلمة الطيبة والتبسم وإعانة المحتاج.',
    aliases: ['Sadaqah', 'Sadaqa', 'الصدقة'],
    tags: ['sadaqah', 'aumone', 'don', 'generosite'],
    relatedIds: ['sadaqa-jariya', 'zakat', 'barakah'],
  },
  {
    id: 'sadaqa-jariya',
    termAr: 'الصَّدَقَة الجَارِيَة',
    transliteration: 'Ṣadaqah Jāriyah',
    rootAr: 'ص د ق / ج ر ي',
    category: 'Ibadah',
    categoryFr: 'Adoration (Ibadah)',
    categoryEn: 'Worship (Ibadah)',
    categoryAr: 'العبادات',
    translationFr: 'Aumône continue à bénéfice durable',
    translationEn: 'Ongoing Charity of Lasting Benefit',
    translationAr: 'الصدقة المستمر نفعها وأجرها',
    definitionFr:
      'Don ou projet utile (puits d’eau potable, école, mosquée, savoir bénéfique transmis) dont les bienfaits et la récompense se poursuivent durablement dans le temps.',
    definitionEn:
      'A lasting charitable endowment—such as building a clean water well, school, or sharing beneficial knowledge—whose benefit and reward continue long-term.',
    definitionAr:
      'عمل خيري يدوم نفعه للناس كحفر بئر أو بناء مسجد أو نشر علم نافع، فيستمر أجره للمتصدق في حياته وبعد وفاته.',
    referenceQuoteAr: 'إِذَا مَاتَ الإِنْسَانُ انْقَطَعَ عَمَلُهُ إِلَّا مِنْ ثَلَاثٍ: صَدَقَةٍ جَارِيَةٍ، أَوْ عِلْمٍ يُنْتَفَعُ بِهِ، أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ',
    referenceQuoteFr: 'Lorsque le fils d’Adam meurt, ses œuvres s’interrompent sauf trois : une aumône continue, un savoir bénéfique ou un enfant pieux qui prie pour lui.',
    referenceQuoteEn: 'When a person dies, their deeds end except for three: ongoing charity, beneficial knowledge, or a righteous child who prays for them.',
    referenceSource: 'Sahih Muslim',
    aliases: ['Sadaqa Jariya', 'Sadaqah Jariyah', 'الصدقة الجارية'],
    tags: ['sadaqa jariya', 'puits', 'don', 'aumone continue'],
    relatedIds: ['sadaqah', 'barakah', 'zakat'],
  },
  {
    id: 'sawm',
    termAr: 'الصَّوْم',
    transliteration: 'Ṣawm',
    rootAr: 'ص و م',
    category: 'Ibadah',
    categoryFr: 'Adoration (Ibadah)',
    categoryEn: 'Worship (Ibadah)',
    categoryAr: 'العبادات',
    translationFr: 'Jeûne du mois de Ramadan (4e pilier)',
    translationEn: 'Fasting in Ramadan (4th Pillar)',
    translationAr: 'صيام شهر رمضان (الركن الرابع)',
    definitionFr:
      'Quatrième pilier de l’Islam : s’abstenir de manger et de boire de l’aube au coucher du soleil durant Ramadan, tout en cultivant maîtrise de soi, piété et partage.',
    definitionEn:
      'The fourth Pillar of Islam: abstaining from food and drink from dawn to sunset during Ramadan while nurturing patience, empathy, and God-consciousness.',
    definitionAr:
      'الإمساك عن المفطرات من طلوع الفجر إلى غروب الشمس بنية التعبد خلال شهر رمضان، لتربية النفس على التقوى والصبر.',
    aliases: ['Sawm', 'Siyam', 'Jeune', 'الصوم', 'الصيام'],
    tags: ['sawm', 'ramadan', 'jeune', 'pilier'],
    relatedIds: ['taqwa', 'zakat', 'adhkar'],
  },
  {
    id: 'hajj',
    termAr: 'الحَجّ',
    transliteration: 'Ḥajj',
    rootAr: 'ح ج ج',
    category: 'Ibadah',
    categoryFr: 'Adoration (Ibadah)',
    categoryEn: 'Worship (Ibadah)',
    categoryAr: 'العبادات',
    translationFr: 'Grand pèlerinage à La Mecque (5e pilier)',
    translationEn: 'Sacred Pilgrimage to Makkah (5th Pillar)',
    translationAr: 'قصد بيت الله الحرام لأداء المناسك (الركن الخامس)',
    definitionFr:
      'Cinquième pilier de l’Islam, accompli une fois dans la vie par tout musulman qui en a la capacité physique et financière durant le mois de Dhul-Hijjah.',
    definitionEn:
      'The fifth Pillar of Islam, performed once in a lifetime during Dhul-Hijjah by every Muslim who is physically and financially able.',
    definitionAr:
      'الركن الخامس من أركان الإسلام، يجب مرةً في العمر على المستطيع في شهر ذي الحجة، وتتجلى فيه وحدة الأمة ومساواتها.',
    aliases: ['Hajj', 'Hadj', 'الحج'],
    tags: ['hajj', 'pelerinage', 'mecque', 'pilier'],
    relatedIds: ['qibla', 'shahada', 'sawm'],
  },
  {
    id: 'dua',
    termAr: 'الدُّعَاء',
    transliteration: 'Duʿāʾ',
    rootAr: 'د ع و',
    category: 'Ibadah',
    categoryFr: 'Adoration (Ibadah)',
    categoryEn: 'Worship (Ibadah)',
    categoryAr: 'العبادات',
    translationFr: 'Invocation personnelle adressée à Allah',
    translationEn: 'Personal Supplication to Allah',
    translationAr: 'مناجاة الله وسؤاله الخير والعون',
    definitionFr:
      'Appel intime et direct adressé à Allah à tout moment et dans toute langue pour demander guidance, miséricorde, apaisement ou secours.',
    definitionEn:
      'Direct, heartfelt supplication calling upon Allah at any time and in any language for guidance, mercy, strength, or gratitude.',
    definitionAr:
      'توجه العبد إلى ربه بالسؤال والرجاء في كل وقت وبأي لغة، وقد وصفه النبي ﷺ بأنه هو العبادة.',
    referenceQuoteAr: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ',
    referenceQuoteFr: 'Et quand Mes serviteurs t’interrogent sur Moi, alors Je suis tout proche : Je réponds à l’appel de celui qui Me prie quand il Me prie.',
    referenceQuoteEn: 'And when My servants ask you concerning Me—indeed I am near. I respond to the invocation of the supplicant when he calls upon Me.',
    referenceSource: 'Coran 2:186',
    aliases: ['Dua', 'Doua', 'Du’a', 'الدعاء'],
    tags: ['dua', 'invocation', 'priere', 'adoration'],
    relatedIds: ['adhkar', 'tawakkul', 'salat'],
  },
  {
    id: 'adhkar',
    termAr: 'الأَذْكَار',
    transliteration: 'Adhkār (Dhikr)',
    rootAr: 'ذ ك ر',
    category: 'Ibadah',
    categoryFr: 'Adoration (Ibadah)',
    categoryEn: 'Worship (Ibadah)',
    categoryAr: 'العبادات',
    translationFr: 'Évocations et rappels quotidiens d’Allah',
    translationEn: 'Daily Remembrances of Allah',
    translationAr: 'أذكار الصباح والمساء وما بعد الصلاة',
    definitionFr:
      'Louanges et invocations prophétiques récitées matin, soir et après la prière (SubhanAllah, Alhamdulillah, Allahu Akbar) pour entretenir la sérénité du cœur.',
    definitionEn:
      'Prophetic remembrances and praises recited morning, evening, and after prayer (SubhanAllah, Alhamdulillah, Allahu Akbar) to bring peace to the heart.',
    definitionAr:
      'صيغ مأثورة من التسبيح والتحميد والتكبير والدعاء تُحافظ على طمأنينة القلب وصلته الدائمة بالله.',
    referenceQuoteAr: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    referenceQuoteFr: 'N’est-ce point par l’évocation d’Allah que se tranquillisent les cœurs ?',
    referenceQuoteEn: 'Unquestionably, by the remembrance of Allah hearts are assured.',
    referenceSource: 'Coran 13:28',
    aliases: ['Adhkar', 'Dhikr', 'Zikr', 'الأذكار', 'الذكر'],
    tags: ['adhkar', 'dhikr', 'rappel', 'matin', 'soir'],
    relatedIds: ['dua', 'salat', 'taqwa'],
  },
  {
    id: 'sourate',
    termAr: 'السُّورَة',
    transliteration: 'Sūrah',
    rootAr: 'س و ر',
    category: 'Quran & Sunnah',
    categoryFr: 'Coran & Hadith',
    categoryEn: 'Quran & Hadith',
    categoryAr: 'القرآن والحديث',
    translationFr: 'Chapitre du Noble Coran',
    translationEn: 'Chapter of the Noble Quran',
    translationAr: 'أحد فصول القرآن الكريم الـ 114',
    definitionFr:
      'Chacun des 114 chapitres composant le Coran, classés en sourates mecquoises (axées sur la foi) et médinoises (axées sur la vie communautaire et l’éthique).',
    definitionEn:
      'One of the 114 chapters of the Quran, categorized as Makkan (centered on faith and reflection) or Madinan (guiding community life and ethics).',
    definitionAr:
      'طائفة مستقلة من آيات القرآن الكريم عددها 114 سورة، تبدأ بالفاتحة وتنتهي بالناس، وتنقسم إلى مكية ومدنية.',
    aliases: ['Sourate', 'Surah', 'Soura', 'السورة'],
    tags: ['sourate', 'surah', 'coran', 'chapitre'],
    relatedIds: ['ayah', 'tafsir', 'tajwid'],
  },
  {
    id: 'ayah',
    termAr: 'آيَة',
    transliteration: 'Āyah',
    rootAr: 'أ ي ي',
    category: 'Quran & Sunnah',
    categoryFr: 'Coran & Hadith',
    categoryEn: 'Quran & Hadith',
    categoryAr: 'القرآن والحديث',
    translationFr: 'Verset du Coran (« signe »)',
    translationEn: 'Verse of the Quran ("Sign")',
    translationAr: 'آية قرآنية (معناها اللغوي العلامة)',
    definitionFr:
      'Unité textuelle d’une sourate coranique. Le mot signifie également « signe », invitant à méditer chaque passage comme une lumière et une preuve de sagesse.',
    definitionEn:
      'An individual verse within a Quranic Surah. Literally meaning "sign," each Ayah invites contemplation and reflects divine wisdom.',
    definitionAr:
      'جملة أو مقطع من سورة قرآنية، وسميت آية لأنها علامة دالة على صدق الوحي وإعجاز كلام الله، وعدد آيات القرآن 6236 آية.',
    aliases: ['Ayah', 'Ayat', 'Verset', 'آية', 'آيات'],
    tags: ['ayah', 'verset', 'coran', 'signe'],
    relatedIds: ['sourate', 'tafsir', 'tajwid'],
  },
  {
    id: 'tafsir',
    termAr: 'التَّفْسِير',
    transliteration: 'Tafsīr',
    rootAr: 'ف س ر',
    category: 'Quran & Sunnah',
    categoryFr: 'Coran & Hadith',
    categoryEn: 'Quran & Hadith',
    categoryAr: 'القرآن والحديث',
    translationFr: 'Exégèse et explication du Coran',
    translationEn: 'Scholarly Exegesis of the Quran',
    translationAr: 'علم بيان معاني القرآن ومقاصده',
    definitionFr:
      'Discipline savante qui éclaire le sens des versets coraniques à travers le Coran lui-même, les hadiths authentiques, le contexte de révélation et la langue arabe.',
    definitionEn:
      'The scholarly discipline of clarifying Quranic meanings using Quranic cross-references, authentic Hadith, historical context, and classical Arabic.',
    definitionAr:
      'العلم الذي يوضح معاني آيات القرآن وأسباب نزولها وهداياتها اعتماداً على القرآن والسنة وأقوال الصحابة واللغة العربية.',
    aliases: ['Tafsir', 'At-Tafsir', 'التفسير'],
    tags: ['tafsir', 'exegese', 'coran', 'comprehension'],
    relatedIds: ['sourate', 'ayah', 'hadith'],
  },
  {
    id: 'tajwid',
    termAr: 'التَّجْوِيد',
    transliteration: 'Tajwīd',
    rootAr: 'ج و د',
    category: 'Quran & Sunnah',
    categoryFr: 'Coran & Hadith',
    categoryEn: 'Quran & Hadith',
    categoryAr: 'القرآن والحديث',
    translationFr: 'Art et règles de récitation du Coran',
    translationEn: 'Rules of Precise Quranic Recitation',
    translationAr: 'إتقان نطق الحروف ومخارجها عند تلاوة القرآن',
    definitionFr:
      'Ensemble des règles phonétiques donnant à chaque lettre arabe son point d’articulation, ses prolongations et ses pauses afin de préserver la beauté et l’exactitude du Coran.',
    definitionEn:
      'The phonetic rules governing letter articulation, elongations, and pauses so the Quran is recited accurately and melodiously as transmitted.',
    definitionAr:
      'إخراج كل حرف قرآني من مخرجه الصحيح وإعطاؤه حقه من الصفات والمدود لصون اللسان عن اللحن وإبراز جمال التلاوة.',
    aliases: ['Tajwid', 'Tajweed', 'التجويد'],
    tags: ['tajwid', 'recitation', 'coran', 'prononciation'],
    relatedIds: ['sourate', 'ayah'],
  },
  {
    id: 'hadith',
    termAr: 'الحَدِيث',
    transliteration: 'Ḥadīth',
    rootAr: 'ح د ث',
    category: 'Quran & Sunnah',
    categoryFr: 'Coran & Hadith',
    categoryEn: 'Quran & Hadith',
    categoryAr: 'القرآن والحديث',
    translationFr: 'Parole ou acte rapporté du Prophète ﷺ',
    translationEn: 'Recorded Saying or Action of the Prophet ﷺ',
    translationAr: 'ما أُضيف إلى النبي ﷺ من قول أو فعل أو تقرير',
    definitionFr:
      'Deuxième source fondamentale de l’Islam après le Coran, transmise par des chaînes vérifiées (Isnad). Les récits rigoureusement authentifiés sont qualifiés de « Sahih ».',
    definitionEn:
      'The second primary source of Islamic guidance after the Quran, rigorously verified through chains of narration (Isnad), with the highest grade called Sahih.',
    definitionAr:
      'المصدر الثاني للتشريع الإسلامي بعد القرآن الكريم، وقد اعتنى المحدثون بتمحيص أسانيده ومتونه مثل صحيحي البخاري ومسلم.',
    aliases: ['Hadith', 'Hadiths', 'Sahih', 'الحديث'],
    tags: ['hadith', 'sunnah', 'prophete', 'sahih'],
    relatedIds: ['sunna', 'sira', 'tafsir'],
  },
  {
    id: 'sunna',
    termAr: 'السُّنَّة',
    transliteration: 'Sunnah',
    rootAr: 'س ن ن',
    category: 'Quran & Sunnah',
    categoryFr: 'Coran & Hadith',
    categoryEn: 'Quran & Hadith',
    categoryAr: 'القرآن والحديث',
    translationFr: 'Voie vivante et pratiques du Prophète ﷺ',
    translationEn: 'Prophetic Tradition & Way of Life',
    translationAr: 'الهدي العملي والمنهج النبوي الشريف',
    definitionFr:
      'Mise en pratique vivante du Coran illustrée par le Prophète Muhammad ﷺ dans l’adoration, l’éthique familiale et sociale. En Fiqh, désigne aussi les actes recommandés.',
    definitionEn:
      'The lived example of the Prophet Muhammad ﷺ showing how Quranic teachings apply to worship, family, and character; in jurisprudence, also refers to recommended deeds.',
    definitionAr:
      'التطبيق العملي للقرآن في حياة النبي ﷺ وهديه في العبادات والأخلاق، وتُطلق فقهياً كذلك على الأعمال المستحبة.',
    aliases: ['Sunna', 'Sunnah', 'Sounnah', 'السنة'],
    tags: ['sunna', 'sunnah', 'prophete', 'tradition'],
    relatedIds: ['hadith', 'sira', 'ihsan'],
  },
  {
    id: 'sira',
    termAr: 'السِّيرَة النَّبَوِيَّة',
    transliteration: 'Sīrah',
    rootAr: 'س ي ر',
    category: 'Quran & Sunnah',
    categoryFr: 'Coran & Hadith',
    categoryEn: 'Quran & Hadith',
    categoryAr: 'القرآن والحديث',
    translationFr: 'Biographie du Prophète Muhammad ﷺ',
    translationEn: 'Biography of the Prophet Muhammad ﷺ',
    translationAr: 'تاريخ حياة النبي ﷺ ومواقفه وأخلاقه',
    definitionFr:
      'Récit historique et spirituel de la vie du Prophète ﷺ, de La Mecque à l’Hégire vers Médine, éclairant le contexte vécu des versets coraniques et des hadiths.',
    definitionEn:
      'The historical and spiritual biography of the Prophet ﷺ from Makkah through the Hijrah to Madinah, providing living context for the Quran and Hadith.',
    definitionAr:
      'دراسة مسيرة النبي ﷺ منذ مولده وحتى وفاته وما تضمنته من دعوة ورحمة وصبر وحكمة في مكة والمدينة.',
    aliases: ['Sira', 'Seerah', 'Sirah', 'السيرة'],
    tags: ['sira', 'biographie', 'prophete', 'histoire'],
    relatedIds: ['sunna', 'hadith', 'tafsir'],
  },
  {
    id: 'fiqh',
    termAr: 'الفِقْه',
    transliteration: 'Fiqh',
    rootAr: 'ف ق ه',
    category: 'Fiqh',
    categoryFr: 'Jurisprudence (Fiqh)',
    categoryEn: 'Jurisprudence (Fiqh)',
    categoryAr: 'الفقه',
    translationFr: 'Compréhension approfondie et jurisprudence pratique',
    translationEn: 'Deep Understanding & Practical Jurisprudence',
    translationAr: 'العلم بالأحكام الشرعية العملية من أدلتها',
    definitionFr:
      'Science pratique déduisant du Coran et de la Sunna les règles concrètes de l’adoration (prière, jeûne, Zakat) et des interactions humaines dans le respect de la justice et de la facilité.',
    definitionEn:
      'The practical discipline deriving guidelines for worship (prayer, fasting, Zakat) and everyday ethics from the Quran and Sunnah with balance and mercy.',
    definitionAr:
      'معرفة الأحكام الشرعية العملية المكتسبة من أدلتها التفصيلية في العبادات والمعاملات لتحقيق التوازن واليسر والعدل.',
    aliases: ['Fiqh', 'Al-Fiqh', 'الفقه'],
    tags: ['fiqh', 'jurisprudence', 'pratique', 'droit'],
    relatedIds: ['zakat', 'nisab', 'salat'],
  },
];
