/* ==========================================================================
   Khadamati · خدماتي — assistant brain
   Self-contained, network-free intent engine for the floating AI assistant.
   It knows the whole Khadamati app (workers, categories, prices, booking,
   نظم وقتك, Police AI, languages) and ALWAYS answers from local data:
   - it never depends on a backend being available,
   - it remembers the conversation context,
   - it never just repeats the greeting and never just says "I do not know":
     when unsure it asks a clear, useful clarifying question.
   ========================================================================== */

export const CATEGORIES = [
  { key: "Plombier", labels: { ar: "سباك", fr: "Plombier", en: "Plumber" }, keywords: ["سباك", "سبّاك", "بلومبي", "ماء", "تسرب", "plombier", "plomb", "plumber"] },
  { key: "Electricien", labels: { ar: "كهربائي", fr: "Électricien", en: "Electrician" }, keywords: ["كهربائي", "كهربا", "الكهرباء", "ضو", "electricien", "electrician", "electric"] },
  { key: "Climatisation", labels: { ar: "تكييف", fr: "Climatisation", en: "Air conditioning" }, keywords: ["تكييف", "مكيف", "كليم", "clim", "climatisation", "air condition"] },
  { key: "Coiffeur", labels: { ar: "حلاق", fr: "Coiffeur", en: "Barber" }, keywords: ["حلاق", "قصة", "شعر", "coiffeur", "coiff", "barber", "hair"] },
  { key: "Lavage", labels: { ar: "غسيل السيارات", fr: "Lavage auto", en: "Car wash" }, keywords: ["غسيل", "غسل", "lavage", "car wash", "wash"] },
  { key: "Dépannage", labels: { ar: "تصليح", fr: "Dépannage", en: "Repairs" }, keywords: ["تصليح", "ديباناج", "depannage", "dépannage", "repair"] },
  { key: "Livraison", labels: { ar: "توصيل", fr: "Livraison", en: "Delivery" }, keywords: ["توصيل", "livraison", "delivery"] },
  { key: "Menuisier", labels: { ar: "نجار", fr: "Menuisier", en: "Carpenter" }, keywords: ["نجار", "نجارة", "menuisier", "carpenter", "wood"] },
];

export const CITIES = [
  { keys: ["الجزائر", "الجزاير", "العاصمة", "alger", "algiers"], labels: { ar: "الجزائر", fr: "Alger", en: "Algiers" } },
  { keys: ["وهران", "oran"], labels: { ar: "وهران", fr: "Oran", en: "Oran" } },
  { keys: ["أدرار", "ادرار", "adrar"], labels: { ar: "أدرار", fr: "Adrar", en: "Adrar" } },
];

// Local fallback so the assistant always has workers to talk about.
const DEFAULT_WORKERS = [];

const STRINGS = {
  ar: {
    hello: "السلام عليكم، مرحبا بيك في خدماتي.",
    askService: "واش تحتاج اليوم؟ قولي الخدمة ولا اختار من الليستة.",
    servicesIntro: "هذي هي الخدمات اللي عندنا:",
    suggestPrefix: "نقترحلك هذا الحرفي:",
    askLike: "يعجبك هذا ولا نحوس لك على واحد آخر؟",
    pickOne: "تحب نقترحلك واحد منهم؟",
    didntGet: "ما فهمتش بالضبط، بصح هذي الخدمات المتوفرة عندنا:",
    noWorkers: "دابا ما لقيناش حرفيين متاحين، عاود جرّب من بعد شوية.",
  },
  fr: {
    hello: "Bonjour, bienvenue sur Khadamati.",
    askService: "De quel service avez-vous besoin ? Dites-le ou choisissez dans la liste.",
    servicesIntro: "Voici nos services :",
    suggestPrefix: "Je vous propose :",
    askLike: "Celui-ci vous plaît, ou j'en cherche un autre ?",
    pickOne: "Voulez-vous que je vous en propose un ?",
    didntGet: "Je n'ai pas tout compris, mais voici nos services :",
    noWorkers: "Aucun artisan disponible pour le moment, réessayez plus tard.",
  },
  en: {
    hello: "Hello, welcome to Khadamati.",
    askService: "What do you need today? Tell me or choose from the list.",
    servicesIntro: "Here are our services:",
    suggestPrefix: "I suggest:",
    askLike: "Do you like this one, or should I find another?",
    pickOne: "Would you like me to suggest one?",
    didntGet: "I did not quite get that, but here are our services:",
    noWorkers: "No craftsmen available right now, please try again later.",
  },
};

const KB = {
  ar: {
    booking: [
      "الحجز عندنا بسيط:",
      "1) إذا ما عندكش حساب، اضغط «حسابي» ← «تسجيل الدخول» أو «إنشاء حساب» (مجاني).",
      "2) اختار الحرفي من «الحرفيين» أو البحث، وافتح ملفه.",
      "3) اضغط «احجز الآن» واملا: الاسم، رقم الهاتف، العنوان، التاريخ والوقت.",
      "4) أكّد الحجز، ويوصلك رقم متابعة باش تتبع طلبك.",
    ],
    register: [
      "باش تسجّل كحرفي خطوة بخطوة: ١) من الرئيسية اضغط الزر الكبير «تسجيل كمهني».",
      "٢) عمّر ٤ خانات فقط: الاسم، المهنة (اكتب أي مهنة)، الولاية، ورقم الهاتف.",
      "٣) اضغط «التالي»، واختار صورة تقدر تخفيها، ولا «تخطى الصورة».",
      "٤) اضغط «سجلني». إذا كان مبلغ الدخول موقوف من المسؤول، ملفك يبان للزوار فوراً، ورقمك ما يبانش.",
      "٥) إذا فعّل المسؤول مبلغ الدخول، تدفع مبلغاً صغيراً مرة واحدة فقط عند أول دخول؛ قبل الدفع يبقى ملفك مخفياً والذكاء الاصطناعي متوقف، وبعد الدفع يبان ويشتغل. الزبائن مجانيون ١٠٠٪.",
      "راك سجلت، مرحبا بيك. أول ما يطلبك زبون نعلموك هنا.",
    ],
    cancel: [
      "باش تلغي ولا تبدّل حجزك:",
      "1) ارجع لملف الحرفي ولا لصفحة الحجز.",
      "2) عاود أكّد حجز جديد بالوقت اللي يناسبك.",
      "الحجز مباشر وسهل، وتقدر تعاود تتصل بالحرفي على واتساب.",
    ],
    timeOrg: [
      "«نظم وقتك» صفحة تعاونك ترتّب نهارك بين العمل، الصلاة والراحة.",
      "تزيد وقتك (مثلاً: زيارة حرفي)، تحفظه، وتقدر تسقسّي مساعد الوقت لي ينصحك بالصوت.",
      "تلقاها في الشريط السفلي: «نظم وقتك».",
    ],
    police: [
      "«Police AI» هي شرطة خدماتي الذكية.",
      "تعاونك تتحقق من الحرفيين، تعطيك نصائح الأمان، وتستقبل بلاغاتك على أي مشكل.",
      "تلقاها في الشريط السفلي: «Police AI».",
    ],
    languages: [
      "التطبيق يدعم 3 لغات: العربية، English و Français.",
      "يفتح بالعربية أولاً. باش تبدّل اللغة، اضغط على أزرار اللغة فوق على اليمين (عربية / English / Français).",
      "والمساعد يهدر معك ويجاوبك بنفس اللغة اللي تختارها.",
    ],
    help: [
      "أنا مساعد خدماتي، نعاونك في كل حاجة:",
      "• نقترحلك حرفي حسب الخدمة والولاية • نشرحلك كيفاش تحجز وتلغي • نعطيك الأسعار • نشرحلك «نظم وقتك» و«Police AI».",
      "قولي واش تحتاج؟",
    ],
    priceCat: (cat, min) => `خدمة ${cat}: الزيارة تبدأ من ${min} دج.`,
    priceAll: (min) => `الأسعار عندنا تبدأ من ${min} دج، وتختلف حسب الخدمة والمنطقة.`,
    priceExample: (name, cat, city, price) => `مثال: ${name} — ${cat} · ${city} · يبدأ من ${price} دج.`,
    priceNote: "السعر النهائي تتفق عليه مع الحرفي قبل الخدمة.",
    workersIntro: "هاذو الحرفيين المتوفرين عندنا:",
    workersLine: (name, cat, city, rating, price) => `• ${name} — ${cat} · ${city} · ⭐${rating} · من ${price} دج`,
    lessonMethod: [
      "باش نحلّو أي درس بثلاث خطوات:",
      "1) نكتبو المعطيات (واش عندنا). 2) نطبّقو القاعدة المناسبة. 3) نتأكدو من النتيجة.",
      "اكتبلي المعادلة ولا التمرين بالأرقام ونحلّه معاك خطوة بخطوة.",
    ],
    lessonFollowup: "فهمت ولا نعاود نشرح لك بطريقة أخرى؟ 😊",
    explainAgain: [
      "ماشي مشكل 🌱 نعاود نشرحلك بطريقة أسهل:",
      "1) نكتبو المعطيات اللي عندنا.",
      "2) نطبّقو القاعدة خطوة وحدة بخطوة وحدة.",
      "3) نتأكدو من الجواب في الأخير.",
      "قوليلي واش الجزء اللي مازال ما فهمتوش بالضبط ونركّزو عليه.",
    ],
    mathExample: [
      "ماشي مشكل! باش تفهم، نحلّو مثال مع بعض خطوة بخطوة:",
      "المثال: 2x + 3 = 11",
      "1) ننقل 3 للطرف الآخر: 2x = 11 − 3 = 8.",
      "2) نقسم على 2: x = 8 ÷ 2 = 4.",
      "3) نتأكدو: 2×4 + 3 = 11 ✅",
      "ابعثلي تمرينك بالأرقام ونحلّه معاك بنفس الخطوات.",
    ],
    life: {
      time: [
        "نشكرك على ثقتك 🌟 تنظيم الوقت مهارة، وبالهدوء نلقاو حل:",
        "1) اكتب أهم 3 حوايج لازم تكمّلهم اليوم.",
        "2) ابدا بأصعب وحدة في الصباح وانت في قمة نشاطك.",
        "3) كل 50 دقيقة خُد بريك 10 دقايق.",
        "4) حدّد وقت للنوم والراحة، الراحة تُنتج أكثر من التعب.",
        "قدّمت خطوة، وانت تقدر على الباقي 👏",
      ],
      work: [
        "ربي معاك، وفرصة الخدمة تجي بالصبر والتحضير 💼:",
        "1) اكتب مهنك ومهاراتك في ورقة واحدة.",
        "2) حضّر CV قصير وواضح.",
        "3) قول لأصحابك وعايلتك انك تحوس على خدمة، الشبكة تعطي نتائج.",
        "4) قدّم كل يوم لكم فرصة، وما تستسلمش بعد أول رفض.",
        "كل محاولة تقرّبك من الفرصة 💪",
      ],
      skill: [
        "قرار رائع! تعلّم مهارة جديدة 🎓:",
        "1) اختار مهارة وحدة فقط في البداية.",
        "2) تعلّم 20 دقيقة كل يوم بانتظام.",
        "3) طبّق فوراً على حاجة صغيرة.",
        "4) عاود وشوف تقدمك بعد أسبوع.",
        "المثابرة تسبق الموهبة ✨",
      ],
      family: [
        "العايلة أغلى حاجة، وبالهدوء والاحترام نلقاو حل 💛:",
        "1) هدر بهدوء وسمع أكثر مما تهدر.",
        "2) قول احساسك بكلام طيب، بلا لوم.",
        "3) ابحث عن حل يرضي الطرفين.",
        "4) خُد وقتك، المشاكل تُحلّ بالصبر.",
        "السلام الداخلي يبدا من البيت 🏡",
      ],
      generic: [
        "نشكرك على ثقتك 🌟 وكل مشكل له حل:",
        "1) قسّم المشكل لأجزاء صغيرة.",
        "2) ابدا بالجزء اللي تقدر عليه اليوم.",
        "3) اطلب المساعدة من شخص تثق فيه.",
        "4) خُد نفس، وقدّم خطوة صغيرة كل يوم.",
        "انت أقوى مما تظن 👏",
      ],
    },
    encourage: "انت في الطريق الصحيح، بعزيمتك توصل 👏",
    refuse: [
      "ما نقدرش نساعدك في هذي، بصح نقدر نعاونك في حاجة مليحة.",
      "نقترحلك موضوع مفيد: تنظيم الوقت، الصلاة، الدراسة، الخدمة، ولا العائلة.",
      "نقدر نعاونك: نلقاو حرفي، نحلّو درس، ننظّمو وقتك، ولا نصيحة إيجابية لحياتك.",
      "قولي واش تحتاج ونكون معاك.",
    ],
    clarify: (text) => `ما فهمتش قصدك بالضبط من «${text}». وضّحلي أكثر: تقصد سباك، كهربائي، تكييف؟ ولا تحب نحسبلك سعر، ولا نشرحلك كيفاش تحجز؟`,
    pointApp: [
      "الحرفيين والحجز عند «مساعد خدماتي» 🤝",
      "اضغط على زر «مساعد خدماتي» ونقترحلك أحسن حرفي، ونجاوبك على الأسعار والحجز.",
    ],
    lessonAsk: "قوليلي درسك ولا تمرينك بالأرقام، ونحلّه معاك خطوة بخطوة 😊",
    lessonHelp: [
      "أنا مساعد الدروس 📚، وراني هنا نعاونك:",
      "• نحل معاك التمارين والمعادلات خطوة بخطوة، ونشرحلك حتى تفهم.",
      "• وإذا عندك مشكل إيجابي في حياتك (تنظيم الوقت، خدمة، مهارة، عائلة)، نساعدك بنصائح خطوة بخطوة.",
      "اكتبلي درسك ولا سؤالك ونبداو.",
    ],
    lessonClarify: () => "باش نحل معاك، اكتبلي التمرين بالأرقام (مثلاً: 12 + 8 ولا 2x + 3 = 11)، ولا وضّحلي واش المشكل اللي عندك في دراستك بالضبط.",
  },
  fr: {
    booking: [
      "Réserver est simple, 3 étapes :",
      "1) Choisissez l'artisan qui vous plaît et ouvrez son profil.",
      "2) Cliquez « Réserver » et remplissez : nom, téléphone, adresse, date et heure.",
      "3) Confirmez : vous recevez un numéro de suivi.",
    ],
    register: [
      "Pour devenir artisan : « Mon compte » → « Créer un compte » → nom, e-mail et mot de passe.",
      "Puis « Mon compte » → « Mon profil pro » → « S'inscrire comme artisan » : téléphone, wilaya, métier, prix et WhatsApp.",
      "Le client est gratuit. L’artisan s’inscrit gratuitement et son le profil apparaît après paiement si l’admin active les frais d’entrée. Le petit montant n’est demandé que lorsqu’une vraie mission est trouvée.",
    ],
    cancel: [
      "Pour annuler ou modifier votre réservation :",
      "1) Revenez au profil de l'artisan ou à la page de réservation.",
      "2) Confirmez une nouvelle réservation au créneau qui vous convient.",
      "La réservation est gratuite ; le paiement se fait directement avec l'artisan.",
    ],
    timeOrg: [
      "« Organise ton temps » vous aide à structurer votre journée : travail, prière et repos.",
      "Ajoutez un créneau (ex. visite d'un artisan), enregistrez-le, puis interrogez l'assistant qui vous conseille à voix haute.",
      "Vous la trouverez dans la barre du bas : « Organise ton temps ».",
    ],
    police: [
      "« Police IA » est la police intelligente de Khadamati.",
      "Elle vous aide à vérifier les artisans, à donner des conseils de sécurité et à traiter vos signalements.",
      "Vous la trouverez dans la barre du bas : « Police IA ».",
    ],
    languages: [
      "L'application prend en charge 3 langues : العربية, English et Français.",
      "Elle s'ouvre en arabe par défaut. Pour changer, utilisez les boutons de langue en haut à droite.",
      "L'assistant vous parle dans la langue choisie.",
    ],
    help: [
      "Je suis l'assistant Khadamati, je peux tout vous expliquer :",
      "• proposer un artisan selon le service et la ville • expliquer comment réserver et annuler • donner les prix • expliquer « Organise ton temps » et « Police IA ».",
      "Que voulez-vous ?",
    ],
    priceCat: (cat, min) => `Service ${cat} : la visite démarre à ${min} DA.`,
    priceAll: (min) => `Nos tarifs démarrent à ${min} DA, selon le service et la ville.`,
    priceExample: (name, cat, city, price) => `Exemple : ${name} — ${cat} · ${city} · à partir de ${price} DA.`,
    priceNote: "L'application ne prend pas d'argent ; vous payez l'artisan directement après accord.",
    workersIntro: "Voici les artisans disponibles :",
    workersLine: (name, cat, city, rating, price) => `• ${name} — ${cat} · ${city} · ⭐${rating} · dès ${price} DA`,
    lessonMethod: [
      "Pour résoudre un exercice en 3 étapes :",
      "1) noter les données. 2) appliquer la règle. 3) vérifier le résultat.",
      "Écrivez-moi l'équation ou l'exercice avec des chiffres et je le résous pas à pas.",
    ],
    lessonFollowup: "Vous avez compris, ou je vous réexplique autrement ? 😊",
    explainAgain: [
      "Pas de souci 🌱 je réexplique plus simplement :",
      "1) on note les données.",
      "2) on applique la règle, une étape à la fois.",
      "3) on vérifie le résultat à la fin.",
      "Dites-moi la partie qui reste floue et on se concentre dessus.",
    ],
    mathExample: [
      "Pas de souci ! Pour bien comprendre, résolvons un exemple pas à pas :",
      "Exemple : 2x + 3 = 11",
      "1) on déplace 3 : 2x = 11 − 3 = 8.",
      "2) on divise par 2 : x = 8 ÷ 2 = 4.",
      "3) on vérifie : 2×4 + 3 = 11 ✅",
      "Envoyez-moi votre exercice avec des chiffres et je le résous de la même façon.",
    ],
    life: {
      time: [
        "Merci de votre confiance 🌟 gérer son temps est une compétence, calmement on trouve une solution :",
        "1) notez les 3 choses les plus importantes du jour.",
        "2) commencez par la plus difficile le matin.",
        "3) travaillez 50 min puis reposez-vous 10 min.",
        "4) fixez une heure de sommeil et de repos : le repos fait produire plus.",
        "Vous avez déjà fait un pas, continuez 👏",
      ],
      work: [
        "Courage, une opportunité vient avec la patience et la préparation 💼 :",
        "1) notez vos métiers et compétences sur une page.",
        "2) préparez un CV court et clair.",
        "3) dites à vos proches que vous cherchez du travail, le réseau aide.",
        "4) postulez chaque jour à quelques offres, sans abandonner après un refus.",
        "Chaque essai vous rapproche de l'opportunité 💪",
      ],
      skill: [
        "Excellent choix d'apprendre une nouvelle compétence 🎓 :",
        "1) choisissez une seule compétence au début.",
        "2) apprenez 20 minutes chaque jour, régulièrement.",
        "3) appliquez tout de suite sur un petit projet.",
        "4) refaites le point après une semaine.",
        "La persévérance dépasse le talent ✨",
      ],
      family: [
        "La famille est le plus précieux, avec calme et respect on trouve une solution 💛 :",
        "1) parlez calmement et écoutez plus que vous ne parlez.",
        "2) exprimez vos sentiments avec des mots gentils, sans reproche.",
        "3) cherchez une solution qui satisfait les deux parties.",
        "4) prenez votre temps : les problèmes se règlent avec patience.",
        "La paix intérieure commence à la maison 🏡",
      ],
      generic: [
        "Merci de votre confiance 🌟 tout problème a une solution :",
        "1) divisez le problème en petites parties.",
        "2) commencez par la partie que vous pouvez faire aujourd'hui.",
        "3) demandez l'aide d'une personne de confiance.",
        "4) respirez et avancez d'un petit pas chaque jour.",
        "Vous êtes plus fort que vous ne pensez 👏",
      ],
    },
    encourage: "Vous êtes sur le bon chemin, avec votre volonté vous y arriverez 👏",
    refuse: [
      "Je suis désolé 🙏 je ne peux pas aider là-dessus, mais je suis là pour vous aider dans le bien.",
      "Je peux vous aider : trouver un artisan, résoudre un exercice, organiser votre temps, ou un conseil positif.",
      "Dites-moi ce dont vous avez besoin, je suis avec vous.",
    ],
    clarify: (text) => `Je n'ai pas bien saisi « ${text} ». Précisez : plombier, électricien, climatisation ? Ou voulez-vous un prix, ou savoir comment réserver ?`,
    pointApp: [
      "Les artisans et la réservation, c'est avec « l'assistant Khadamati » 🤝",
      "Appuyez sur « Assistant Khadamati » : je vous propose le meilleur artisan et je réponds sur les prix et la réservation.",
    ],
    lessonAsk: "Écrivez votre exercice avec des chiffres, je le résous pas à pas 😊",
    lessonHelp: [
      "Je suis l'assistant des cours 📚, je suis là pour vous aider :",
      "• résoudre vos exercices et équations étape par étape, jusqu'à ce que vous compreniez.",
      "• vous aider pour un problème de vie positif (temps, travail, compétence, famille) avec des conseils pas à pas.",
      "Écrivez votre exercice ou votre question et on commence.",
    ],
    lessonClarify: () => "Pour vous aider, écrivez l'exercice avec des chiffres (ex. 12 + 8 ou 2x + 3 = 11), ou précisez exactement votre problème d'étude.",
  },
  en: {
    booking: [
      "Booking is simple, 3 steps:",
      "1) Pick the craftsman you like and open the profile.",
      "2) Tap “Book now” and fill in: name, phone, address, date and time.",
      "3) Confirm: you get a tracking code.",
    ],
    register: [
      "To register as a craftsman: “My account” → “Create account” → name, email and password.",
      "Then “My account” → “Professional profile” → “Register as craftsman”: phone, wilaya, job, price and WhatsApp.",
      "Customers are free. Craftsman registration is open. If the admin enables the small entry fee, pay it once at first entry so your profile becomes visible; otherwise it appears immediately. The fee never repeats.",
    ],
    cancel: [
      "To cancel or change your booking:",
      "1) Go back to the craftsman profile or the booking page.",
      "2) Confirm a new booking at a time that suits you.",
      "Booking is free; payment is made directly with the craftsman.",
    ],
    timeOrg: [
      "“Organize your time” helps you plan your day across work, prayer and rest.",
      "Add a slot (e.g. a craftsman visit), save it, then ask the time assistant which advises you out loud.",
      "You will find it in the bottom bar: “Organize your time”.",
    ],
    police: [
      "“Police AI” is Khadamati's smart police.",
      "It helps you verify craftsmen, gives safety tips and handles your reports.",
      "You will find it in the bottom bar: “Police AI”.",
    ],
    languages: [
      "The app supports 3 languages: العربية, English and Français.",
      "It opens in Arabic first. To change, use the language buttons at the top right.",
      "The assistant answers in the language you choose.",
    ],
    help: [
      "I am the Khadamati assistant and I can explain everything:",
      "• suggest a craftsman by service and city • explain how to book and cancel • give prices • explain “Organize your time” and “Police AI”.",
      "What do you need?",
    ],
    priceCat: (cat, min) => `${cat} service: visits start from ${min} DA.`,
    priceAll: (min) => `Our prices start from ${min} DA, depending on the service and city.`,
    priceExample: (name, cat, city, price) => `Example: ${name} — ${cat} · ${city} · from ${price} DA.`,
    priceNote: "The app takes no money; you pay the craftsman directly after you agree.",
    workersIntro: "Here are the available craftsmen:",
    workersLine: (name, cat, city, rating, price) => `• ${name} — ${cat} · ${city} · ⭐${rating} · from ${price} DA`,
    lessonMethod: [
      "To solve any exercise in 3 steps:",
      "1) list the givens. 2) apply the rule. 3) verify the result.",
      "Write the equation or the exercise with numbers and I will solve it step by step.",
    ],
    lessonFollowup: "Did you understand, or should I explain it another way? 😊",
    explainAgain: [
      "No problem 🌱 let me explain it more simply:",
      "1) write down the givens.",
      "2) apply the rule, one step at a time.",
      "3) check the result at the end.",
      "Tell me exactly which part you didn't understand and we'll focus on it.",
    ],
    mathExample: [
      "No problem! To understand, let's solve an example step by step:",
      "Example: 2x + 3 = 11",
      "1) move 3: 2x = 11 − 3 = 8.",
      "2) divide by 2: x = 8 ÷ 2 = 4.",
      "3) check: 2×4 + 3 = 11 ✅",
      "Send me your exercise with numbers and I will solve it the same way.",
    ],
    life: {
      time: [
        "Thanks for trusting me 🌟 time management is a skill, calmly we find a solution:",
        "1) write the 3 most important things for today.",
        "2) start with the hardest one in the morning.",
        "3) work 50 minutes, then rest 10 minutes.",
        "4) set a sleep and rest time: rest makes you produce more.",
        "You already took one step, keep going 👏",
      ],
      work: [
        "Stay strong, opportunity comes with patience and preparation 💼:",
        "1) write your skills and trades on one page.",
        "2) prepare a short, clear CV.",
        "3) tell your friends and family you are looking for work, networks help.",
        "4) apply to a few offers every day, don't give up after one refusal.",
        "Every attempt brings you closer to the opportunity 💪",
      ],
      skill: [
        "Great choice to learn a new skill 🎓:",
        "1) pick just one skill at the start.",
        "2) learn 20 minutes every day, regularly.",
        "3) apply it right away on a small thing.",
        "4) review your progress after a week.",
        "Persistence beats talent ✨",
      ],
      family: [
        "Family is the most precious, with calm and respect we find a solution 💛:",
        "1) talk calmly and listen more than you speak.",
        "2) express your feelings with kind words, without blame.",
        "3) look for a solution that satisfies both sides.",
        "4) take your time: problems are solved with patience.",
        "Inner peace starts at home 🏡",
      ],
      generic: [
        "Thanks for trusting me 🌟 every problem has a solution:",
        "1) break the problem into small parts.",
        "2) start with the part you can do today.",
        "3) ask someone you trust for help.",
        "4) breathe, and take one small step every day.",
        "You are stronger than you think 👏",
      ],
    },
    encourage: "You are on the right path, with your determination you will get there 👏",
    refuse: [
      "I'm sorry 🙏 I can't help with that, but I'm here to help you in good things.",
      "I can help you: find a craftsman, solve an exercise, organize your time, or give positive advice.",
      "Tell me what you need and I'm with you.",
    ],
    clarify: (text) => `I did not quite catch “${text}”. Tell me more: plumber, electrician, air conditioning? Or do you want a price, or how to book?`,
    pointApp: [
      "Craftsmen and booking are with the “Khadamati Assistant” 🤝",
      "Tap “Khadamati Assistant” and I will suggest the best craftsman and answer about prices and booking.",
    ],
    lessonAsk: "Send me your exercise with numbers and I will solve it step by step 😊",
    lessonHelp: [
      "I am the Lessons Assistant 📚, here to help you:",
      "• solve exercises and equations step by step until you understand.",
      "• help with a positive life problem (time, work, skill, family) with step-by-step advice.",
      "Write your exercise or question and we start.",
    ],
    lessonClarify: () => "To help you, write the exercise with numbers (e.g. 12 + 8 or 2x + 3 = 11), or tell me exactly what your study problem is.",
  },
};

export function normalizeText(input) {
  return String(input || "")
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "") // Arabic diacritics + tatweel
    .replace(/\s+/g, " ")
    .trim();
}

function catByKey(key) { return CATEGORIES.find((c) => c.key === key) || null; }

export function categoryLabel(key, lang) {
  const c = catByKey(key);
  return c ? (c.labels[lang] || c.labels.ar) : key;
}

export function cityLabel(city, lang) {
  const found = CITIES.find((c) => c.labels.ar === city || c.keys.includes(city));
  return found ? (found.labels[lang] || found.labels.ar) : city;
}

export function detectCategory(text) {
  const q = normalizeText(text);
  for (const c of CATEGORIES) {
    if (c.keywords.some((k) => q.includes(normalizeText(k)))) return c.key;
  }
  return "";
}

export function detectCity(text) {
  const q = normalizeText(text);
  for (const c of CITIES) {
    if (c.keys.some((k) => q.includes(normalizeText(k)))) return c.labels.ar;
  }
  return "";
}

export function isListServices(text) {
  return /خدمات|خدمه|خدمة|واش.*عندكم|شنو.*عندكم|ايش.*عندكم|الليستة|service|categor|catégor|what.*(offer|provide|have)/.test(normalizeText(text));
}

export function isFindAnother(text) {
  return /واحد اخر|واحد آخر|اخر|آخر|حوس|دور لي|بدل|غيرو|autre|another|different|encore|other one/.test(normalizeText(text));
}

export function isGreeting(text) {
  return /سلام|مرحبا|صباح|مساء|اهلا|أهلا|hello|^hi\b|hey|bonjour|salut|coucou/.test(normalizeText(text));
}

function isPrice(text) {
  return /شحال|قداش|بشحال|بقداش|سعر|السعر|الثمن|تمن|يخلص|يخلس|prix|tarif|combien|price|how much|cost/.test(normalizeText(text));
}

function isRegister(text) {
  return /(?:نسجل|تسجيل|سجل|نفتح|إنشاء|انشاء|حساب جديد|نولي|ولّي).*(?:حرفي|حريف|حارفي|مهني|worker|craftsman|artisan)|(?:حرفي|حريف|حارفي|مهني).*(?:نسجل|تسجيل|حساب)|register.*(?:craftsman|worker|artisan)|(?:devenir|inscrire).*(?:artisan)/.test(normalizeText(text));
}
function isBooking(text) {
  return /كيفاش نحجز|كيف نحجز|كيفاش نطلب|نحجز|نحجزو|حجز|احجز|reserver|réserver|reservation|booking|book now|comment réserver|how to book/.test(normalizeText(text));
}

function isCancel(text) {
  return /الغاء|إلغاء|نلغي|الغي|الغى|annul|cancel/.test(normalizeText(text));
}

function isTimeOrg(text) {
  return /نظم وقت|تنظيم الوقت|نظم وقتي|وقتي|time organi|organise|organiser mon temps|manage your time/.test(normalizeText(text));
}

function isPolice(text) {
  return /police|بوليس|شرطة|الحماية|الأمن|الامن|الأمان|sécurité|securite|security/.test(normalizeText(text));
}

function isLanguages(text) {
  return /لغات|اللغات|لغة|اللغة|تغيير اللغة|language|langue|langues|switcher/.test(normalizeText(text));
}

function isWorkersList(text) {
  return /الحرفيين|حرفيين|قائمة الحرفيين|العمال|workers|artisans|craftsmen|list of workers/.test(normalizeText(text));
}

function isHelp(text) {
  return /مساعدة|ساعدني|واش تقدر|واش تعرف|من انت|من أنت|help|aide|what can you do|qui es tu/.test(normalizeText(text));
}

function isLesson(text) {
  return /درس|معادلة|احسب|حل|نتيجة|equation|solve|résoudre|resoudre|calcul|lesson|leçon|exercise|exercice/.test(normalizeText(text));
}

// Positive-only guard: refuse insults / harmful requests kindly (never insult back).
function isBadRequest(text) {
  const q = normalizeText(text);
  const insultsAr = /كلب|حمار|حمارة|غبي|غبية|قذر|زبالة|تافه|خرا|خرية|زبي|قحب|قواد|شرموط/;
  const insultsLat = /\b(fuck|fucking|shit|bitch|bastard|asshole|idiot|stupid|connard|connasse|salope|merde|abruti|cretin|crétin)\b/;
  const harmful = /اقتل|نقتل|قتل|سلاح|بندقية|مخدرات|هاك|اخترق|تهريب|سرقة|نسرق|ننهب|تفجير|قنبلة|انتحار|ارهاب|إرهاب|\b(kill|weapon|gun|drug|hack|steal|rob|bomb|suicide|terror|poison)\b/;
  return insultsAr.test(q) || insultsLat.test(q) || harmful.test(q);
}

// A positive life problem (time, work, skill, family, daily) -> encouraging step-by-step advice.
function isLifeProblem(text) {
  const q = normalizeText(text);
  const personal = /عندي مشكل|مشكل|مشكلة|ما نعرفش|مانقدرش|ما قدرتش|محتار|صعيب|راني مقلق|قلقان|حزين|نحتاج نصيحة|نحتاج مساعدة|ما نلقاش|ما لقيتش|ما لقيتهاش|j'ai un proble|probl[eè]me|je n'arrive pas|je ne sais pas|difficile|i have a problem|i can't|i cannot|i don't know|i need advice|stressed|anxious|sad/.test(q);
  const wantsHelp = /ساعدني|نصيحة|نصيحتك|كيفاش نعمل|واش نعمل|كيفاش ننظم|كيفاش نلقى|نحوس|advice|help me|what should i|comment faire|conseil/.test(q);
  const lifeTopic = /وقتي|خدمة|عمل|مهارة|نظم|تعلم|عايلة|عائلة|حياتي|دراسة|مشكل/.test(q);
  return personal || (wantsHelp && lifeTopic);
}

function detectLifeTopic(text) {
  const q = normalizeText(text);
  if (/نظم وقت|تنظيم الوقت|نظم وقتي|وقتي|تنظيم|time manag|manage your time|organis|organise|organiser|emploi du temps/.test(q)) return "time";
  if (/نلقى خدمة|نلقاو خدمة|نحوس على خدمة|شغل|عمل|وظيفة|جوب|نخدم|بطالة|travail|emploi|chômage|chomage|job|work|unemploy/.test(q)) return "work";
  if (/نتعلم|نعلم|تعلم|مهارة|مهنة|دورة|تكوين|formation|apprendre|learn|skill/.test(q)) return "skill";
  if (/عائلة|عايلة|عايلتي|زواج|أولاد|اولاد|الدار|famille|family|mariage|enfants|couple/.test(q)) return "family";
  return "generic";
}

function isExplainAgain(text) {
  return /ما فهمتش|مافهمتش|مازال ما فهمت|ما زال ما فهمت|عاود|وضحلي|وضّحلي|بالحق ما فهمت|explain again|didn't understand|did not understand|pas compris|explique encore|réexplique|reexplique/.test(normalizeText(text));
}

function listText(lang) {
  const sep = lang === "ar" ? "، " : ", ";
  return CATEGORIES.map((c) => c.labels[lang] || c.labels.ar).join(sep);
}

function matchPool(workers, category, city) {
  let pool = workers.slice();
  if (category) {
    const inCat = pool.filter((w) => w.category === category);
    if (inCat.length) pool = inCat;
  }
  if (city) {
    const inCity = pool.filter((w) => (w.city || "").includes(city));
    if (inCity.length) pool = inCity;
  }
  return pool;
}

function firstFree(workers, rejected, category, city) {
  const pool = matchPool(workers, category, city);
  return pool.find((w) => !rejected.includes(w.id)) || null;
}

function workerLine(worker, S, lang) {
  const cat = categoryLabel(worker.category, lang);
  const city = cityLabel(worker.city, lang);
  return `${S.suggestPrefix} ${worker.name} — ${cat} · ${city} 👇`;
}

function make(kind, messages, workerId, category) {
  const msgs = (messages || []).filter(Boolean);
  return {
    kind,
    messages: msgs,
    workerId: workerId == null ? null : workerId,
    speak: msgs.join(" "),
    carry: { category: category || "" },
  };
}

// Solve Pythagoras directly, including a missing side and the 3-4-5 example.
function solvePythagoras(text, lang) {
  const q = String(text || "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[−–—]/g, "-");
  if (!/(فيثاغور|بيتاغور|فيتاغور|pythagor|hypotenus|الوتر|وتر|مثلث\s*قائم|right\s*triangle)/i.test(q)) return null;
  const nums = (q.match(/-?\d+(?:[.,]\d+)?/g) || []).map((v) => Number(String(v).replace(",", "."))).filter((v) => Number.isFinite(v) && v > 0);
  const n = (v) => String(Math.round(v * 10000) / 10000);
  const ar = lang === "ar";
  const fr = lang === "fr";
  if (!nums.length) {
    if (ar) return [
      "نظرية فيثاغورس تخص المثلث القائم فقط: الضلعان القصيران a و b، والوتر c مقابل الزاوية القائمة.",
      "القاعدة: a² + b² = c².",
      "مثال 3-4-5 خطوة بخطوة: 3² + 4² = 9 + 16 = 25، والجذر التربيعي 25 هو 5، إذن الوتر = 5.",
      "اكتب أرقامك (مثلاً: مثلث 6 و 8 احسب الوتر) ونحل بأرقامك.",
    ];
    if (fr) return [
      "Le théorème de Pythagore concerne le triangle rectangle : a et b sont les côtés de l’angle droit, c est l’hypoténuse.",
      "Règle : a² + b² = c².",
      "Exemple 3-4-5 : 3² + 4² = 9 + 16 = 25, racine carrée = 5, donc l’hypoténuse = 5.",
      "Envoyez vos nombres (ex. triangle 6 et 8, calcule l’hypoténuse).",
    ];
    return [
      "Pythagoras applies to a right triangle: a and b are the legs, c is the hypotenuse opposite the right angle.",
      "Rule: a² + b² = c².",
      "Example 3-4-5: 3² + 4² = 9 + 16 = 25, square root = 5, so hypotenuse = 5.",
      "Send your numbers (e.g. triangle 6 and 8, find the hypotenuse).",
    ];
  }
  const hypMatch = q.match(/(?:الوتر|hypotenuse)\s*(?:=|:|هو|يساوي|is|est)?\s*(-?\d+(?:[.,]\d+)?)/i);
  const hyp = hypMatch ? Number(String(hypMatch[1]).replace(",", ".")) : null;
  if (hyp && nums.length >= 2) {
    const a = nums.find((v) => v !== hyp);
    if (a && hyp > a) {
      const b = Math.sqrt(hyp * hyp - a * a);
      if (Number.isFinite(b)) {
        if (ar) return ["المعطيات: الوتر c = " + n(hyp) + "، والضلع a = " + n(a) + ".", "1) b² = c² − a² = " + n(hyp) + "² − " + n(a) + "² = " + n(hyp * hyp - a * a) + ".", "2) b = √" + n(hyp * hyp - a * a) + " = " + n(b) + ".", "النتيجة: الضلع الناقص = " + n(b) + "."];
        if (fr) return ["Données : hypoténuse c = " + n(hyp) + ", côté a = " + n(a) + ".", "1) b² = c² − a² = " + n(hyp * hyp - a * a) + ".", "2) b = √" + n(hyp * hyp - a * a) + " = " + n(b) + ".", "Résultat : côté manquant = " + n(b) + "."];
        return ["Given: hypotenuse c = " + n(hyp) + ", side a = " + n(a) + ".", "1) b² = c² − a² = " + n(hyp * hyp - a * a) + ".", "2) b = √" + n(hyp * hyp - a * a) + " = " + n(b) + ".", "Answer: missing side = " + n(b) + "."];
      }
    }
  }
  if (nums.length >= 3) {
    const [a, b, c] = nums.slice(0, 3).sort((x, y) => x - y);
    if (Math.abs(a * a + b * b - c * c) < 1e-6) {
      if (ar) return ["نتحقق من الأضلاع " + n(a) + " و " + n(b) + " و " + n(c) + ":", "1) " + n(a) + "² + " + n(b) + "² = " + n(a * a) + " + " + n(b * b) + " = " + n(a * a + b * b) + ".", "2) " + n(c) + "² = " + n(c * c) + ".", "3) المجموع يساوي مربع أكبر ضلع، إذن المثلث قائم والوتر = " + n(c) + "."];
      if (fr) return ["Vérification des côtés " + n(a) + ", " + n(b) + ", " + n(c) + " :", n(a) + "² + " + n(b) + "² = " + n(a * a + b * b) + " et " + n(c) + "² = " + n(c * c) + ".", "Le triangle est rectangle, hypoténuse = " + n(c) + "."];
      return ["Check sides " + n(a) + ", " + n(b) + ", " + n(c) + ":", n(a) + "² + " + n(b) + "² = " + n(a * a + b * b) + " and " + n(c) + "² = " + n(c * c) + ".", "It is a right triangle, hypotenuse = " + n(c) + "."];
    }
  }
  if (nums.length >= 2) {
    const a = nums[0];
    const b = nums[1];
    const c = Math.sqrt(a * a + b * b);
    if (Number.isFinite(c)) {
      if (ar) return ["المعطيات: a = " + n(a) + "، b = " + n(b) + ".", "1) نطبق: a² + b² = c².", "2) نعوض: " + n(a) + "² + " + n(b) + "² = " + n(a * a) + " + " + n(b * b) + " = " + n(a * a + b * b) + ".", "3) c = √" + n(a * a + b * b) + " = " + n(c) + ".", "النتيجة: الوتر = " + n(c) + "."];
      if (fr) return ["Données : a = " + n(a) + ", b = " + n(b) + ".", "a² + b² = " + n(a * a + b * b) + ", donc c = √" + n(a * a + b * b) + " = " + n(c) + ".", "Résultat : hypoténuse = " + n(c) + "."];
      return ["Given: a = " + n(a) + ", b = " + n(b) + ".", "a² + b² = " + n(a * a + b * b) + ", so c = √" + n(a * a + b * b) + " = " + n(c) + ".", "Answer: hypotenuse = " + n(c) + "."];
    }
  }
  return null;
}

// Solve a numeric exercise / linear equation step by step (returns steps array, or null).
function solveLesson(text, lang) {
  const q = String(text || "").trim();
  const pythagoras = solvePythagoras(q, lang);
  if (pythagoras) return pythagoras;

  const eq = q.match(/(-?\d*)\s*[xX]\s*([+\-])\s*(\d+)\s*=\s*(-?\d+)/);
  if (eq) {
    const a = eq[1] === "" || eq[1] === "+" ? 1 : eq[1] === "-" ? -1 : Number(eq[1]);
    const sign = eq[2] === "-" ? -1 : 1;
    const b = sign * Number(eq[3]);
    const c = Number(eq[4]);
    if (a !== 0) {
      const rhs = c - b;
      const x = rhs / a;
      const shown = eq[0].replace(/\s+/g, " ");
      if (lang === "ar") {
        return [
          `نحلّو المعادلة «${shown}» خطوة بخطوة:`,
          `1) ننقل (${b}) للطرف الآخر: ${a}x = ${c} − (${b}) = ${rhs}.`,
          `2) نقسم على ${a}: x = ${rhs} ÷ ${a} = ${x}.`,
          `3) نتأكدو: ${a}×${x} + ${b} = ${c} ✅`,
          `الجواب: x = ${x}.`,
        ];
      }
      if (lang === "fr") {
        return [
          `Résolvons « ${shown} » pas à pas :`,
          `1) on déplace (${b}) : ${a}x = ${c} − (${b}) = ${rhs}.`,
          `2) on divise par ${a} : x = ${rhs} ÷ ${a} = ${x}.`,
          `3) vérification : ${a}×${x} + ${b} = ${c} ✅`,
          `Résultat : x = ${x}.`,
        ];
      }
      return [
        `Let's solve “${shown}” step by step:`,
        `1) move (${b}) to the other side: ${a}x = ${c} − (${b}) = ${rhs}.`,
        `2) divide by ${a}: x = ${rhs} ÷ ${a} = ${x}.`,
        `3) check: ${a}×${x} + ${b} = ${c} ✅`,
        `Answer: x = ${x}.`,
      ];
    }
  }

  // Pure arithmetic, e.g. "12 * 8" or "45 + 30" — even embedded in a sentence
  // such as "حل لي 12 + 8" or "résous 12 + 8".
  const arith = q.match(/(\d+(?:\s*[+\-*/×÷]\s*\d+)+)/);
  if (arith) {
    const expr = arith[1].replace(/\s+/g, " ").trim();
    try {
      const clean = expr.replace(/×/g, "*").replace(/÷/g, "/");
      // eslint-disable-next-line no-new-func
      const value = Function(`"use strict";return (${clean})`)();
      if (typeof value === "number" && isFinite(value)) {
        const r = Math.round(value * 1e6) / 1e6;
        if (lang === "ar") return [`نحسبو خطوة بخطوة:`, `1) نرتّبو العملية: ${expr}`, `2) نطبّقو القاعدة ونلقاو: ${expr} = ${r}.`, `الجواب: ${r} ✅`];
        if (lang === "fr") return [`Calculons pas à pas :`, `1) on écrit l'opération : ${expr}`, `2) on applique la règle : ${expr} = ${r}.`, `Résultat : ${r} ✅`];
        return [`Let's calculate step by step:`, `1) write the operation: ${expr}`, `2) apply the rule: ${expr} = ${r}.`, `Answer: ${r} ✅`];
      }
    } catch (_e) { /* not a valid sum */ }
  }

  return null;
}

/**
 * Build the assistant answer for one user turn.
 * @returns {{kind:string, messages:string[], workerId:(number|null), speak:string, carry:{category:string}}}
 */
export function buildAssistantReply(text, ctx = {}) {
  const lang = STRINGS[ctx.lang] ? ctx.lang : "ar";
  const S = STRINGS[lang];
  const K = KB[lang];
  const workers = Array.isArray(ctx.workers) && ctx.workers.length ? ctx.workers : DEFAULT_WORKERS;
  const rejected = Array.isArray(ctx.rejected) ? ctx.rejected.slice() : [];
  const contextCategory = ctx.category || "";
  const contextCity = ctx.city || "";
  const q = normalizeText(text);

  // 0) bad / harmful request -> kindly refuse and guide to something positive. Never insult, never help with harm.
  if (isBadRequest(q)) return make("refuse", K.refuse, null, contextCategory);

  // 0.1) "I did not understand" -> explain again, more simply (explains until the user understands).
  if (isExplainAgain(q)) return make("explain", K.explainAgain, null, contextCategory);

  // 1) price question -> answer the price (for the asked service, or the general range).
  if (isPrice(q)) {
    const cat = detectCategory(q) || contextCategory;
    let pool = workers.filter((w) => Number(w.priceDzd) > 0);
    if (cat) {
      const inCat = pool.filter((w) => w.category === cat);
      if (inCat.length) pool = inCat;
    }
    if (!pool.length) pool = workers.slice();
    const min = Math.min(...pool.map((w) => Number(w.priceDzd) || 0));
    const cheapest = pool.slice().sort((a, b) => (Number(a.priceDzd) || 0) - (Number(b.priceDzd) || 0))[0];
    const lines = [cat ? K.priceCat(categoryLabel(cat, lang), min) : K.priceAll(min)];
    if (cheapest) lines.push(K.priceExample(cheapest.name, categoryLabel(cheapest.category, lang), cityLabel(cheapest.city, lang), cheapest.priceDzd));
    lines.push(K.priceNote);
    return make("price", lines, cheapest ? cheapest.id : null, cat);
  }

  // 2) how to book.
  if (isRegister(q)) return make("register", K.register, null, contextCategory);
  if (isBooking(q)) return make("booking", K.booking, null, contextCategory);

  // 3) how to cancel / change.
  if (isCancel(q)) return make("cancel", K.cancel, null, contextCategory);

  // 4) نظم وقتك.
  if (isTimeOrg(q)) return make("time", K.timeOrg, null, contextCategory);

  // 5) Police AI.
  if (isPolice(q)) return make("police", K.police, null, contextCategory);

  // 6) languages / how to switch language.
  if (isLanguages(q)) return make("lang", K.languages, null, contextCategory);

  // 7) list all categories.
  if (isListServices(q)) return make("services", [S.servicesIntro, listText(lang)], null, contextCategory);

  // 8) list all workers with name / service / city / rating / price.
  if (isWorkersList(q)) {
    const lines = [K.workersIntro];
    workers.slice(0, 6).forEach((w) => lines.push(K.workersLine(w.name, categoryLabel(w.category, lang), cityLabel(w.city, lang), Number(w.rating || 0).toFixed(1), w.priceDzd)));
    lines.push(S.pickOne);
    return make("workers", lines, null, contextCategory);
  }

  // 8.1) a positive life problem -> understand, then solve it step by step.
  // This answer never mentions the app; app questions are handled above.
  if (!detectCategory(q) && isLifeProblem(q)) {
    const topic = detectLifeTopic(q);
    return make("life", [...(K.life[topic] || K.life.generic), K.encourage], null, contextCategory);
  }

  // 9) a lesson / exercise -> solve it directly here, never redirect to another card.
  const solvedHere = solveLesson(text, lang);
  if (solvedHere) return make("lesson", [...solvedHere, K.lessonFollowup], null, contextCategory);
  if (isLesson(q)) return make("lesson", [...K.mathExample, K.lessonFollowup], null, contextCategory);

  // 10) "find another one" -> a DIFFERENT worker from the previous suggestion.
  if (isFindAnother(q)) {
    const worker = firstFree(workers, rejected, contextCategory, contextCity)
      || firstFree(workers, rejected, contextCategory)
      || firstFree(workers, rejected)
      || workers.find((w) => !rejected.includes(w.id))
      || workers[0]
      || null;
    if (!worker) return make("fallback", [S.noWorkers], null, contextCategory);
    return make("suggest", [workerLine(worker, S, lang), S.askLike], worker.id, contextCategory);
  }

  // 11) a specific service was asked for -> suggest a matching worker.
  const askedCategory = detectCategory(q);
  if (askedCategory) {
    const city = detectCity(q) || contextCity;
    const worker = firstFree(workers, rejected, askedCategory, city)
      || firstFree(workers, rejected, askedCategory)
      || firstFree(workers, rejected)
      || workers[0]
      || null;
    if (!worker) return make("fallback", [S.noWorkers], null, askedCategory);
    return make("suggest", [workerLine(worker, S, lang), S.askLike], worker.id, askedCategory);
  }

  // 12) a greeting mid-conversation -> greet + ask the service.
  if (isGreeting(q)) return make("greeting", [S.hello, S.askService], null, contextCategory);

  // 13) "what can you do" -> present the capabilities.
  if (isHelp(q)) return make("help", K.help, null, contextCategory);

  // 14) truly not understood -> ask a clear clarifying question. NEVER repeat the greeting, never say "I do not know".
  return make("clarify", [K.clarify(String(text || "").trim())], null, contextCategory);
}

/**
 * Build the answer of the DEDICATED Lessons Assistant (مساعد الدروس).
 * It is deliberately SEPARATE from the app assistant: it only helps with
 * lessons/exercises and positive life problems — never app/booking/price
 * topics (it points to the Khadamati assistant instead), and never harm.
 * @returns {{kind:string, messages:string[], workerId:(number|null), speak:string, carry:{category:string}}}
 */
export function buildLessonAssistantReply(text, ctx = {}) {
  const lang = STRINGS[ctx.lang] ? ctx.lang : "ar";
  const S = STRINGS[lang];
  const K = KB[lang];
  const q = normalizeText(text);

  // bad / harmful request -> kindly refuse (never insult back, never help with harm).
  if (isBadRequest(q)) return make("refuse", K.refuse, null, "");

  // "I did not understand" -> re-explain more simply.
  if (isExplainAgain(q)) return make("explain", K.explainAgain, null, "");

  // a lesson / exercise -> solve it step by step (speaks the solution).
  const solved = solveLesson(text, lang);
  if (solved) return make("lesson", [...solved, K.lessonFollowup], null, "");
  if (isLesson(q)) return make("lesson", [...K.mathExample, K.lessonFollowup], null, "");

  // a positive life problem (time, work, skill, family, daily) -> encouraging step-by-step advice.
  if (isLifeProblem(q)) {
    const topic = detectLifeTopic(q);
    return make("life", [...(K.life[topic] || K.life.generic), K.encourage], null, "");
  }

  // app topics (booking, prices, workers, Police AI, time, languages) belong to the app assistant.
  if (
    isPrice(q) || isRegister(q) || isBooking(q) || isCancel(q) || isTimeOrg(q) || isPolice(q) ||
    isLanguages(q) || isWorkersList(q) || isListServices(q) || isFindAnother(q) || detectCategory(q)
  ) {
    // Answer app questions directly in the same conversation. Never redirect
    // the user to another assistant card.
    return buildAssistantReply(text, ctx);
  }

  // a greeting -> welcome + ask for the exercise to solve.
  if (isGreeting(q)) return make("greeting", [S.hello, K.lessonAsk], null, "");

  // "what can you do" -> present the lessons-assistant capabilities.
  if (isHelp(q)) return make("help", K.lessonHelp, null, "");

  // truly not understood -> ask a clear, lesson-focused clarifying question.
  return make("clarify", [K.lessonClarify()], null, "");
}

/**
 * Build the spoken/text greeting shown and spoken when the user ENTERS the app.
 * Arabic first, personalized with the registered name, and a special admin welcome.
 * @param {{name?:string, role?:string}} profile
 * @param {string} lang
 * @returns {{text:string, speak:string}}
 */
export function buildGreeting(profile = {}, lang = "ar") {
  const name = String((profile && profile.name) || "").trim();
  const role = (profile && profile.role) || "";
  const L = lang === "fr" || lang === "en" ? lang : "ar";

  if (L === "ar") {
    if (role === "admin") {
      return {
        text: `السلام عليكم${name ? " " + name : ""} يا مشرف خدماتي، مرحبا بيك في خدماتي 👌 كلش خدام مزيان وعندك تحديثات جديدة في لوحة التحكم. نتمنالك نهار موفق.`,
        speak: "السلام عليكم يا مشرف خدماتي، مرحبا بيك في خدماتي. كلش خدام مزيان وعندك تحديثات جديدة في لوحة التحكم. نتمنالك نهار موفق.",
      };
    }
    return {
      text: name
        ? `السلام عليكم ${name}، مرحبا بيك في خدماتي، واش تحتاج اليوم؟`
        : "السلام عليكم، مرحبا بيك في خدماتي، واش تحتاج اليوم؟",
      speak: name
        ? `السلام عليكم ${name}، مرحبا بيك في خدماتي، واش تحتاج اليوم؟`
        : "السلام عليكم، مرحبا بيك في خدماتي، واش تحتاج اليوم؟",
    };
  }

  if (L === "fr") {
    if (role === "admin") {
      return {
        text: `Bonjour${name ? " " + name : ""}, administrateur Khadamati ! Tout fonctionne bien 👌 vous avez de nouvelles mises à jour dans votre tableau de bord. Bonne journée.`,
        speak: "Bonjour administrateur Khadamati, bienvenue. Tout fonctionne bien et vous avez de nouvelles mises à jour dans votre tableau de bord. Bonne journée.",
      };
    }
    return {
      text: `Bonjour${name ? " " + name : ""}, bienvenue sur Khadamati. De quoi avez-vous besoin aujourd'hui ?`,
      speak: `Bonjour${name ? " " + name : ""}, bienvenue sur Khadamati. De quoi avez-vous besoin aujourd'hui ?`,
    };
  }

  if (role === "admin") {
    return {
      text: `Hello${name ? " " + name : ""}, Khadamati administrator! Everything works well 👌 you have new updates in your dashboard. Have a great day.`,
      speak: "Hello Khadamati administrator, welcome. Everything works well and you have new updates in your dashboard. Have a great day.",
    };
  }
  return {
    text: `Hello${name ? " " + name : ""}, welcome to Khadamati. What do you need today?`,
    speak: `Hello${name ? " " + name : ""}, welcome to Khadamati. What do you need today?`,
  };
}
