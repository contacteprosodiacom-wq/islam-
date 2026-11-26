export type GlossaryCategory = 'worship' | 'sources' | 'faith';

export interface GlossaryEntry {
  id: string;
  term: {
    fr: string;
    en: string;
    ar: string;
  };
  arabic: string;
  transliteration: string;
  category: GlossaryCategory;
  shortDef: {
    fr: string;
    en: string;
    ar: string;
  };
  explanation: {
    fr: string;
    en: string;
    ar: string;
  };
  context: {
    fr: string;
    en: string;
    ar: string;
  };
  relatedIds: string[];
}

export const ISLAMIC_GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    id: 'adhkar',
    term: { fr: 'Adhkar (Dhikr)', en: 'Adhkar (Dhikr)', ar: 'الأذكار (الذكر)' },
    arabic: 'الأَذْكَار',
    transliteration: 'Al-Adhkār / Adh-Dhikr',
    category: 'worship',
    shortDef: {
      fr: 'Formules d’évocation et de rappel d’Allah récitées au quotidien.',
      en: 'Daily remembrances and praises of Allah recited morning, evening, and after prayer.',
      ar: 'صيغ مأثورة لذكر الله وتسبيحه وحمده تُقرأ في الصباح والمساء وبعد الصلاة.',
    },
    explanation: {
      fr: 'Les Adhkar (pluriel de Dhikr) désignent les invocations et louanges authentiques transmises par le Prophète ﷺ, telles que SubhanAllah, Alhamdulillah et Allahu Akbar. Ils apaisent le cœur et maintiennent un lien spirituel constant tout au long de la journée.',
      en: 'Adhkar (plural of Dhikr) are prophetic remembrances and praises such as SubhanAllah, Alhamdulillah, and Allahu Akbar. Practiced consistently, they anchor the heart in tranquility and gratitude throughout the day.',
      ar: 'الأذكار جمع ذِكر، وهي الكلمات والأدعية الثابتة عن النبي ﷺ كالتسبيح والتحميد والتكبير، وتُعدّ حصناً للمسلم وسبباً لطمأنينة القلب ودوام الصلة بالله.',
    },
    context: {
      fr: 'Les plus courants sont les Adhkar du matin (Sabah), du soir (Masa) et d’après les cinq prières.',
      en: 'Most commonly recited after Fajr (morning), after Asr (evening), before sleep, and after obligatory prayers.',
      ar: 'أشهرها أذكار الصباح والمساء وأذكار النوم وما يُقال دبر الصلوات المكتوبة.',
    },
    relatedIds: ['dua', 'salat', 'taqwa'],
  },
  {
    id: 'ayah',
    term: { fr: 'Ayah (Verset)', en: 'Ayah (Verse)', ar: 'آية' },
    arabic: 'آيَة',
    transliteration: 'Āyah (pl. Āyāt)',
    category: 'sources',
    shortDef: {
      fr: 'Unité textuelle du Coran signifiant littéralement « signe » ou « preuve ».',
      en: 'A verse of the Quran, literally meaning a "sign" or "evidence".',
      ar: 'جملة أو مقطع من سورة قرآنية، ومعناها اللغوي العلامة والدليل.',
    },
    explanation: {
      fr: 'Chaque sourate du Coran est composée d’un ensemble d’Ayat (versets). Le mot signifie également « signe miraculeux », rappelant que chaque verset invite à la méditation et témoigne de la sagesse divine.',
      en: 'Each chapter (Surah) of the Quran is composed of individual Ayat (verses). Because the word also means "sign," every verse serves as a pointer to reflection and divine wisdom.',
      ar: 'تتكون كل سورة في القرآن الكريم من مجموعة آيات، وسمّيت آية لأنها علامة دالة على صدق الوحي وإعجاز كلام الله وهدايته.',
    },
    context: {
      fr: 'Le Coran compte 6 236 versets répartis en 114 sourates.',
      en: 'The Quran contains 6,236 verses organized across 114 surahs.',
      ar: 'يضم القرآن الكريم 6236 آية موزعة على 114 سورة.',
    },
    relatedIds: ['sourate', 'tafsir', 'tajwid'],
  },
  {
    id: 'baraka',
    term: { fr: 'Baraka', en: 'Barakah', ar: 'البركة' },
    arabic: 'البَرَكَة',
    transliteration: 'Al-Barakah',
    category: 'faith',
    shortDef: {
      fr: 'Bénédiction divine qui apporte croissance, abondance et bienfait durable.',
      en: 'Divine blessing that brings lasting goodness, growth, and sufficiency.',
      ar: 'نماء الخير وزيادته وثبوته بفضل الله تعالى في الوقت أو الرزق أو العمل.',
    },
    explanation: {
      fr: 'La Baraka est une grâce placée par Allah dans un temps, un bien, une famille ou une action sincère. Grâce à elle, peu de temps ou de ressources produisent des fruits immenses et bénéfiques.',
      en: 'Barakah is the unseen divine blessing Allah places in time, wealth, knowledge, or sincere deeds so that even modest means yield abundant benefit and peace.',
      ar: 'البركة هي الخير الإلهي الذي يطرحه الله في الرزق أو العمر أو العلم، فيبارك القليل ويجعل فيه نفعاً عظيماً وأثراً باقياً.',
    },
    context: {
      fr: 'On la recherche notamment par la sincérité, l’aumône (Sadaqah) et le fait de commencer par « Bismillah ».',
      en: 'Sought through sincerity, charity (Sadaqah), early mornings, and beginning tasks with "Bismillah."',
      ar: 'تُستجلب البركة بالتقوى والصدق والصدقة والبكور والبدء ببسم الله.',
    },
    relatedIds: ['sadaqah', 'taqwa', 'dua'],
  },
  {
    id: 'dua',
    term: { fr: 'Du’a (Invocation)', en: 'Du’a (Supplication)', ar: 'الدعاء' },
    arabic: 'الدُّعَاء',
    transliteration: 'Ad-Duʿāʾ',
    category: 'worship',
    shortDef: {
      fr: 'Dialogue direct et personnel par lequel le croyant demande l’aide et la grâce d’Allah.',
      en: 'Direct, personal supplication calling upon Allah for guidance, mercy, or help.',
      ar: 'مناجاة الله تعالى وسؤاله الخير والرحمة والعون بقلب حاضر.',
    },
    explanation: {
      fr: 'Contrairement à la Salat qui obéit à des horaires et des gestes précis, le Du’a peut être formulé à tout moment, dans n’importe quelle langue et avec ses propres mots. Le Prophète ﷺ a décrit l’invocation comme l’essence même de l’adoration.',
      en: 'Unlike the formal ritual prayer (Salat), Du’a can be offered at any moment, in any language, using prophetic phrases or one’s own words. The Prophet ﷺ called supplication the very essence of worship.',
      ar: 'يختلف الدعاء عن الصلاة بأنه متاح في كل وقت وبأي لغة وصيغة مشروعة، وقد وصفه النبي ﷺ بأنه هو العبادة لما فيه من إظهار الافتقار إلى الله.',
    },
    context: {
      fr: 'Les moments privilégiés incluent la prosternation (Sujud), le dernier tiers de la nuit et entre l’Adhan et l’Iqama.',
      en: 'Especially encouraged during prostration (Sujud), the last third of the night, and when breaking the fast.',
      ar: 'من أوقات الإجابة: السجود، والثلث الأخير من الليل، وبين الأذان والإقامة، وعند الإفطار.',
    },
    relatedIds: ['adhkar', 'salat', 'tawakkul'],
  },
  {
    id: 'hadith',
    term: { fr: 'Hadith', en: 'Hadith', ar: 'الحديث النبوي' },
    arabic: 'الحَدِيث',
    transliteration: 'Al-Ḥadīth',
    category: 'sources',
    shortDef: {
      fr: 'Parole, acte ou approbation rapportés du Prophète Muhammad ﷺ.',
      en: 'Recorded saying, action, or silent approval of the Prophet Muhammad ﷺ.',
      ar: 'ما أُضيف إلى النبي ﷺ من قولٍ أو فعلٍ أو تقريرٍ أو صفة.',
    },
    explanation: {
      fr: 'Les hadiths constituent la deuxième source fondamentale de l’Islam après le Coran. Ils sont évalués par les savants selon la fiabilité de leur chaîne de transmission (Isnad) et de leur texte (Matn), les plus sûrs étant classés « Sahih » (authentiques).',
      en: 'Hadiths form the second primary source of Islamic guidance after the Quran. Scholars verify each report through its chain of narrators (Isnad) and text (Matn), grading rigorously verified reports as Sahih (authentic).',
      ar: 'يمثل الحديث النبوي المصدر الثاني للتشريع الإسلامي بعد القرآن الكريم، وقد اعتنى العلماء بتمحيص أسانيده ومتونه فصنّفوه إلى صحيح وحسن وضعيف.',
    },
    context: {
      fr: 'Les recueils les plus célèbres sont Sahih al-Bukhari et Sahih Muslim.',
      en: 'The two most authoritative collections are Sahih al-Bukhari and Sahih Muslim.',
      ar: 'أشهر دواوين الحديث الصحيح: صحيح البخاري وصحيح مسلم.',
    },
    relatedIds: ['sunna', 'sira', 'tafsir'],
  },
  {
    id: 'hajj',
    term: { fr: 'Hajj (Pèlerinage)', en: 'Hajj (Pilgrimage)', ar: 'الحج' },
    arabic: 'الحَجّ',
    transliteration: 'Al-Ḥajj',
    category: 'worship',
    shortDef: {
      fr: 'Cinquième pilier de l’Islam : le grand pèlerinage à La Mecque.',
      en: 'The fifth Pillar of Islam: the sacred pilgrimage to Makkah during Dhul-Hijjah.',
      ar: 'الركن الخامس من أركان الإسلام، وهو قصد بيت الله الحرام لأداء المناسك في ذي الحجة.',
    },
    explanation: {
      fr: 'Accompli une fois dans la vie par tout musulman qui en a la capacité physique et financière, le Hajj rassemble des millions de fidèles dans une égalité totale. Il culmine par la station sur le mont Arafat et célèbre l’héritage du Prophète Ibrahim (paix sur lui).',
      en: 'Obligatory once in a lifetime for every Muslim who is physically and financially able, Hajj unites believers from across the world in humility and equality, culminating in the Day of Arafah.',
      ar: 'يجب الحج مرةً واحدة في العمر على المسلم المستطيع بدناً ومالاً، وتجتمع فيه الأمة على صعيد واحد في تجرد ومساواة، وأعظم أركانه الوقوف بعرفة.',
    },
    context: {
      fr: 'Le Hajj a lieu chaque année durant le mois lunaire de Dhul-Hijjah et s’achève avec l’Aïd al-Adha.',
      en: 'Performed annually between the 8th and 12th of Dhul-Hijjah, concluding with Eid al-Adha.',
      ar: 'يُؤدى في شهر ذي الحجة من كل عام هجري، ويقترن بيوم النحر وعيد الأضحى.',
    },
    relatedIds: ['shahada', 'qibla', 'sawm'],
  },
  {
    id: 'ihsan',
    term: { fr: 'Ihsan (Excellence)', en: 'Ihsan (Spiritual Excellence)', ar: 'الإحسان' },
    arabic: 'الإِحْسَان',
    transliteration: 'Al-Iḥsān',
    category: 'faith',
    shortDef: {
      fr: 'L’excellence spirituelle : adorer Allah comme si on Le voyait.',
      en: 'Spiritual excellence: worshipping Allah with full awareness as though you see Him.',
      ar: 'أعلى مراتب الدين: أن تعبد الله كأنك تراه، فإن لم تكن تراه فإنه يراك.',
    },
    explanation: {
      fr: 'Dans le célèbre hadith de Jibril, l’Ihsan représente le degré le plus élevé après l’Islam (la pratique) et l’Iman (la foi). Il se traduit aussi par la bienfaisance, le soin et la beauté apportés à chaque action envers Allah et envers autrui.',
      en: 'Defined in the Hadith of Jibril as the highest dimension alongside Islam and Iman, Ihsan combines deep mindfulness of Allah’s presence with excellence, kindness, and care in how one treats all creation.',
      ar: 'يجمع الإحسان بين إتقان العبادة ومراقبة الله في السر والعلن، وبين بذل الخير والرفق والإتقان في معاملة الناس وسائر المخلوقات.',
    },
    context: {
      fr: 'Il inspire autant la concentration dans la prière que la qualité du travail et de la générosité.',
      en: 'Applies equally to presence in worship, integrity in work, and compassion toward others.',
      ar: 'يشمل إتقان العمل، وبرّ الوالدين، والرفق بالضعفاء، والخشوع في العبادة.',
    },
    relatedIds: ['iman', 'taqwa', 'tawhid'],
  },
  {
    id: 'iman',
    term: { fr: 'Iman (La Foi)', en: 'Iman (Faith)', ar: 'الإيمان' },
    arabic: 'الإِيمَان',
    transliteration: 'Al-Īmān',
    category: 'faith',
    shortDef: {
      fr: 'Conviction intérieure profonde reposant sur les six piliers de la foi.',
      en: 'Deep inner conviction rooted in the six articles of Islamic belief.',
      ar: 'التصديق الجازم بالقلب والإقرار باللسان والعمل بالجوارح وفق أركان الإيمان الستة.',
    },
    explanation: {
      fr: 'L’Iman repose sur six piliers : croire en Allah, en Ses anges, en Ses livres révélés, en Ses messagers, au Jour Dernier et au destin (Qadar), dans ce qu’il comporte de bien ou d’épreuve. La foi augmente par les bonnes œuvres et la méditation.',
      en: 'Iman encompasses six articles of faith: belief in Allah, His angels, His revealed scriptures, His messengers, the Last Day, and divine decree (Qadar). It grows through sincere worship, learning, and righteous action.',
      ar: 'يقوم الإيمان على ستة أركان: الإيمان بالله، وملائكته، وكتبه، ورسله، واليوم الآخر، والقدر خيره وشره، وهو يزيد بالطاعة والعلم النافع.',
    },
    context: {
      fr: 'Dans la tradition islamique, l’Iman se nourrit de la lecture du Coran et de l’invocation.',
      en: 'Nurtured daily through reciting the Quran, remembrance, and virtuous character.',
      ar: 'يتجدد الإيمان بتلاوة القرآن وذكر الله ومجالسة الصالحين.',
    },
    relatedIds: ['tawhid', 'ihsan', 'taqwa'],
  },
  {
    id: 'nisab',
    term: { fr: 'Nisab', en: 'Nisab', ar: 'النصاب' },
    arabic: 'النِّصَاب',
    transliteration: 'An-Niṣāb',
    category: 'worship',
    shortDef: {
      fr: 'Seuil minimal de richesse à partir duquel la Zakat devient obligatoire.',
      en: 'The minimum wealth threshold above which Zakat becomes obligatory.',
      ar: 'الحد الأدنى من المال الذي تجب فيه الزكاة إذا حال عليه الحول الهجري.',
    },
    explanation: {
      fr: 'Le Nisab correspond traditionnellement à la valeur de 85 grammes d’or pur ou 595 grammes d’argent. Si l’épargne nette d’une personne atteint ou dépasse ce seuil pendant une année lunaire complète (Hawl), elle s’acquitte de 2,5 % au titre de la Zakat.',
      en: 'Nisab is benchmarked to the market value of 85 grams of gold or 595 grams of silver. When net savings remain at or above this level for one lunar year (Hawl), 2.5% is given as Zakat.',
      ar: 'يُقدَّر النصاب بقيمة 85 غراماً من الذهب الخالص أو 595 غراماً من الفضة؛ فمن ملك هذا القدر أو أكثر لمدة عام هجري كامل وجبت عليه الزكاة بنسبة 2.5%.',
    },
    context: {
      fr: 'Vous pouvez calculer votre seuil actuel directement depuis la page Calculateur de Zakat.',
      en: 'You can check whether your savings meet the threshold using the Zakat Calculator page.',
      ar: 'يمكنك حساب نصابك ومقدار زكاتك بدقة من خلال صفحة حاسبة الزكاة في التطبيق.',
    },
    relatedIds: ['zakat', 'sadaqah'],
  },
  {
    id: 'qibla',
    term: { fr: 'Qibla', en: 'Qibla', ar: 'القبلة' },
    arabic: 'القِبْلَة',
    transliteration: 'Al-Qiblah',
    category: 'worship',
    shortDef: {
      fr: 'Direction de la Kaaba à La Mecque vers laquelle les musulmans s’orientent pour prier.',
      en: 'The direction of the Kaaba in Makkah that Muslims face during prayer.',
      ar: 'اتجاه الكعبة المشرفة في مكة المكرمة التي يتوجه إليها المسلمون في صلاتهم.',
    },
    explanation: {
      fr: 'Où qu’ils se trouvent sur Terre, les musulmans se tournent vers un point unique — la Kaaba — lors de la prière rituelle (Salat). Cette orientation commune symbolise l’unité spirituelle de toute la communauté autour du Dieu Unique.',
      en: 'Wherever Muslims are in the world, they face the sacred Kaaba in Makkah during Salat. This shared orientation expresses the spiritual unity of believers worshipping the One God.',
      ar: 'يتجه المسلمون في مشارق الأرض ومغاربها نحو الكعبة المشرفة عند أداء الصلاة، مما يجسد وحدة الأمة وتوجهها الخالص لله الواحد.',
    },
    context: {
      fr: 'Dans une mosquée, la direction de la Qibla est indiquée par une niche appelée le Mihrab.',
      en: 'Inside a mosque, the Qibla wall is marked by a curved niche known as the Mihrab.',
      ar: 'يُشار إلى جهة القبلة داخل المسجد بواسطة المحراب.',
    },
    relatedIds: ['salat', 'hajj'],
  },
  {
    id: 'sadaqah',
    term: { fr: 'Sadaqah (Aumône)', en: 'Sadaqah (Voluntary Charity)', ar: 'الصدقة' },
    arabic: 'الصَّدَقَة',
    transliteration: 'Aṣ-Ṣadaqah',
    category: 'worship',
    shortDef: {
      fr: 'Acte de générosité volontaire accompli par amour d’Allah, matériel ou moral.',
      en: 'Voluntary charity or any selfless act of kindness offered for Allah’s sake.',
      ar: 'كل ما يُبذل تطوعاً لوجه الله من مال أو معروف أو كلمة طيبة.',
    },
    explanation: {
      fr: 'Contrairement à la Zakat obligatoire, la Sadaqah n’a ni montant minimal ni date fixe. Elle inclut le don financier mais aussi un sourire, un conseil utile, ou un puits creusé dont le bénéfice perdure (Sadaqah Jariyah, aumône continue).',
      en: 'Unlike obligatory Zakat, Sadaqah has no minimum amount or fixed schedule. It encompasses financial giving as well as a warm smile, removing harm from a road, or funding lasting projects like clean water wells (Sadaqah Jariyah).',
      ar: 'تشمل الصدقة إنفاق المال تطوعاً كما تشمل التبسم وإماطة الأذى وإعانة المحتاج، وأفضلها الصدقة الجارية التي يستمر نفعها كسقيا الماء وبناء المساجد.',
    },
    context: {
      fr: 'La Sadaqah Jariyah continue de rapporter des récompenses tant que les gens en bénéficient.',
      en: 'Ongoing charity (Sadaqah Jariyah) continues to earn reward for as long as people benefit from it.',
      ar: 'الصدقة الجارية يستمر أجرها للمتصدق حتى بعد وفاته ما دام الناس ينتفعون بها.',
    },
    relatedIds: ['zakat', 'baraka', 'ihsan'],
  },
  {
    id: 'salat',
    term: { fr: 'Salat (Prière)', en: 'Salat (Ritual Prayer)', ar: 'الصلاة' },
    arabic: 'الصَّلَاة',
    transliteration: 'Aṣ-Ṣalāh',
    category: 'worship',
    shortDef: {
      fr: 'Deuxième pilier de l’Islam : les cinq prières quotidiennes à heures fixes.',
      en: 'The second Pillar of Islam: the five daily prayers performed at prescribed times.',
      ar: 'الركن الثاني من أركان الإسلام، وهي خمس صلوات مفروضة في اليوم والليلة.',
    },
    explanation: {
      fr: 'Les cinq prières quotidiennes — Fajr, Dhuhr, Asr, Maghrib et Isha — rythment la journée du croyant. Précédée des ablutions (Wudu) et orientée vers la Qibla, la Salat unit récitation du Coran, inclinaison et prosternation dans un moment d’apaisement.',
      en: 'The five daily prayers—Fajr, Dhuhr, Asr, Maghrib, and Isha—structure the believer’s day. Performed after ablution (Wudu) facing the Qibla, Salat combines Quranic recitation, bowing, and prostration in mindful devotion.',
      ar: 'الصلوات الخمس هي الفجر والظهر والعصر والمغرب والعشاء، وتُؤدى بعد الوضوء واستقبال القبلة، وهي عمود الدين وصلة يومية متجددة بين العبد وربه.',
    },
    context: {
      fr: 'Retrouvez les horaires précis pour votre ville dans la section Horaires de Prière.',
      en: 'You can track exact daily prayer times for your city on the Prayer Times page.',
      ar: 'يمكنك متابعة مواقيت الصلوات الخمس لمدينتك من صفحة أوقات الصلاة.',
    },
    relatedIds: ['wudu', 'qibla', 'adhkar', 'shahada'],
  },
  {
    id: 'sawm',
    term: { fr: 'Sawm (Jeûne)', en: 'Sawm (Fasting)', ar: 'الصوم' },
    arabic: 'الصَّوْم',
    transliteration: 'Aṣ-Ṣawm',
    category: 'worship',
    shortDef: {
      fr: 'Quatrième pilier de l’Islam : le jeûne de l’aube au coucher du soleil durant Ramadan.',
      en: 'The fourth Pillar of Islam: fasting from dawn to sunset during the month of Ramadan.',
      ar: 'الركن الرابع من أركان الإسلام، وهو الإمساك عن المفطرات من الفجر إلى غروب الشمس في رمضان.',
    },
    explanation: {
      fr: 'Durant le mois béni de Ramadan, les croyants s’abstiennent de manger et de boire du Fajr au Maghrib, tout en veillant à la maîtrise de soi, à la patience et à la générosité. Le jeûne développe la piété (Taqwa) et la solidarité envers les plus démunis.',
      en: 'During Ramadan, Muslims abstain from food and drink from dawn (Fajr) until sunset (Maghrib) while cultivating patience, self-discipline, and empathy for those in need. Its central spiritual aim is developing Taqwa (God-consciousness).',
      ar: 'يمسك الصائم عن الطعام والشراب من طلوع الفجر حتى غروب الشمس مع حفظ اللسان والجوارح، لتربية النفس على التقوى والصبر والشعور بالمحتاجين.',
    },
    context: {
      fr: 'Le repas d’avant l’aube s’appelle le Suhoor et la rupture du jeûne au coucher du soleil l’Iftar.',
      en: 'The pre-dawn meal is called Suhoor, and the sunset meal breaking the fast is Iftar.',
      ar: 'تُعرف وجبة ما قبل الفجر بالسحور، ووجبة كسر الصيام عند المغرب بالإفطار.',
    },
    relatedIds: ['taqwa', 'zakat', 'sadaqah'],
  },
  {
    id: 'shahada',
    term: { fr: 'Shahada (Attestation de foi)', en: 'Shahada (Testimony of Faith)', ar: 'الشهادتان' },
    arabic: 'الشَّهَادَة',
    transliteration: 'Ash-Shahādah',
    category: 'worship',
    shortDef: {
      fr: 'Premier pilier de l’Islam : attester l’unicité d’Allah et la mission du Prophète ﷺ.',
      en: 'The first Pillar of Islam: testifying to the oneness of Allah and the prophethood of Muhammad ﷺ.',
      ar: 'الركن الأول من أركان الإسلام: شهادة أن لا إله إلا الله وأن محمداً رسول الله.',
    },
    explanation: {
      fr: 'Prononcée avec conviction — « Ash-hadu an la ilaha illa Allah, wa ash-hadu anna Muhammadan rasulu Allah » — la Shahada exprime l’engagement fondamental du musulman : n’adorer qu’Allah l’Unique et suivre l’enseignement du dernier messager ﷺ.',
      en: 'Spoken with sincerity—“I bear witness that there is no deity worthy of worship except Allah, and I bear witness that Muhammad is the Messenger of Allah”—the Shahada is the gateway and foundation of Islamic faith.',
      ar: 'هي أساس الإسلام وبوابة الدخول فيه، وتعني إفراد الله وحده بالعبادة واتباع هدي نبيه محمد ﷺ بصدق ويقين.',
    },
    context: {
      fr: 'Elle est répétée dans l’appel à la prière (Adhan) ainsi qu’à la fin de chaque prière.',
      en: 'Recited daily in the call to prayer (Adhan) and during the seated portion (Tashahhud) of every prayer.',
      ar: 'تُرفع يومياً في الأذان والإقامة وتُقرأ في التشهد أثناء كل صلاة.',
    },
    relatedIds: ['tawhid', 'iman', 'salat'],
  },
  {
    id: 'sira',
    term: { fr: 'Sira (Biographie prophétique)', en: 'Seerah (Prophetic Biography)', ar: 'السيرة النبوية' },
    arabic: 'السِّيرَة النَّبَوِيَّة',
    transliteration: 'As-Sīrah an-Nabawiyyah',
    category: 'sources',
    shortDef: {
      fr: 'Récit historique et spirituel de la vie du Prophète Muhammad ﷺ.',
      en: 'The historical and spiritual biography of the Prophet Muhammad ﷺ.',
      ar: 'دراسة حياة النبي محمد ﷺ ومواقفه وأخلاقه ودعوته منذ مولده حتى وفاته.',
    },
    explanation: {
      fr: 'La Sira retrace les étapes majeures de la vie du Prophète ﷺ — de sa naissance à La Mecque à l’Hégire vers Médine, ses épreuves, sa miséricorde et ses enseignements. Elle permet de replacer les versets coraniques et les hadiths dans leur contexte vécu.',
      en: 'Seerah chronicles the life of the Prophet ﷺ—from his early years in Makkah and the Hijrah to Madinah to his leadership, mercy, and character—giving vital historical context to the Quran and Hadith.',
      ar: 'توثق السيرة النبوية مسيرة النبي ﷺ في مكة والمدينة، وتُبرز رحمته وحكمته وصبره، كما تساعد على فهم سياق نزول الآيات والوقائع التاريخية.',
    },
    context: {
      fr: 'Explorez les récits prophétiques dans la section Prophètes et testez vos connaissances dans les Quiz Sira.',
      en: 'Explore prophetic stories on the Prophets page and test your knowledge in the Sira Quizzes.',
      ar: 'يمكنك تصفح قصص الأنبياء واختبار معلوماتك في مسابقات السيرة داخل التطبيق.',
    },
    relatedIds: ['sunna', 'hadith', 'tafsir'],
  },
  {
    id: 'sourate',
    term: { fr: 'Sourate (Chapitre)', en: 'Surah (Chapter)', ar: 'السورة' },
    arabic: 'السُّورَة',
    transliteration: 'As-Sūrah',
    category: 'sources',
    shortDef: {
      fr: 'Chacun des 114 chapitres qui composent le Noble Coran.',
      en: 'One of the 114 chapters that make up the Noble Quran.',
      ar: 'طائفة مستقلة من آيات القرآن الكريم لها مطلع ومقطع، وعددها 114 سورة.',
    },
    explanation: {
      fr: 'Les sourates varient en longueur, de la plus courte (Al-Kawthar, 3 versets) à la plus longue (Al-Baqarah, 286 versets). On distingue les sourates mecquoises, révélées avant l’Hégire et centrées sur la foi, des sourates médinoises, axées sur la vie communautaire et l’éthique.',
      en: 'Surahs range in length from 3 verses (Al-Kawthar) to 286 verses (Al-Baqarah). They are classified as Makkan (revealed before the Hijrah, focusing on faith and reflection) or Madinan (focusing on community life, ethics, and guidance).',
      ar: 'تتفاوت السور طولاً وقصراً من ثلاث آيات كسورة الكوثر إلى 286 آية كسورة البقرة، وتنقسم إلى سور مكية تُركز على العقيدة وأخرى مدنية تفصّل التشريعات.',
    },
    context: {
      fr: 'La première sourate, Al-Fatiha (« L’Ouverture »), est récitée dans chaque unité de prière.',
      en: 'The opening chapter, Al-Fatihah, is recited in every unit (Rak’ah) of daily prayer.',
      ar: 'سورة الفاتحة هي فاتحة الكتاب وتُقرأ في كل ركعة من ركعات الصلاة.',
    },
    relatedIds: ['ayah', 'tafsir', 'tajwid'],
  },
  {
    id: 'sunna',
    term: { fr: 'Sunna', en: 'Sunnah', ar: 'السنة النبوية' },
    arabic: 'السُّنَّة',
    transliteration: 'As-Sunnah',
    category: 'sources',
    shortDef: {
      fr: 'Voie vivante, pratiques et enseignements exemplaires du Prophète Muhammad ﷺ.',
      en: 'The lived example, traditions, and teachings of the Prophet Muhammad ﷺ.',
      ar: 'الهدي العملي والمنهج النبوي الثابت عن رسول الله ﷺ في العبادة والأخلاق.',
    },
    explanation: {
      fr: 'La Sunna montre comment mettre concrètement en pratique les principes du Coran : comment prier, jeûner, traiter sa famille, ses voisins et toute la création avec bienveillance. En droit islamique, elle désigne aussi les actes recommandés qui apportent un surcroît de récompense.',
      en: 'The Sunnah shows how Quranic guidance is lived out in practice—how to pray, fast, show kindness to family and neighbors, and act with justice. In Islamic jurisprudence, it also refers to recommended practices beyond obligations.',
      ar: 'تُبيّن السنة النبوية التطبيق العملي للقرآن الكريم في العبادات والمعاملات والأخلاق، وتُطلق أيضاً على الأعمال المستحبة التي يثاب فاعلها ولا يأثم تاركها.',
    },
    context: {
      fr: 'Parmi les Sunnas quotidiennes faciles : sourire, saluer par « As-salamu alaykum » et manger de la main droite.',
      en: 'Simple daily Sunnahs include greeting with "As-salamu alaykum," smiling, and speaking gently.',
      ar: 'من السنن اليومية اليسيرة: إفشاء السلام، والتبسم في وجه الآخرين، والتيامن في الطعام.',
    },
    relatedIds: ['hadith', 'sira', 'ihsan'],
  },
  {
    id: 'tafsir',
    term: { fr: 'Tafsir (Exégèse)', en: 'Tafsir (Exegesis)', ar: 'التفسير' },
    arabic: 'التَّفْسِير',
    transliteration: 'At-Tafsīr',
    category: 'sources',
    shortDef: {
      fr: 'Science consacrée à l’explication et à la compréhension des sens du Coran.',
      en: 'The scholarly discipline of explaining and illuminating the meanings of the Quran.',
      ar: 'العلم الذي يُعنى ببيان معاني آيات القرآن الكريم ومقاصدها وأسباب نزولها.',
    },
    explanation: {
      fr: 'Le Tafsir éclaire les versets en s’appuyant sur d’autres passages du Coran, les explications du Prophète ﷺ, la compréhension des Compagnons et la richesse de la langue arabe. Il aide le lecteur à saisir les leçons profondes sans erreur d’interprétation.',
      en: 'Tafsir clarifies Quranic verses using cross-references within the Quran, explanations from the Prophet ﷺ and his Companions, historical context, and classical Arabic linguistics.',
      ar: 'يعتمد التفسير الموثوق على تفسير القرآن بالقرآن وبالسنة الصحيحة وأقوال الصحابة ودلالات اللغة العربية لفهم المراد الإلهي على وجه سليم.',
    },
    context: {
      fr: 'Des exégèses reconnues incluent celles d’Ibn Kathir, d’At-Tabari et d’As-Sa’di.',
      en: 'Widely read classical and accessible commentaries include Tafsir Ibn Kathir and Tafsir al-Sa’di.',
      ar: 'من أشهر كتب التفسير الموثوقة: تفسير الطبري، وتفسير ابن كثير، وتفسير السعدي.',
    },
    relatedIds: ['ayah', 'sourate', 'hadith'],
  },
  {
    id: 'tajwid',
    term: { fr: 'Tajwid', en: 'Tajweed', ar: 'التجويد' },
    arabic: 'التَّجْوِيد',
    transliteration: 'At-Tajwīd',
    category: 'sources',
    shortDef: {
      fr: 'Art et règles de prononciation soignée lors de la récitation du Coran.',
      en: 'The rules of precise pronunciation and cadence in reciting the Quran.',
      ar: 'إخراج كل حرف قرآني من مخرجه الصحيح وإعطاؤه حقه من الصفات والمدود.',
    },
    explanation: {
      fr: 'Issu d’une racine signifiant « embellir et parfaire », le Tajwid veille à donner à chaque lettre arabe son point d’articulation, ses prolongations (Madd) et ses pauses appropriées, préservant ainsi la beauté sonore et l’exactitude du sens.',
      en: 'Derived from the root meaning "to improve and perfect," Tajweed governs letter articulation points, elongation (Madd), and proper stops so the Quran is recited accurately and melodiously as transmitted.',
      ar: 'يهدف علم التجويد إلى صون اللسان عن الخطأ في تلاوة كتاب الله وإبراز جماله الصوتي كما نزل وتلقّاه القراء بالسند المتصل.',
    },
    context: {
      fr: 'Écouter des récitateurs reconnus dans la page Coran aide beaucoup à acquérir le rythme du Tajwid.',
      en: 'Listening closely to master reciters on the Quran page is one of the best ways to train your ear.',
      ar: 'يساعد الاستماع المتكرر للقراء المتقنين في صفحة القرآن على تحسين التلاوة والتجويد.',
    },
    relatedIds: ['sourate', 'ayah'],
  },
  {
    id: 'taqwa',
    term: { fr: 'Taqwa (Piété vigilante)', en: 'Taqwa (God-Consciousness)', ar: 'التقوى' },
    arabic: 'التَّقْوَى',
    transliteration: 'At-Taqwā',
    category: 'faith',
    shortDef: {
      fr: 'Conscience constante d’Allah qui guide vers le bien et protège des égarements.',
      en: 'Mindful awareness of Allah that inspires uprightness and guards against harm.',
      ar: 'وقاية النفس بطاعة الله واجتناب معاصيه مع استشعار مراقبته في كل حال.',
    },
    explanation: {
      fr: 'Souvent traduite par « piété », la Taqwa signifie littéralement « se prémunir ». Elle consiste à agir avec lucidité, intégrité et humilité en gardant Allah présent dans son cœur, aussi bien en public que dans la solitude.',
      en: 'Often translated as piety or mindfulness, Taqwa literally means placing a shield between oneself and what harms the soul. It fosters integrity, humility, and ethical awareness in both private and public life.',
      ar: 'التقوى هي أن يجدك الله حيث أمرك ولا يفتقدك في طاعته، وأن تجعل بينك وبين ما يضرك في دينك ودنياك وقايةً من الخشية والعمل الصالح.',
    },
    context: {
      fr: 'Le Coran présente la Taqwa comme la véritable mesure de noblesse auprès d’Allah (Sourate 49, verset 13).',
      en: 'The Quran teaches that Taqwa—not status or lineage—is the true measure of honor before Allah (49:13).',
      ar: 'جعل الله التقوى ميزان التفاضل الحقيقي بين الناس: ﴿إِنَّ أَكْرَمَكُمْ عِندَ اللَّهِ أَتْقَاكُمْ﴾.',
    },
    relatedIds: ['ihsan', 'iman', 'sawm', 'tawakkul'],
  },
  {
    id: 'tawakkul',
    term: { fr: 'Tawakkul (Confiance en Allah)', en: 'Tawakkul (Reliance on Allah)', ar: 'التوكل' },
    arabic: 'التَّوَكُّل',
    transliteration: 'At-Tawakkul',
    category: 'faith',
    shortDef: {
      fr: 'Faire tous les efforts nécessaires tout en remettant sereinement le résultat à Allah.',
      en: 'Taking responsible action while placing complete trust in Allah for the outcome.',
      ar: 'صدق اعتماد القلب على الله في جلب المنافع ودفع المضار مع الأخذ بالأسباب المشروعة.',
    },
    explanation: {
      fr: 'Le Tawakkul n’est jamais de la passivité : selon la célèbre parole prophétique « Attache ta chamelle, puis place ta confiance en Allah », il associe l’effort concret, la préparation sérieuse et la sérénité du cœur face à ce qui dépasse notre contrôle.',
      en: 'Tawakkul is never passive resignation. Guided by the prophetic counsel "Tie your camel first, then trust in Allah," it pairs diligent effort with inner peace regarding outcomes beyond human control.',
      ar: 'ليس التوكل تواكلاً ولا تركاً للعمل، بل هو جمعٌ متوازن بين بذل الأسباب بإتقان وتفويض النتائج إلى الله برضا وطمأنينة.',
    },
    context: {
      fr: 'Il apporte un grand apaisement face à l’anxiété, aux décisions importantes et aux épreuves.',
      en: 'A powerful antidote to anxiety when facing major decisions, uncertainty, or hardship.',
      ar: 'يمنح التوكل سكينةً عميقةً للقلب عند الشدائد وعند الإقدام على القرارات المهمة.',
    },
    relatedIds: ['dua', 'taqwa', 'iman'],
  },
  {
    id: 'tawhid',
    term: { fr: 'Tawhid (Unicité d’Allah)', en: 'Tawhid (Oneness of Allah)', ar: 'التوحيد' },
    arabic: 'التَّوْحِيد',
    transliteration: 'At-Tawḥīd',
    category: 'faith',
    shortDef: {
      fr: 'Principe central de l’Islam : Allah est Unique dans Sa Seigneurie, Son adoration et Ses noms.',
      en: 'The core principle of Islam: affirming the absolute Oneness of Allah.',
      ar: 'إفراد الله تعالى بالربوبية والألوهية والأسماء والصفات، وهو أصل الإسلام وأساسه.',
    },
    explanation: {
      fr: 'Le Tawhid affirme qu’Allah est le seul Créateur, Pourvoyeur et Souverain de l’univers, qu’Il est le seul digne d’adoration et qu’aucune créature ne Lui est semblable. La sourate Al-Ikhlas (n° 112) en offre l’expression la plus pure et la plus concise.',
      en: 'Tawhid affirms that Allah alone is Creator and Sustainer, alone worthy of worship, and uniquely perfect in His names and attributes without partner or equal. Surah Al-Ikhlas (Chapter 112) captures its essence.',
      ar: 'التوحيد هو رسالة جميع الأنبياء والمرسلين، ويقوم على الإقرار بأن الله وحده الخالق المدبّر، والمستحق للعبادة دون سواه، كما لخّصته سورة الإخلاص.',
    },
    context: {
      fr: 'Tous les piliers de la foi et de la pratique reposent sur ce fondement unique.',
      en: 'Every pillar of belief and act of worship flows directly from Tawhid.',
      ar: 'كل العبادات والشرائع في الإسلام تنبثق من هذا الأصل العظيم.',
    },
    relatedIds: ['shahada', 'iman', 'ihsan'],
  },
  {
    id: 'wudu',
    term: { fr: 'Wudu (Ablutions)', en: 'Wudu (Ablution)', ar: 'الوضوء' },
    arabic: 'الوُضُوء',
    transliteration: 'Al-Wuḍūʾ',
    category: 'worship',
    shortDef: {
      fr: 'Purification rituelle à l’eau claire effectuée avant la prière.',
      en: 'Ritual washing with clean water performed before prayer and touching the Mushaf.',
      ar: 'طهارة مائية مخصوصة لأعضاء محددة بنية التعبد قبل أداء الصلاة.',
    },
    explanation: {
      fr: 'Le Wudu consiste à laver successivement les mains, la bouche, le nez, le visage, les avant-bras jusqu’aux coudes, à passer les mains humides sur la tête et les oreilles, puis à laver les pieds jusqu’aux chevilles. Il prépare à la fois le corps et l’esprit à se présenter devant Allah.',
      en: 'Wudu involves washing the hands, mouth, nose, face, and arms to the elbows, wiping the head and ears, and washing the feet to the ankles. Beyond physical cleanliness, it marks a mindful transition from daily noise into prayer.',
      ar: 'يتضمن الوضوء غسل الوجه واليدين إلى المرفقين ومسح الرأس وغسل الرجلين إلى الكعبين مع النية والترتيب، وهو مفتاح الصلاة وطهارة للبدن والروح.',
    },
    context: {
      fr: 'En cas d’absence d’eau ou d’empêchement médical, l’Islam facilite la pratique via le Tayammum (ablution sèche).',
      en: 'When water is unavailable or harmful for health reasons, dry ablution (Tayammum) is permitted.',
      ar: 'عند فقد الماء أو العجز عن استعماله شرع الله التيمم تيسيراً ورحمةً.',
    },
    relatedIds: ['salat', 'qibla'],
  },
  {
    id: 'zakat',
    term: { fr: 'Zakat (Aumône légale)', en: 'Zakat (Obligatory Almsgiving)', ar: 'الزكاة' },
    arabic: 'الزَّكَاة',
    transliteration: 'Az-Zakāh',
    category: 'worship',
    shortDef: {
      fr: 'Troisième pilier de l’Islam : contribution annuelle obligatoire de 2,5 % pour les bénéficiaires.',
      en: 'The third Pillar of Islam: an annual 2.5% obligatory share of qualifying wealth for those in need.',
      ar: 'الركن الثالث من أركان الإسلام، وهي حق مالي سنوي مقدّر بنسبة 2.5% يُصرف للمستحقين.',
    },
    explanation: {
      fr: 'Le mot Zakat signifie à la fois « purification » et « croissance ». Versée chaque année par les personnes dont l’épargne dépasse le Nisab, elle purifie les biens, lutte contre la précarité et renforce la justice sociale au sein de la communauté.',
      en: 'Literally meaning both "purification" and "growth," Zakat is due annually from Muslims whose net savings exceed the Nisab threshold for a lunar year. It purifies wealth while sustaining dignity and social solidarity.',
      ar: 'تعني الزكاة الطهارة والنماء، وهي فريضة سنوية على من بلغ ماله النصاب وحال عليه الحول، وتُصرف في المصارف الثمانية المذكورة في القرآن لتعزيز التكافل الاجتماعي.',
    },
    context: {
      fr: 'Utilisez le Calculateur de Zakat du site pour estimer précisément votre montant annuel.',
      en: 'Use the built-in Zakat Calculator page to compute your annual obligation clearly.',
      ar: 'يمكنك الاستعانة بحاسبة الزكاة في التطبيق لتقدير زكاة أموالك بسهولة.',
    },
    relatedIds: ['nisab', 'sadaqah', 'baraka'],
  },
];
