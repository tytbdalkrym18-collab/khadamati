/* ==========================================================================
   Khadamati · خدماتي — application
   Arabic-first (RTL) with Arabic / French / English switcher.
   Free browser text-to-speech (Web Speech API) — no paid API key.
   ========================================================================== */

import { buildAssistantReply, buildLessonAssistantReply, buildGreeting } from "./assistant-brain.js";
import { WORLD_COUNTRIES } from "./world-data.js";

const API = "/api";
const HTML = document.documentElement;

/* ------------------------------------------------------------------ i18n */
const I18N = {
  ar: {
    dir: "rtl",
    langName: "العربية",
    brandTag: "خدماتي · من الجزائر",
    searchPlaceholder: "ابحث عن خدمة أو حرفي",
    navHome: "الرئيسية",
    navWorkers: "الحرفيين",
    navTime: "نظم وقتك",
    navPolice: "الحماية · Police AI",
    navPoliceShort: "Police AI",
    navAi: "الذكاء الاصطناعي",
    navAiShort: "الذكاء",
    heroEyebrow: "من الحومة للحومة",
    heroTitle: "مهنيون من حومتك",
    heroLead: "اعثر على سبّاك، كهربائي، حلاق ومهنيين آخرين قريبين منك، واحجز مباشرة. من الجزائر إلى العالم.",
    statPros: "مهنيون موثوقون",
    statBooking: "حجز سهل وسريع",
    heroArtLabel: "خدماتي الذكية",
    heroArtTitle: "احجز حرفيك في دقائق",
    heroArtText: "ابحث حسب المهنة والمدينة وتواصل مباشرة مع مهني قريب منك.",
    categories: "التصنيفات",
    topWorkers: "أبرز الحرفيين",
    allWorkers: "كل الحرفيين",
    noResults: "لا توجد نتائج مطابقة. جرّب كلمة أخرى.",
    city: "المدينة",
    from: "ابتداءً من",
    perVisit: "للزيارة",
    reviews: "تقييم",
    bookNow: "احجز الآن",
    viewProfile: "عرض الملف",
    back: "رجوع",
    about: "نبذة",
    contactWhatsapp: "تواصل واتساب",
    bookingTitle: "حجز الخدمة",
    customerName: "الاسم الكامل",
    phone: "رقم الهاتف",
    address: "العنوان",
    date: "التاريخ",
    time: "الوقت",
    notes: "ملاحظات إضافية",
    confirmBooking: "تأكيد الحجز",
    bookingDone: "تم استلام طلب الحجز بنجاح!",
    yourCode: "رقم المتابعة",
    required: "يرجى إكمال الحقول المطلوبة",
    favorites: "المفضلة",
    addFavorite: "أضف للمفضلة",
    removeFavorite: "إزالة من المفضلة",
    savedToFavorites: "تضاف للمفضلة ❤",
    removedFromFavorites: "تحيّد من المفضلة",
    noFavorites: "ما زلت ما أضفت حتى حرفي للمفضلة. دوس على القلب ❤ عند أي حرفي.",
    share: "شارك",
    shareWorker: "شارك هذا الحرفي",
    shareApp: "شارك خدماتي",
    linkCopied: "تنسخ الرابط ✅",
    available: "متوفر الآن",
    unavailable: "غير متوفر حالياً",
    bestRated: "الأعلى تقييماً",
    filterCity: "كل المدن",
    cancelBooking: "إلغاء الحجز",
    bookingCancelled: "تم إلغاء الحجز. تقدر تعاود في أي وقت.",
    // time organizer
    timeTitle: "نظم وقتك",
    timeLead: "رتّب يومك بين العمل والصلاة والراحة، ودع مساعد خدماتي ينصحك بصوت واضح.",
    addSlot: "أضف وقتاً جديداً",
    slotLabel: "نشاط",
    slotPlaceholder: "مثال: زيارة حرفي",
    saveSlot: "حفظ",
    savedSlots: "أوقاتك المحفوظة",
    noSlots: "لا توجد أوقات بعد. أضف أول وقت من اليمين.",
    delete: "حذف",
    askAi: "اسأل مساعد الوقت",
    askPlaceholder: "اكتب سؤالك أو درسك...",
    modeGoals: "أهداف",
    modeLessons: "دروس",
    send: "إرسال",
    // police
    policeTitle: "الحماية · Police AI",
    policeLead: "أنا شرطة خدماتي الذكية — أساعدك على التحقق من الحرفيين والحفاظ على أمانك.",
    policeQuick1: "تحقق من حرفي",
    policeQuick2: "نصائح الأمان",
    policeQuick3: "أبلغ عن مشكلة",
    policePlaceholder: "اكتب سؤالك الأمني...",
    // ai helper
    aiTitle: "الذكاء الاصطناعي · الخدمات",
    aiLead: "اسأل عن أي خدمة، وسأقترح لك أفضل الحرفيين المتاحين مباشرة.",
    assistantName: "مساعد خدماتي",
    assistantHello: "مرحبا! كيفاش نقدر نعاونك اليوم؟ اسألني على حرفي ولا خدمة.",
    assistantPickService: "اختر الخدمة اللي تحتاجها:",
    assistantLike: "✅ يعجبني، احجز",
    assistantAnother: "🔄 حوس لي على واحد آخر",
    assistantNoService: "قولي نوع الخدمة (سبّاك، كهربائي، تكييف...) والولاية، ونقترحلك أفضل الحرفيين.",
    assistantSuggest: "نقترحلك هذا الحرفي 👇",
    assistantAskLike: "يعجبك هذا ولا نحوس لك على واحد آخر؟",
    // lessons assistant (separate)
    assistantLessonName: "مساعد الدروس",
    assistantLessonHello: "مرحبا بيك في مساعد الدروس 📚! اكتبلي درسك ولا تمرينك بالأرقام، ونحلّه معاك خطوة بخطوة.",
    lessonQuickTitle: "أمثلة سريعة:",
    lessonEg1: "حل لي 12 + 8",
    lessonEg2: "2x + 3 = 11",
    lessonEg3: "عندي مشكل ما نعرفش ننظم وقتي",
    // voice
    voiceOn: "الصوت مفعّل",
    voiceMuted: "الصوت مكتوم",
    replay: "إعادة",
    mute: "كتم",
    unmute: "تفعيل",
    stopVoice: "أوقف الصوت",
    speaking: "يتحدّث...",
    // misc
    loading: "جارٍ التحميل...",
    error: "حدث خطأ، أعد المحاولة.",
    langChanged: "تم تغيير اللغة",
    talk: "استمع",
    navAccount: "حسابي · دخول",
    accountTitle: "حسابي",
    loginTitle: "تسجيل الدخول",
    signupTitle: "إنشاء حساب جديد",
    logout: "تسجيل الخروج",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    fullName: "الاسم الكامل",
    phone: "رقم الهاتف",
    iAmCustomer: "أنا زبون",
    iAmCraftsman: "أنا حرفي",
    login: "دخول",
    signup: "إنشاء الحساب",
    haveAccount: "عندك حساب؟",
    noAccount: "ما عندكش حساب؟",
    welcomeBack: "مرحبا بيك",
    adminWelcomeTitle: "أهلا بيك يا مشرف خدماتي!",
    adminWelcomeMsg: "الخدمة خدامة مزيان! السيرفر الداخلي المجاني نشط، والدخول تاعك ناجح. هذي لوحة التحكم تاعك، وهنا تلقى كل حاجة.",
    adminDashboard: "لوحة التحكم",
    myAccount: "معلوماتي",
    myBookings: "حجوزاتي",
    noBookings: "ما عندك حتى حجز بعد.",
    roleLabel: "الصفة",
    customer: "زبون",
    craftsman: "حرفي",
    countryLabel: "البلد",
    currencyLabel: "العملة",
    chooseCountry: "اختر بلدك",
    regionSettings: "اختيار الدولة واللغة والعملة",
    regionTitle: "الدولة واللغة والعملة",
    regionLead: "اختر دولتك وعملتك من كل العالم، ويمكنك تغيير لغة الواجهة من الأسفل.",
    regionCountry: "الدولة",
    regionCountryHint: "250 دولة وإقليم",
    regionSearch: "ابحث باسم الدولة أو العملة أو اللغة",
    regionCurrency: "العملة",
    regionLanguage: "اللغة",
    regionNoResults: "ما لقيناش دولة بهذا الاسم.",
    regionDone: "تم",
    adminOverview: "نظرة عامة",
    totalWorkers: "الحرفيين",
    totalBookings: "الحجوزات",
    securityTitle: "الأمان · حسابات مشتبه بها",
    securityNone: "ما كاينش حسابات مشتبه بها. كلشي مزيان!",
    reasonDuplicateName: "نفس الاسم",
    reasonDuplicatePhone: "نفس رقم الهاتف",
    reasonDuplicatePhoto: "نفس الصورة",
    approve: "موافقة",
    block: "حظر",
    blockReason: "السبب: حساب مكرر / مزيّف",
    reviewed: "تمت المراجعة",
    feeTitle: "ملفك المهني",
    feeDesc: "التسجيل والظهور مجانيان، وملفك يبان للزبائن فوراً، والذكاء الاصطناعي يشتغل معاك. أول ما يلقى لك طلب زبون حقيقي مطابق، نعلموك هنا.",
    feeActive: "الدفع عند طلب الزبون مفعّل",
    feeRemoved: "الدفع موقوف (مجاني للجميع)",
    toggleFee: "تفعيل / إيقاف الدفع عند طلب الزبون",
    payFee: "تأكيد دفع طلب الزبون",
    feePaid: "ملفك ظاهر ✓",
    feeUnpaid: "ما خلّصتش الرسوم",
    emailDelivery: "إرسال البريد الإلكتروني",
    emailNotConfigured: "غير مُهيّأ (يحتاج مفتاح مزوّد بريد مجاني)",
    alarmTitle: "منبّه نظم وقتك",
    alarmDesc: "سجّل وقتك (عمل، صلاة، نوم...) والمساعد يهدر معاك بالصوت في الوقت المحدد.",
    addAlarm: "أضف منبّه",
    alarmOn: "المنبّه مفعّل",
    alarmOff: "المنبّه متوقف",
    locationOk: "دخول عادي، بلا مشكل.",
    locationSuspicious: "تنبيه: دخول من مكان غريب!",
  },
  fr: {
    dir: "ltr",
    langName: "Français",
    brandTag: "Khadamati · depuis l'Algérie",
    searchPlaceholder: "Rechercher un service ou un artisan",
    navHome: "Accueil",
    navWorkers: "Artisans",
    navTime: "Organise ton temps",
    navPolice: "Protection · Police IA",
    navPoliceShort: "Police IA",
    navAi: "Intelligence IA",
    navAiShort: "IA",
    heroEyebrow: "De quartier en quartier",
    heroTitle: "Des pros près de chez vous",
    heroLead: "Trouvez plombier, électricien, coiffeur et autres pros près de vous, et réservez directement. De l'Algérie au monde.",
    statPros: "Pros de confiance",
    statBooking: "Réservation simple",
    heroArtLabel: "Khadamati intelligence",
    heroArtTitle: "Réservez votre artisan en quelques minutes",
    heroArtText: "Cherchez par métier et par ville et contactez directement un pro proche de vous.",
    categories: "Catégories",
    topWorkers: "Artisans en vedette",
    allWorkers: "Tous les artisans",
    noResults: "Aucun résultat. Essayez un autre mot.",
    city: "Ville",
    from: "à partir de",
    perVisit: "/ visite",
    reviews: "avis",
    bookNow: "Réserver",
    viewProfile: "Voir le profil",
    back: "Retour",
    about: "À propos",
    contactWhatsapp: "Contacter sur WhatsApp",
    bookingTitle: "Réserver le service",
    customerName: "Nom complet",
    phone: "Téléphone",
    address: "Adresse",
    date: "Date",
    time: "Heure",
    notes: "Notes",
    confirmBooking: "Confirmer la réservation",
    bookingDone: "Votre demande de réservation a bien été reçue !",
    yourCode: "Code de suivi",
    required: "Veuillez remplir les champs requis",
    favorites: "Favoris",
    addFavorite: "Ajouter aux favoris",
    removeFavorite: "Retirer des favoris",
    savedToFavorites: "Ajouté aux favoris ❤",
    removedFromFavorites: "Retiré des favoris",
    noFavorites: "Vous n'avez pas encore d'artisan favori. Touchez le cœur ❤ sur un artisan.",
    share: "Partager",
    shareWorker: "Partager cet artisan",
    shareApp: "Partager Khadamati",
    linkCopied: "Lien copié ✅",
    available: "Disponible",
    unavailable: "Indisponible",
    bestRated: "Les mieux notés",
    filterCity: "Toutes les villes",
    cancelBooking: "Annuler",
    bookingCancelled: "Réservation annulée. Vous pouvez réessayer quand vous voulez.",
    timeTitle: "Organise ton temps",
    timeLead: "Organisez votre journée entre travail, prière et repos, avec des conseils vocaux clairs.",
    addSlot: "Ajouter un créneau",
    slotLabel: "Activité",
    slotPlaceholder: "ex. Visite d'un artisan",
    saveSlot: "Enregistrer",
    savedSlots: "Vos créneaux enregistrés",
    noSlots: "Aucun créneau pour l'instant. Ajoutez le premier.",
    delete: "Supprimer",
    askAi: "Demander à l'assistant",
    askPlaceholder: "Écrivez votre question ou leçon...",
    modeGoals: "Objectifs",
    modeLessons: "Leçons",
    send: "Envoyer",
    policeTitle: "Protection · Police IA",
    policeLead: "Je suis la Police IA de Khadamati — je vous aide à vérifier les artisans et à rester en sécurité.",
    policeQuick1: "Vérifier un artisan",
    policeQuick2: "Conseils de sécurité",
    policeQuick3: "Signaler un problème",
    policePlaceholder: "Écrivez votre question de sécurité...",
    aiTitle: "Intelligence IA · Services",
    aiLead: "Demandez n'importe quel service, je vous propose les meilleurs artisans disponibles.",
    assistantName: "Assistant Khadamati",
    assistantHello: "Bonjour ! Comment puis-je vous aider aujourd'hui ? Demandez-moi un artisan ou un service.",
    assistantPickService: "Choisissez le service dont vous avez besoin :",
    assistantLike: "✅ Ça me plaît, réserver",
    assistantAnother: "🔄 Cherchez-en un autre",
    assistantNoService: "Dites-moi le service souhaité (plombier, électricien, climatisation...) et votre ville.",
    assistantSuggest: "Je vous propose cet artisan 👇",
    assistantAskLike: "Celui-ci vous plaît, ou j'en cherche un autre ?",
    // lessons assistant (separate)
    assistantLessonName: "Assistant Cours",
    assistantLessonHello: "Bienvenue dans l'assistant des cours 📚 ! Écrivez votre exercice avec des chiffres, je le résous pas à pas.",
    lessonQuickTitle: "Exemples rapides :",
    lessonEg1: "Résous 12 + 8",
    lessonEg2: "2x + 3 = 11",
    lessonEg3: "J'ai un problème, je n'arrive pas à organiser mon temps",
    voiceOn: "Voix activée",
    voiceMuted: "Voix coupée",
    replay: "Rejouer",
    mute: "Couper",
    unmute: "Activer",
    stopVoice: "Arrêter la voix",
    speaking: "Parle...",
    loading: "Chargement...",
    error: "Une erreur est survenue, réessayez.",
    langChanged: "Langue changée",
    talk: "Écouter",
    navAccount: "Compte · Connexion",
    accountTitle: "Mon compte",
    loginTitle: "Connexion",
    signupTitle: "Créer un compte",
    logout: "Déconnexion",
    email: "E-mail",
    password: "Mot de passe",
    fullName: "Nom complet",
    phone: "Téléphone",
    iAmCustomer: "Je suis client",
    iAmCraftsman: "Je suis artisan",
    login: "Se connecter",
    signup: "Créer le compte",
    haveAccount: "Vous avez un compte ?",
    noAccount: "Pas encore de compte ?",
    welcomeBack: "Bon retour",
    adminWelcomeTitle: "Bienvenue, administrateur Khadamati !",
    adminWelcomeMsg: "Tout est prêt : le serveur interne gratuit fonctionne et votre connexion est réussie. Voici votre tableau de bord.",
    adminDashboard: "Tableau de bord",
    myAccount: "Mes informations",
    myBookings: "Mes réservations",
    noBookings: "Aucune réservation pour l'instant.",
    roleLabel: "Rôle",
    customer: "Client",
    craftsman: "Artisan",
    countryLabel: "Pays",
    currencyLabel: "Devise",
    chooseCountry: "Choisissez votre pays",
    regionSettings: "Choisir le pays, la langue et la devise",
    regionTitle: "Pays, langue et devise",
    regionLead: "Choisissez votre pays et votre devise dans le monde entier ; vous pouvez changer la langue ci-dessous.",
    regionCountry: "Pays",
    regionCountryHint: "250 pays et territoires",
    regionSearch: "Rechercher par pays, devise ou langue",
    regionCurrency: "Devise",
    regionLanguage: "Langue",
    regionNoResults: "Aucun pays trouvé.",
    regionDone: "Terminé",
    adminOverview: "Aperçu",
    totalWorkers: "Artisans",
    totalBookings: "Réservations",
    securityTitle: "Sécurité · Comptes suspects",
    securityNone: "Aucun compte suspect. Tout est en ordre !",
    reasonDuplicateName: "Même nom",
    reasonDuplicatePhone: "Même numéro",
    reasonDuplicatePhoto: "Même photo",
    approve: "Approuver",
    block: "Bloquer",
    blockReason: "Motif : compte dupliqué / faux",
    reviewed: "Examiné",
    feeTitle: "Profil professionnel",
    feeDesc: "L’inscription et la visibilité sont gratuites, votre profil apparaît immédiatement et l’IA fonctionne avec vous. Dès qu’une vraie demande client correspond, vous êtes prévenu ici.",
    feeActive: "Paiement à la demande client activé",
    feeRemoved: "Paiement désactivé (gratuit pour tous)",
    toggleFee: "Activer / désactiver le paiement à la demande",
    payFee: "Confirmer le paiement de la demande",
    feePaid: "Profil visible ✓",
    feeUnpaid: "Frais non payés",
    emailDelivery: "Envoi d'e-mails",
    emailNotConfigured: "Non configuré (clé d'un fournisseur gratuit requise)",
    alarmTitle: "Alarme Organise ton temps",
    alarmDesc: "Enregistrez un moment (travail, prière, sommeil...) et l'assistant vous parle à l'heure prévue.",
    addAlarm: "Ajouter une alarme",
    alarmOn: "Alarme activée",
    alarmOff: "Alarme désactivée",
    locationOk: "Connexion normale, aucun souci.",
    locationSuspicious: "Alerte : connexion depuis un lieu inhabituel !",
  },
  en: {
    dir: "ltr",
    langName: "English",
    brandTag: "Khadamati · from Algeria",
    searchPlaceholder: "Search a service or craftsman",
    navHome: "Home",
    navWorkers: "Craftsmen",
    navTime: "Time Organizer",
    navPolice: "Protection · Police AI",
    navPoliceShort: "Police AI",
    navAi: "AI Helper",
    navAiShort: "AI",
    heroEyebrow: "Neighbour to neighbour",
    heroTitle: "Local pros near you",
    heroLead: "Find plumbers, electricians, barbers and more near you, and book directly. From Algeria to the world.",
    statPros: "Trusted pros",
    statBooking: "Easy booking",
    heroArtLabel: "Khadamati intelligence",
    heroArtTitle: "Book your craftsman in minutes",
    heroArtText: "Search by trade and city, then contact a pro near you directly.",
    categories: "Categories",
    topWorkers: "Featured craftsmen",
    allWorkers: "All craftsmen",
    noResults: "No matching results. Try another word.",
    city: "City",
    from: "from",
    perVisit: "/ visit",
    reviews: "reviews",
    bookNow: "Book now",
    viewProfile: "View profile",
    back: "Back",
    about: "About",
    contactWhatsapp: "Contact on WhatsApp",
    bookingTitle: "Book the service",
    customerName: "Full name",
    phone: "Phone number",
    address: "Address",
    date: "Date",
    time: "Time",
    notes: "Notes",
    confirmBooking: "Confirm booking",
    bookingDone: "Your booking request was received!",
    yourCode: "Tracking code",
    required: "Please complete the required fields",
    favorites: "Favorites",
    addFavorite: "Add to favorites",
    removeFavorite: "Remove from favorites",
    savedToFavorites: "Added to favorites ❤",
    removedFromFavorites: "Removed from favorites",
    noFavorites: "No favorite craftsman yet. Tap the heart ❤ on any craftsman.",
    share: "Share",
    shareWorker: "Share this craftsman",
    shareApp: "Share Khadamati",
    linkCopied: "Link copied ✅",
    available: "Available now",
    unavailable: "Unavailable",
    bestRated: "Top rated",
    filterCity: "All cities",
    cancelBooking: "Cancel",
    bookingCancelled: "Booking cancelled. You can try again anytime.",
    timeTitle: "Time Organizer",
    timeLead: "Plan your day across work, prayer and rest, with clear voice guidance.",
    addSlot: "Add a new time",
    slotLabel: "Activity",
    slotPlaceholder: "e.g. Craftsman visit",
    saveSlot: "Save",
    savedSlots: "Your saved times",
    noSlots: "No times yet. Add your first one.",
    delete: "Delete",
    askAi: "Ask the time assistant",
    askPlaceholder: "Type your question or lesson...",
    modeGoals: "Goals",
    modeLessons: "Lessons",
    send: "Send",
    policeTitle: "Protection · Police AI",
    policeLead: "I am Khadamati's smart Police AI — I help you verify craftsmen and stay safe.",
    policeQuick1: "Verify a craftsman",
    policeQuick2: "Safety tips",
    policeQuick3: "Report a problem",
    policePlaceholder: "Type your safety question...",
    aiTitle: "AI Helper · Services",
    aiLead: "Ask for any service and I will suggest the best available craftsmen.",
    assistantName: "Khadamati Assistant",
    assistantHello: "Hi! How can I help you today? Ask me for a craftsman or a service.",
    assistantPickService: "Choose the service you need:",
    assistantLike: "✅ I like it, book",
    assistantAnother: "🔄 Find another one",
    assistantNoService: "Tell me the service you need (plumber, electrician, AC...) and your city.",
    assistantSuggest: "Here is a craftsman for you 👇",
    assistantAskLike: "Do you like this one, or should I find another?",
    // lessons assistant (separate)
    assistantLessonName: "Lessons Assistant",
    assistantLessonHello: "Welcome to the Lessons Assistant 📚! Write your exercise with numbers, I will solve it step by step.",
    lessonQuickTitle: "Quick examples:",
    lessonEg1: "Solve 12 + 8",
    lessonEg2: "2x + 3 = 11",
    lessonEg3: "I have a problem, I can't organize my time",
    voiceOn: "Voice on",
    voiceMuted: "Voice muted",
    replay: "Replay",
    mute: "Mute",
    unmute: "Unmute",
    stopVoice: "Stop voice",
    speaking: "Speaking...",
    loading: "Loading...",
    error: "Something went wrong, please retry.",
    langChanged: "Language changed",
    talk: "Listen",
    navAccount: "Account · Login",
    accountTitle: "My account",
    loginTitle: "Log in",
    signupTitle: "Create account",
    logout: "Log out",
    email: "Email",
    password: "Password",
    fullName: "Full name",
    phone: "Phone number",
    iAmCustomer: "I am a customer",
    iAmCraftsman: "I am a craftsman",
    login: "Log in",
    signup: "Create account",
    haveAccount: "Already have an account?",
    noAccount: "No account yet?",
    welcomeBack: "Welcome back",
    adminWelcomeTitle: "Welcome, Khadamati administrator!",
    adminWelcomeMsg: "All good! The free internal server is running and your login succeeded. Here is your dashboard.",
    adminDashboard: "Admin dashboard",
    myAccount: "My information",
    myBookings: "My bookings",
    noBookings: "No bookings yet.",
    roleLabel: "Role",
    customer: "Customer",
    craftsman: "Craftsman",
    countryLabel: "Country",
    currencyLabel: "Currency",
    chooseCountry: "Choose your country",
    regionSettings: "Choose country, language and currency",
    regionTitle: "Country, language and currency",
    regionLead: "Choose your country and currency from around the world; you can change the language below.",
    regionCountry: "Country",
    regionCountryHint: "250 countries and territories",
    regionSearch: "Search by country, currency or language",
    regionCurrency: "Currency",
    regionLanguage: "Language",
    regionNoResults: "No country matches this search.",
    regionDone: "Done",
    adminOverview: "Overview",
    totalWorkers: "Craftsmen",
    totalBookings: "Bookings",
    securityTitle: "Security · Suspected accounts",
    securityNone: "No suspected accounts. Everything is fine!",
    reasonDuplicateName: "Same name",
    reasonDuplicatePhone: "Same phone number",
    reasonDuplicatePhoto: "Same photo",
    approve: "Approve",
    block: "Block",
    blockReason: "Reason: duplicate / fake account",
    reviewed: "Reviewed",
    feeTitle: "Professional profile",
    feeDesc: "Registration and visibility are free, your profile appears immediately and AI works with you. As soon as a real matching customer request arrives, you are notified here.",
    feeActive: "Payment on customer request enabled",
    feeRemoved: "Payment off (free for everyone)",
    toggleFee: "Enable / disable payment on customer request",
    payFee: "Confirm request payment",
    feePaid: "Profile visible ✓",
    feeUnpaid: "Fee not paid",
    emailDelivery: "Email delivery",
    emailNotConfigured: "Not configured (a free provider key is required)",
    alarmTitle: "Time Organizer alarm",
    alarmDesc: "Save a time (work, prayer, sleep...) and the assistant speaks to you at the set time.",
    addAlarm: "Add alarm",
    alarmOn: "Alarm on",
    alarmOff: "Alarm off",
    locationOk: "Normal login, no problem.",
    locationSuspicious: "Alert: login from a strange location!",
  },
};

const CATEGORY_LABELS = {
  Plombier: { ar: "سبّاك", fr: "Plombier", en: "Plumber" },
  Electricien: { ar: "كهربائي", fr: "Électricien", en: "Electrician" },
  Climatisation: { ar: "تكييف", fr: "Climatisation", en: "Air conditioning" },
  Coiffeur: { ar: "حلاق", fr: "Coiffeur", en: "Barber" },
  Lavage: { ar: "غسيل السيارات", fr: "Lavage auto", en: "Car wash" },
  Dépannage: { ar: "تصليح", fr: "Dépannage", en: "Repairs" },
  Livraison: { ar: "توصيل", fr: "Livraison", en: "Delivery" },
  Menuisier: { ar: "نجار", fr: "Menuisier", en: "Carpenter" },
};

const CITY_LABELS = {
  "الجزائر": { ar: "الجزائر", fr: "Alger", en: "Algiers" },
  "وهران": { ar: "وهران", fr: "Oran", en: "Oran" },
  "أدرار": { ar: "أدرار", fr: "Adrar", en: "Adrar" },
};

/* ------------------------------------------------------------------ state */
const state = {
  lang: localStorage.getItem("khadamati.lang") || "ar", // Arabic first by default
  muted: localStorage.getItem("khadamati.muted") === "1",
  workers: [],
  allWorkers: [],
  filters: { q: "", category: "", city: "" },
  favorites: JSON.parse(localStorage.getItem("khadamati.favorites") || "[]"),
  lastSpoken: null,
  speaking: false,
  assistantOpen: false,
  assistantMessages: [],
  assistantCategory: "",
  assistantRejected: [],
  assistantCandidateId: null,
  assistantGreeted: false,
  entryGreeting: "",
  // lessons assistant (completely separate from the app assistant)
  lessonOpen: false,
  lessonMessages: [],
  lessonGreeted: false,
  greetOnEntryDone: false,
  aiMessages: [],
  policeMessages: [],
  timeMessages: [],
  slots: JSON.parse(localStorage.getItem("khadamati.slots") || "[]"),
  // account / auth
  user: JSON.parse(localStorage.getItem("khadamati.user") || "null"),
  authMode: "login", // login | signup
  authRole: "customer", // customer | craftsman
  authError: "",
  // global (all countries / currencies / languages)
  countryCode: localStorage.getItem("khadamati.country") || "DZ",
  currency: localStorage.getItem("khadamati.currency") || "",
  regionOpen: false,
  regionQuery: "",
  rates: null, // free live exchange rates, base DZD (1 DZD = rates[X] X)
  // admin
  adminUnlocked: sessionStorage.getItem("khadamati.admin") === "1",
  adminError: "",
  adminOverview: null,
  adminWorkers: [],
  adminSuspects: [],
  feeStatus: null,
  emailStatus: null,
  // time-organizer alarms
  alarms: JSON.parse(localStorage.getItem("khadamati.alarms") || "[]"),
};

const t = (key) => (I18N[state.lang] && I18N[state.lang][key]) || I18N.ar[key] || key;
const catLabel = (cat) => (CATEGORY_LABELS[cat] && CATEGORY_LABELS[cat][state.lang]) || cat;
const cityLabel = (city) => (CITY_LABELS[city] && CITY_LABELS[city][state.lang]) || city;
const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const numberLocale = () => (state.lang === "ar" ? "ar-DZ" : state.lang === "fr" ? "fr-FR" : "en-US");
const fmtPrice = (n) => new Intl.NumberFormat(numberLocale()).format(Number(n) || 0);

/* ------------------------------------------------------------------ favorites */
const isFav = (id) => state.favorites.some((f) => String(f) === String(id));
function toggleFavorite(id) {
  if (isFav(id)) {
    state.favorites = state.favorites.filter((f) => String(f) !== String(id));
    showToast(t("removedFromFavorites"));
  } else {
    state.favorites.push(String(id));
    showToast(t("savedToFavorites"));
    speak(t("savedToFavorites"));
  }
  localStorage.setItem("khadamati.favorites", JSON.stringify(state.favorites));
  render();
}

/* ------------------------------------------------------------------ share (free: native share / copy link) */
const APP_URL = "https://khadamati-one-pro.vercel.app/";
const workerUrl = (id) => `${APP_URL}#/worker/${id}`;
async function shareLink(title, text, url) {
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); return; } catch (_e) { return; }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    showToast(t("linkCopied"));
  } catch (_e) {
    try { window.prompt(t("share"), url); } catch (_e2) { /* ignore */ }
  }
}
function shareApp() {
  shareLink("Khadamati · خدماتي", `${t("heroTitle")} — ${t("heroLead")}`, APP_URL);
}
function shareWorker(id) {
  const w = (state.allWorkers.length ? state.allWorkers : state.workers).find((x) => String(x.id) === String(id));
  if (!w) { shareApp(); return; }
  shareLink(`${w.name} · Khadamati`, `${w.name} — ${catLabel(w.category)} · ${cityLabel(w.city)} · ${money(w.priceDzd)} ${t("perVisit")}`, workerUrl(w.id));
}

function cancelBooking() {
  const form = document.getElementById("booking-form");
  if (form) form.reset();
  const res = document.getElementById("booking-result");
  if (res) { res.classList.add("hidden"); res.innerHTML = ""; }
  const box = document.getElementById("booking-cancel");
  if (box) box.classList.add("hidden");
  showToast(t("bookingCancelled"));
}

/* ------------------------------------------------------------------ voice (free Web Speech API) */
const VOICE_LOCALE = { ar: "ar-SA", fr: "fr-FR", en: "en-US" };
let voicesCache = [];
function loadVoices() {
  if (!("speechSynthesis" in window)) return;
  voicesCache = window.speechSynthesis.getVoices() || [];
}
if ("speechSynthesis" in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}
// Free browser voices only. We prefer a MALE voice in every language.
const MALE_VOICE_HINTS = [
  "majed", "maged", "hamza", "tarik", "tariq", "hassan", "ali", "male", "man",
  "thomas", "henri", "guillaume", "nicolas", "paul", "david", "george", "daniel",
  "mark", "alex", "fred", "james", "guy", "youssef", "khalid", "naayf",
];
function pickVoice(lang) {
  if (!voicesCache.length) loadVoices();
  const want = VOICE_LOCALE[lang] || "en-US";
  const base = want.split("-")[0];
  const inLang = voicesCache.filter((v) => v.lang === want).length
    ? voicesCache.filter((v) => v.lang === want)
    : voicesCache.filter((v) => v.lang && v.lang.toLowerCase().startsWith(base));
  const isMale = (v) => MALE_VOICE_HINTS.some((h) => String(v.name || "").toLowerCase().includes(h));
  return (
    inLang.find(isMale) || // prefer a male voice first
    voicesCache.find((v) => v.lang === want) ||
    inLang[0] ||
    null
  );
}
// Speak text out loud in the selected language. Uses only the browser's free voices.
function speak(text, lang = state.lang, onStart = null) {
  const clean = String(text || "").replace(/[*_`#]/g, "").trim();
  if (!clean) return;
  if (!("speechSynthesis" in window)) return;
  state.lastSpoken = { text: clean, lang }; // keep for the "replay" button
  if (state.muted) return;
  try {
    const synth = window.speechSynthesis;
    // Cancelling a queue that is already idle blocks speech on iOS/Safari.
    if (synth.speaking || synth.pending) synth.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = VOICE_LOCALE[lang] || "en-US";
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.rate = 0.98;
    u.pitch = 1;
    u.onstart = () => { state.speaking = true; renderVoiceIndicators(); if (onStart) onStart(); };
    u.onend = () => { state.speaking = false; renderVoiceIndicators(); };
    u.onerror = () => { state.speaking = false; renderVoiceIndicators(); };
    synth.speak(u);
    if (synth.paused) synth.resume();
  } catch (e) { /* ignore */ }
}
function stopSpeaking() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  state.speaking = false;
  renderVoiceIndicators();
}
function toggleMute() {
  state.muted = !state.muted;
  localStorage.setItem("khadamati.muted", state.muted ? "1" : "0");
  if (state.muted) stopSpeaking();
  render();
  showToast(state.muted ? t("voiceMuted") : t("voiceOn"));
}
function replayVoice() {
  if (state.muted) { showToast(t("voiceMuted")); return; }
  if (state.lastSpoken) speak(state.lastSpoken.text, state.lastSpoken.lang);
}

/* ------------------------------------------------------------------ data */
async function api(path, options) {
  const res = await fetch(API + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}
// Safe local copy so workers ALWAYS appear even if the API is temporarily unavailable.
const FALLBACK_WORKERS = [];

async function loadWorkers() {
  const code = String(state.countryCode || "DZ").toUpperCase();
  try {
    const raw = await api(`/workers?countryCode=${encodeURIComponent(code)}`);
    const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.workers) ? raw.workers : []);
    state.allWorkers = list;
  } catch (e) {
    state.allWorkers = [];
  }
  computeFiltered();
}

// Filtering happens on the client, so tapping a category ALWAYS shows the workers we already have.
function computeFiltered() {
  const q = state.filters.q.trim().toLowerCase();
  let list = state.allWorkers.filter((w) => {
    if (String(w.countryCode || "DZ").toUpperCase() !== String(state.countryCode || "DZ").toUpperCase()) return false;
    if (state.filters.category && w.category !== state.filters.category) return false;
    if (state.filters.city && w.city !== state.filters.city) return false;
    if (q && !`${w.name} ${w.category} ${w.city} ${w.description || ""}`.toLowerCase().includes(q)) return false;
    return true;
  });
  // Never show the "no results" state while real workers exist.
  if (!list.length && state.allWorkers.length) list = state.allWorkers.slice();
  state.workers = list;
}

/* ------------------------------------------------------------------ icons */
const ICON = {
  search: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  pin: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  star: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/></svg>',
  check: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m20 6-11 11-5-5"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/></svg>',
  tools: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2-2Z"/></svg>',
  clock: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  shield: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6Z"/><path d="m9 12 2 2 4-4"/></svg>',
  spark: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/></svg>',
  send: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4Z"/></svg>',
  replay: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7M3 3v5h5"/></svg>',
  speak: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a9 9 0 0 1 0 12"/></svg>',
  mute: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4Z"/><path d="m17 9 4 6M21 9l-4 6"/></svg>',
  stop: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  globe: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>',
  chat: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H8l-5 3 1.5-4.5A8 8 0 1 1 21 12Z"/></svg>',
  whatsapp: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.8-4.4-4-.1-.2-1.1-1.4-1.1-2.7s.7-1.9 1-2.2c.2-.2.4-.3.6-.3h.4c.1 0 .3 0 .5.4l.7 1.6c.1.1.1.3 0 .4l-.3.4-.3.3c-.1.1-.2.3-.1.5.1.2.6 1 1.3 1.6.9.8 1.6 1 1.8 1.1.2.1.3.1.5-.1l.6-.7c.1-.2.3-.2.5-.1l1.5.7c.2.1.4.2.4.3.1.2.1.9-.1 1.4Z"/></svg>',
  user: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  lock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  heart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13Z"/></svg>',
  heartFill: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13Z"/></svg>',
  share: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.6 6.8-4.2M8.6 13.4l6.8 4.2"/></svg>',
};

/* ------------------------------------------------------------------ toast */
let toastTimer;
function showToast(msg) {
  let el = document.querySelector(".toast");
  if (!el) { el = document.createElement("div"); el.className = "toast"; document.body.appendChild(el); }
  el.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 2600);
}

/* ------------------------------------------------------------------ router */
function parseRoute() {
  const hash = location.hash.replace(/^#/, "") || "/";
  const parts = hash.split("/").filter(Boolean);
  if (parts.length === 0) return { name: "home" };
  if (parts[0] === "services") return { name: "services" };
  if (parts[0] === "worker") return { name: "worker", id: parts[1] };
  if (parts[0] === "time-organizer") return { name: "time" };
  if (parts[0] === "police-ai") return { name: "police" };
  if (parts[0] === "ai-helper") return { name: "ai" };
  if (parts[0] === "account") return { name: "account" };
  return { name: "home" };
}
function navigate(path) { location.hash = path; }
function currentNavName() { return parseRoute().name; }

/* ------------------------------------------------------------------ components */
function langSwitcher() {
  return `<div class="lang-switch" role="group" aria-label="Language">
    ${["ar", "fr", "en"].map((code) =>
      `<button data-lang="${code}" class="${state.lang === code ? "active" : ""}">${I18N[code].langName}</button>`
    ).join("")}
  </div>`;
}

function voiceControls(idPrefix) {
  return `<div class="voice-bar" data-voicebar="${idPrefix}">
    <button class="voice-btn ${state.muted ? "muted" : "on"}" data-action="toggle-mute" title="${state.muted ? t("unmute") : t("mute")}">
      ${state.muted ? ICON.mute : ICON.speak}<span>${state.muted ? t("voiceMuted") + " · " + t("unmute") : t("voiceOn")}</span>
    </button>
    <button class="voice-btn" data-action="replay">${ICON.replay}<span>${t("replay")}</span></button>
    <button class="voice-btn" data-action="stop">${ICON.stop}<span>${t("stopVoice")}</span></button>
    <span class="voice-status" data-speaking hidden><span class="speaking-dot"></span>${t("speaking")}</span>
  </div>`;
}

function workerCard(w) {
  const photo = w.photoUrl || "/images/worker-plumber.jpg";
  const available = w.available !== false;
  const fav = isFav(w.id);
  return `<article class="worker-card" data-worker="${w.id}">
    <div class="thumb">
      <img src="${escapeHtml(photo)}" alt="${escapeHtml(w.name)}" loading="lazy" />
      ${w.topListing ? `<span class="worker-badge">★ ${t("topWorkers").split(" ")[0]}</span>` : ""}
      <span class="avail-badge ${available ? "ok" : "off"}">${available ? t("available") : t("unavailable")}</span>
      <div class="thumb-actions">
        <button type="button" class="icon-round ${fav ? "is-fav" : ""}" data-fav="${w.id}" title="${fav ? t("removeFavorite") : t("addFavorite")}" aria-label="${fav ? t("removeFavorite") : t("addFavorite")}">${fav ? ICON.heartFill : ICON.heart}</button>
        <button type="button" class="icon-round" data-share-worker="${w.id}" title="${t("shareWorker")}" aria-label="${t("shareWorker")}">${ICON.share}</button>
      </div>
    </div>
    <div class="worker-body">
      <div>
        <p class="worker-name">${escapeHtml(w.name)}</p>
        <span class="worker-cat">${escapeHtml(catLabel(w.category))}</span>
      </div>
      <p class="worker-desc">${escapeHtml(w.description || "")}</p>
      <div class="worker-meta">
        <span class="rating">${ICON.star}${Number(w.rating).toFixed(1)} <span class="muted">(${w.reviewCount} ${t("reviews")})</span></span>
        <span class="price">${t("from")} ${money(w.priceDzd)} <small>${t("perVisit")}</small></span>
      </div>
      <div class="worker-meta">
        <span class="muted" style="display:inline-flex;align-items:center;gap:5px">${ICON.pin}${escapeHtml(cityLabel(w.city))}</span>
        <a class="btn-primary" style="min-height:40px;padding:8px 16px;font-size:14px" href="#/worker/${w.id}">${t("bookNow")}</a>
      </div>
    </div>
  </article>`;
}

function chipsRow() {
  const cats = Object.keys(CATEGORY_LABELS);
  return `<div class="chips">
    <button class="pill ${!state.filters.category ? "active" : ""}" data-cat="">${t("navWorkers")}</button>
    ${cats.map((c) => `<button class="pill ${state.filters.category === c ? "active" : ""}" data-cat="${c}">${escapeHtml(catLabel(c))}</button>`).join("")}
  </div>`;
}

// Search by CITY: the cities that actually have workers (never empty ones).
function citiesRow() {
  const cities = [...new Set(state.allWorkers.map((w) => w.city).filter(Boolean))];
  if (!cities.length) return "";
  return `<div class="chips" style="margin-top:10px">
    <button class="pill ${!state.filters.city ? "active" : ""}" data-city="">${t("filterCity")}</button>
    ${cities.map((c) => `<button class="pill ${state.filters.city === c ? "active" : ""}" data-city="${escapeHtml(c)}">${escapeHtml(cityLabel(c))}</button>`).join("")}
  </div>`;
}

function gridHtml(list) {
  if (!list || !list.length) return `<div class="empty">${t("noResults")}</div>`;
  return `<div class="cards-grid">${list.map(workerCard).join("")}</div>`;
}

function workerGrid() {
  return gridHtml(state.workers.length ? state.workers : state.allWorkers);
}

// "Best workers" — same workers, ordered by rating so the most trusted show first.
function bestWorkers(limit) {
  const pool = state.workers.length ? state.workers : state.allWorkers;
  const list = pool.slice().sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
  return limit ? list.slice(0, limit) : list;
}

// Favorites — the workers the customer saved with the heart ❤ (kept on the phone).
function favoritesSection() {
  if (!state.favorites.length) return "";
  const pool = state.allWorkers.length ? state.allWorkers : state.workers;
  const favs = state.favorites.map((id) => pool.find((w) => String(w.id) === String(id))).filter(Boolean);
  return `
    <div class="section-head">
      <div><h2 class="section-title">❤ ${t("favorites")}</h2></div>
    </div>
    ${gridHtml(favs)}`;
}

/* ------------------------------------------------------------------ pages */
function registrationStrip() {
  const copy = {
    ar: { pro: "تسجيل كمهني", seller: "تسجيل كتاجر", customer: "تسجيل كزبون", emergency: "الإسعاف والطوارئ", note: "التسجيل مجاني • ملفك يبان للزبائن فوراً • الذكاء الاصطناعي يخدم معاك • الزبائن يتواصلوا معاك داخل خدماتي" },
    fr: { pro: "Inscription pro", seller: "Inscription commerçant", customer: "Inscription client", emergency: "Urgences", note: "Inscription gratuite • profil visible immédiatement • les clients vous contactent sur Khadamati" },
    en: { pro: "Register as a pro", seller: "Register as a seller", customer: "Register as a customer", emergency: "Emergency", note: "Free registration • profile visible immediately • customers contact you on Khadamati" },
  }[state.lang] || { pro: "تسجيل كمهني", seller: "تسجيل كتاجر", customer: "تسجيل كزبون", emergency: "الإسعاف والطوارئ", note: "التسجيل مجاني • ملفك يبان للزبائن فوراً • الذكاء الاصطناعي يخدم معاك • الزبائن يتواصلوا معاك داخل خدماتي" };
  return `
  <section class="kh-reg-strip" aria-label="${copy.pro}">
    <div class="kh-reg-strip-head">
      <strong>${copy.pro} · ${copy.seller} · ${copy.customer}</strong>
      <span>${copy.note}</span>
    </div>
    <div class="kh-reg-actions">
      <button type="button" class="kh-reg-btn pro" data-kh-growth="pro"><span aria-hidden="true">🛠️</span><b>${copy.pro}</b><small>${state.lang === "ar" ? "أي مهنة، أي مدينة" : state.lang === "fr" ? "Tout métier" : "Any profession"}</small></button>
      <button type="button" class="kh-reg-btn seller" data-kh-growth="seller"><span aria-hidden="true">🏪</span><b>${copy.seller}</b><small>${state.lang === "ar" ? "حانوت وسلع" : state.lang === "fr" ? "Boutique" : "Shop"}</small></button>
      <button type="button" class="kh-reg-btn customer" data-kh-growth="customer"><span aria-hidden="true">🛒</span><b>${copy.customer}</b><small>${state.lang === "ar" ? "تسوّق واطلب" : state.lang === "fr" ? "Acheter" : "Shop & order"}</small></button>
      <button type="button" class="kh-reg-btn emergency" data-kh-growth="emergency"><span aria-hidden="true">🚨</span><b>${copy.emergency}</b><small>${state.lang === "ar" ? "اتصال مباشر" : state.lang === "fr" ? "Appel direct" : "Tap to call"}</small></button>
    </div>
  </section>`;
}

function pageHome() {
  return `
  <main class="page container has-bottom-nav" dir="${t("dir")}">
    ${registrationStrip()}
    <section class="hero">
      <div class="hero-copy">
        <span class="hero-eyebrow">${t("heroEyebrow")}</span>
        <h1 class="hero-title">${t("heroTitle")}</h1>
        <p class="hero-lead">${t("heroLead")}</p>
        <div class="hero-stats">
          <span class="hero-stat">${ICON.check}${t("statPros")}</span>
          <span class="hero-stat">${ICON.clock}${t("statBooking")}</span>
        </div>
      </div>
      <div class="hero-art">
        <div>
          <span class="hero-art-label">${t("heroArtLabel")}</span>
          <h3>${t("heroArtTitle")}</h3>
          <p>${t("heroArtText")}</p>
        </div>
        <div style="position:relative;z-index:1;display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
          <button class="btn-primary" data-action="speak-intro">${ICON.speak} ${t("talk")}</button>
          <button class="btn-secondary" data-action="share-app">${ICON.share} ${t("shareApp")}</button>
        </div>
      </div>
    </section>

    <div class="section-head">
      <div><h2 class="section-title">${t("categories")}</h2></div>
    </div>
    ${chipsRow()}
    ${citiesRow()}

    ${favoritesSection()}

    <div class="section-head">
      <div><h2 class="section-title">${t("topWorkers")}</h2></div>
      <a class="btn-ghost" href="#/services">${t("allWorkers")}</a>
    </div>
    ${gridHtml(bestWorkers())}
  </main>`;
}

function pageServices() {
  return `
  <main class="page container has-bottom-nav" dir="${t("dir")}">
    ${registrationStrip()}
    <div class="section-head" style="margin-top:0">
      <div><h2 class="section-title">${t("allWorkers")}</h2><p class="section-sub">${t("heroLead")}</p></div>
    </div>
    ${chipsRow()}
    ${citiesRow()}
    <div style="margin:16px 0">${workerGrid()}</div>
  </main>`;
}

function pageWorker(id) {
  const w = state.allWorkers.find((x) => String(x.id) === String(id)) || state.workers.find((x) => String(x.id) === String(id));
  if (!w) return `<main class="page container has-bottom-nav"><div class="empty">${t("loading")}</div></main>`;
  const photo = w.photoUrl || "/images/worker-plumber.jpg";
  const today = new Date().toISOString().slice(0, 10);
  const available = w.available !== false;
  const fav = isFav(w.id);
  return `
  <main class="page container has-bottom-nav" dir="${t("dir")}">
    <a class="btn-ghost" href="#/services" style="margin-bottom:12px">← ${t("back")}</a>
    <div class="profile-grid">
      <div class="stack">
        <div class="panel">
          <div class="profile-head">
            <div class="profile-photo"><img src="${escapeHtml(photo)}" alt="${escapeHtml(w.name)}"/></div>
            <div>
              <h1 class="worker-name" style="font-size:24px">${escapeHtml(w.name)}</h1>
              <div class="worker-cat">${escapeHtml(catLabel(w.category))}</div>
              <div class="meta-row">
                <span class="rating">${ICON.star}${Number(w.rating).toFixed(1)} <span class="muted">(${w.reviewCount} ${t("reviews")})</span></span>
                <span style="display:inline-flex;align-items:center;gap:5px">${ICON.pin}${escapeHtml(cityLabel(w.city))}</span>
                <span class="price">${money(w.priceDzd)} <small>${t("perVisit")}</small></span>
                <span class="avail-pill ${available ? "ok" : "off"}">${available ? t("available") : t("unavailable")}</span>
              </div>
            </div>
          </div>
          <hr class="divider"/>
          <h3 class="section-title" style="font-size:16px">${t("about")}</h3>
          <p class="muted" style="line-height:1.8">${escapeHtml(w.description || "")}</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
            <a class="btn-secondary" href="https://wa.me/${(w.whatsappPhone||"").replace(/[^0-9]/g,"")}" target="_blank" rel="noopener">${ICON.whatsapp} ${t("contactWhatsapp")}</a>
            <button class="btn-secondary" data-action="speak-worker" data-worker-id="${w.id}">${ICON.speak} ${t("talk")}</button>
            <button class="btn-secondary ${fav ? "is-fav" : ""}" data-fav="${w.id}">${fav ? ICON.heartFill : ICON.heart} ${fav ? t("removeFavorite") : t("addFavorite")}</button>
            <button class="btn-secondary" data-share-worker="${w.id}">${ICON.share} ${t("shareWorker")}</button>
          </div>
        </div>
      </div>

      <div class="panel">
        <h3 class="section-title" style="font-size:18px">${t("bookingTitle")}</h3>
        <form id="booking-form" class="stack" style="margin-top:12px" data-worker-id="${w.id}">
          <div class="field"><label>${t("customerName")}</label><input class="input-field" name="customerName" required /></div>
          <div class="field"><label>${t("phone")}</label><input class="input-field" name="phone" inputmode="tel" required /></div>
          <div class="field"><label>${t("address")}</label><input class="input-field" name="address" required /></div>
          <div class="field" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="field"><label>${t("date")}</label><input class="input-field" type="date" name="bookingDate" value="${today}" required /></div>
            <div class="field"><label>${t("time")}</label><input class="input-field" type="time" name="bookingTime" value="10:00" required /></div>
          </div>
          <div class="field"><label>${t("notes")}</label><textarea class="input-field" name="notes" rows="2"></textarea></div>
          <button class="btn-primary" type="submit">${t("confirmBooking")}</button>
        </form>
        <div id="booking-result" class="hidden" style="margin-top:14px"></div>
        <div id="booking-cancel" class="hidden" style="margin-top:10px">
          <button type="button" class="btn-ghost" data-action="cancel-booking">${t("cancelBooking")}</button>
        </div>
      </div>
    </div>
  </main>`;
}

function pageTime() {
  return `
  <main class="page container has-bottom-nav" dir="${t("dir")}">
    <div class="section-head" style="margin-top:0">
      <div><h2 class="section-title">${t("timeTitle")}</h2><p class="section-sub">${t("timeLead")}</p></div>
    </div>
    <div class="time-layout">
      <div class="panel">
        <h3 class="section-title" style="font-size:16px">${t("addSlot")}</h3>
        <form id="slot-form" class="stack" style="margin-top:12px">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="field"><label>${t("time")}</label><input class="input-field" type="time" name="time" value="09:00" required /></div>
            <div class="field"><label>${t("slotLabel")}</label><input class="input-field" name="title" placeholder="${t("slotPlaceholder")}" required /></div>
          </div>
          <button class="btn-primary" type="submit">${t("saveSlot")}</button>
        </form>
        <hr class="divider"/>
        <h3 class="section-title" style="font-size:16px">${t("savedSlots")}</h3>
        <div class="slot-list" id="slot-list" style="margin-top:12px">${slotsHtml()}</div>
      </div>

      <div class="panel">
        <h3 class="section-title" style="font-size:16px">${ICON.clock} ${t("alarmTitle")}</h3>
        <p class="muted" style="margin:6px 0 12px;line-height:1.7">${t("alarmDesc")}</p>
        <form id="alarm-form" class="stack">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="field"><label>${t("time")}</label><input class="input-field" type="time" name="alarmTime" value="22:00" required /></div>
            <div class="field"><label>${t("slotLabel")}</label><input class="input-field" name="alarmTitle" placeholder="${t("slotPlaceholder")}" required /></div>
          </div>
          <button class="btn-primary" type="submit">${t("addAlarm")}</button>
        </form>
        <hr class="divider"/>
        <div class="slot-list">${alarmsHtml()}</div>
      </div>

      <div class="panel">
        <h3 class="section-title" style="font-size:16px">${t("askAi")}</h3>
        ${voiceControls("time")}
        <div class="chat-box" id="time-chat" style="margin-top:12px"></div>
        <div class="chips" style="margin-top:6px">
          <button class="pill active" data-time-mode="goals">${t("modeGoals")}</button>
          <button class="pill" data-time-mode="lessons">${t("modeLessons")}</button>
        </div>
        <form id="time-form" class="chat-input-row">
          <input class="input-field" name="question" placeholder="${t("askPlaceholder")}" required />
          <button class="btn-primary btn-icon" type="submit" aria-label="${t("send")}">${ICON.send}</button>
        </form>
      </div>
    </div>
  </main>`;
}

function slotsHtml() {
  if (!state.slots.length) return `<div class="empty" style="padding:20px">${t("noSlots")}</div>`;
  return state.slots
    .slice()
    .sort((a, b) => a.time.localeCompare(b.time))
    .map((s, i) => `<div class="slot">
      <span class="slot-time">${escapeHtml(s.time)}</span>
      <span class="slot-title">${escapeHtml(s.title)}</span>
      <button class="btn-ghost" data-del-slot="${i}" style="min-height:32px;padding:4px 10px;color:#991b1b">${t("delete")}</button>
    </div>`).join("");
}

function alarmsHtml() {
  if (!state.alarms.length) return `<div class="empty" style="padding:20px">${t("noSlots")}</div>`;
  return state.alarms
    .map((a, i) => `<div class="slot">
      <span class="slot-time">${escapeHtml(a.time)}</span>
      <span class="slot-title">${escapeHtml(a.title)}</span>
      <button class="btn-ghost" data-toggle-alarm="${i}" style="min-height:32px;padding:4px 10px">${a.on ? t("alarmOn") : t("alarmOff")}</button>
      <button class="btn-ghost" data-del-alarm="${i}" style="min-height:32px;padding:4px 10px;color:#991b1b">${t("delete")}</button>
    </div>`).join("");
}

function pagePolice() {
  return `
  <main class="page container has-bottom-nav" dir="${t("dir")}">
    <div class="section-head" style="margin-top:0">
      <div style="display:flex;gap:12px;align-items:center">
        <span style="display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:var(--k-navy);color:#fff">${ICON.shield}</span>
        <div><h2 class="section-title">${t("policeTitle")}</h2><p class="section-sub">${t("policeLead")}</p></div>
      </div>
    </div>
    <div class="panel">
      ${voiceControls("police")}
      <div class="chips" style="margin-top:12px">
        <button class="pill" data-police-quick="${t("policeQuick1")}">${t("policeQuick1")}</button>
        <button class="pill" data-police-quick="${t("policeQuick2")}">${t("policeQuick2")}</button>
        <button class="pill" data-police-quick="${t("policeQuick3")}">${t("policeQuick3")}</button>
      </div>
      <div class="chat-box" id="police-chat" style="margin-top:14px"></div>
      <form id="police-form" class="chat-input-row">
        <input class="input-field" name="question" placeholder="${t("policePlaceholder")}" required />
        <button class="btn-primary btn-icon" type="submit" aria-label="${t("send")}">${ICON.send}</button>
      </form>
    </div>
  </main>`;
}

function pageAi() {
  return `
  <main class="page container has-bottom-nav" dir="${t("dir")}">
    <div class="section-head" style="margin-top:0">
      <div style="display:flex;gap:12px;align-items:center">
        <span style="display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:var(--k-orange);color:#fff">${ICON.spark}</span>
        <div><h2 class="section-title">${t("aiTitle")}</h2><p class="section-sub">${t("aiLead")}</p></div>
      </div>
    </div>
    <div class="panel">
      ${voiceControls("ai")}
      <div class="chat-box" id="ai-chat" style="margin-top:12px"></div>
      <form id="ai-form" class="chat-input-row">
        <input class="input-field" name="question" placeholder="${t("askPlaceholder")}" required />
        <button class="btn-primary btn-icon" type="submit" aria-label="${t("send")}">${ICON.send}</button>
      </form>
    </div>
  </main>`;
}

/* ------------------------------------------------------------------ account / auth */
/* Global world: ALL countries, ALL currencies, ALL languages (recovered original dataset).
   Arabic first by default; the user may pick any country / currency from anywhere. */
const DEFAULT_COUNTRY = "DZ";
const countryByCode = (code) => WORLD_COUNTRIES.find((c) => c.code === code) || WORLD_COUNTRIES.find((c) => c.code === DEFAULT_COUNTRY);
const currencyCodeOf = (c) => { const cur = c && c.currencies && c.currencies[0]; return (cur && cur.code) || "DZD"; };
const regionName = (code) => {
  try {
    const loc = state.lang === "ar" ? "ar" : state.lang === "fr" ? "fr" : "en";
    return new Intl.DisplayNames([loc], { type: "region" }).of(code) || code;
  } catch (_e) { return code; }
};
const countryDisplay = (c) => `${c.flag ? c.flag + " " : ""}${regionName(c.code)} · ${currencyCodeOf(c)}`;
const countryList = () => WORLD_COUNTRIES;
// Every distinct currency across the whole world (sorted), so the user can choose any currency.
const CURRENCIES = (() => {
  const map = new Map();
  WORLD_COUNTRIES.forEach((c) => (c.currencies || []).forEach((cur) => { if (cur && cur.code && !map.has(cur.code)) map.set(cur.code, cur); }));
  return [...map.values()].sort((a, b) => a.code.localeCompare(b.code));
})();
const currencyCode = () => {
  if (state.currency) return state.currency;
  const c = countryByCode(state.countryCode);
  return currencyCodeOf(c);
};
// Price in the user's chosen currency: 1 DZD = state.rates[cur] cur (free live rates).
function money(n) {
  const amount = Number(n) || 0;
  const cur = currencyCode();
  const rate = state.rates && state.rates[cur] ? state.rates[cur] : null;
  if (cur === "DZD" || (!rate && cur !== "DZD")) {
    return `${fmtPrice(amount)} دج`; // no live rate yet: keep the original Algerian dinar value
  }
  try {
    return new Intl.NumberFormat(numberLocale(), { style: "currency", currency: cur, maximumFractionDigits: 2 }).format(amount * rate);
  } catch (_e) {
    return `${fmtPrice(amount)} ${cur}`;
  }
}

// Selecting a country updates the currency and reloads that country's workers.
async function setCountry(code) {
  const c = countryByCode(String(code || "").toUpperCase());
  if (!c) return;
  state.countryCode = c.code;
  state.currency = currencyCodeOf(c);
  state.filters.city = "";
  state.filters.q = "";
  localStorage.setItem("khadamati.country", state.countryCode);
  localStorage.setItem("khadamati.currency", state.currency);
  await loadWorkers();
  render();
}

function countrySelect() {
  const cur = CURRENCIES.find((x) => x.code === currencyCode()) || CURRENCIES[0];
  return `<div class="field"><label>${t("countryLabel")}</label>
    <select class="input-field" data-action="country">
      ${countryList().map((x) => `<option value="${x.code}" ${state.countryCode === x.code ? "selected" : ""}>${escapeHtml(countryDisplay(x))}</option>`).join("")}
    </select></div>
    <div class="field"><label>${t("currencyLabel")}</label>
    <select class="input-field" data-action="currency">
      ${CURRENCIES.map((x) => `<option value="${x.code}" ${x.code === (cur && cur.code) ? "selected" : ""}>${escapeHtml(`${x.code}${x.symbol ? " · " + x.symbol : ""} — ${x.name}`)}</option>`).join("")}
    </select></div>`;
}

/* Visible global picker: the header chip opens the full world selector
   (250 countries, every currency, every language) from any page. */
let regionCache = { lang: "", list: [] };
function regionSortedList() {
  if (regionCache.lang === state.lang) return regionCache.list;
  const list = countryList()
    .map((c) => {
      const label = regionName(c.code);
      const search = [
        label, c.code,
        ...(c.currencies || []).flatMap((x) => [x.code, x.name, x.symbol]),
        ...(c.languages || []).map((x) => x.name),
      ].join(" ").toLowerCase();
      return { ...c, label, search };
    })
    .sort((a, b) => a.label.localeCompare(b.label, state.lang === "ar" ? "ar" : state.lang));
  regionCache = { lang: state.lang, list };
  return list;
}

function regionChip() {
  const c = countryByCode(state.countryCode);
  return `<button type="button" class="region-chip" data-action="region-open" title="${escapeHtml(t("regionSettings"))}" aria-label="${escapeHtml(t("regionSettings"))}">
    ${ICON.globe}
    <span class="region-chip-flag" aria-hidden="true">${c.flag || "🌍"}</span>
    <span class="region-chip-label">${escapeHtml(t("regionCountry"))}</span>
    <span class="region-chip-name">${escapeHtml(regionName(c.code))}</span>
    <span class="region-chip-cur">${currencyCode()}</span>
  </button>`;
}

function regionPicker() {
  if (!state.regionOpen) return "";
  const selected = countryByCode(state.countryCode);
  const cur = CURRENCIES.find((x) => x.code === currencyCode()) || CURRENCIES[0];
  const q = state.regionQuery.trim().toLowerCase();
  const list = regionSortedList().filter((x) => !q || x.search.includes(q));
  return `<div class="modal-backdrop" data-region-backdrop>
    <section class="modal-panel region-panel" role="dialog" aria-modal="true" aria-labelledby="region-title" dir="${t("dir")}">
      <div class="region-head">
        <div>
          <p class="region-eyebrow">${t("regionSettings")}</p>
          <h2 id="region-title" class="region-title">${t("regionTitle")}</h2>
          <p class="region-lead">${t("regionLead")}</p>
        </div>
        <button type="button" class="btn-ghost btn-icon" data-action="region-close" aria-label="${t("close")}">${ICON.close}</button>
      </div>

      <label class="field" style="margin-top:12px">
        <span>${t("regionCountry")} <span class="muted" style="font-weight:600">(${t("regionCountryHint")})</span></span>
        <input class="input-field" data-region-search placeholder="${escapeHtml(t("regionSearch"))}" value="${escapeHtml(state.regionQuery)}" autocomplete="off" />
      </label>

      <div class="region-list" role="listbox" aria-label="${t("regionCountry")}">
        ${list.map((x) => `<button type="button" role="option" aria-selected="${x.code === state.countryCode}" class="region-option ${x.code === state.countryCode ? "active" : ""}" data-region-country="${x.code}">
          <span class="region-option-flag" aria-hidden="true">${x.flag || "🌍"}</span>
          <span class="region-option-body">
            <span class="region-option-name">${escapeHtml(x.label)}</span>
            <span class="region-option-meta">${escapeHtml((x.currencies || []).map((c2) => `${c2.code}${c2.symbol ? " " + c2.symbol : ""}`).join(" · ") || "—")} <span aria-hidden="true">|</span> ${escapeHtml((x.languages || []).slice(0, 3).map((l) => l.name).join(", ") || "—")}</span>
          </span>
        </button>`).join("")}
      </div>
      <div class="empty region-no-results" style="padding:14px" ${list.length ? "hidden" : ""}>${t("regionNoResults")}</div>

      <div class="field">
        <label for="region-currency">${t("regionCurrency")}</label>
        <select class="input-field" id="region-currency" data-action="currency">
          ${CURRENCIES.map((x) => `<option value="${x.code}" ${x.code === (cur && cur.code) ? "selected" : ""}>${escapeHtml(`${x.code}${x.symbol ? " · " + x.symbol : ""} — ${x.name}`)}</option>`).join("")}
        </select>
      </div>

      <div class="field" style="margin-top:12px">
        <span style="font-size:13px;font-weight:700;color:var(--k-ink)">${t("regionLanguage")}</span>
        ${langSwitcher()}
      </div>

      <button type="button" class="btn-primary" data-action="region-close" style="margin-top:16px;width:100%">${t("regionDone")}</button>
      <p class="muted" style="font-size:11px;margin:10px 0 0;text-align:center">${escapeHtml(selected.flag || "")} ${escapeHtml(regionName(selected.code))} · ${currencyCode()}</p>
    </section>
  </div>`;
}

function authForm() {
  const isSignup = state.authMode === "signup";
  return `
  <form id="auth-form" class="stack" style="margin-top:14px">
    <div class="chips">
      <button type="button" class="pill ${!isSignup ? "active" : ""}" data-auth-mode="login">${t("loginTitle")}</button>
      <button type="button" class="pill ${isSignup ? "active" : ""}" data-auth-mode="signup">${t("signupTitle")}</button>
    </div>
    ${isSignup ? `
    <div class="chips">
      <button type="button" class="pill ${state.authRole === "customer" ? "active" : ""}" data-auth-role="customer">${t("iAmCustomer")}</button>
      <button type="button" class="pill ${state.authRole === "craftsman" ? "active" : ""}" data-auth-role="craftsman">${t("iAmCraftsman")}</button>
    </div>
    <div class="field"><label>${t("fullName")}</label><input class="input-field" name="fullName" required /></div>
    <div class="field"><label>${t("phone")}</label><input class="input-field" name="phone" inputmode="tel" required /></div>` : ""}
    <div class="field"><label>${t("email")}</label><input class="input-field" type="email" name="email" required /></div>
    <div class="field"><label>${t("password")}</label><input class="input-field" type="password" name="password" minlength="4" required /></div>
    ${countrySelect()}
    ${state.authError ? `<p style="color:#b91c1c;font-weight:700;font-size:13px;margin:0">${escapeHtml(state.authError)}</p>` : ""}
    <button class="btn-primary" type="submit">${isSignup ? t("signup") : t("login")}</button>
  </form>`;
}

function pageAccount() {
  const u = state.user;
  if (!u) {
    return `
    <main class="page container has-bottom-nav" dir="${t("dir")}">
      <div class="section-head" style="margin-top:0">
        <div style="display:flex;gap:12px;align-items:center">
          <span style="display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:var(--k-navy);color:#fff">${ICON.user}</span>
          <div><h2 class="section-title">${t(state.authMode === "signup" ? "signupTitle" : "loginTitle")}</h2><p class="section-sub">${t("welcomeBack")}, Khadamati</p></div>
        </div>
      </div>
      <div class="panel" style="max-width:520px">${authForm()}</div>
    </main>`;
  }
  const role = u.role === "admin" ? t("adminDashboard") : u.role === "craftsman" ? t("craftsman") : t("customer");
  return `
  <main class="page container has-bottom-nav" dir="${t("dir")}">
    <div class="section-head" style="margin-top:0">
      <div style="display:flex;gap:12px;align-items:center">
        <span style="display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:var(--k-orange);color:#fff">${ICON.user}</span>
        <div><h2 class="section-title">${t("accountTitle")}</h2><p class="section-sub">${t("welcomeBack")}, ${escapeHtml(u.fullName || u.email)}</p></div>
      </div>
      <button class="btn-ghost" data-action="logout">${t("logout")}</button>
    </div>


    ${u.role === "craftsman" ? `
    <div class="panel" style="margin-bottom:18px">
      ${u.justRegistered ? `<div class="badge" data-keep-emoji style="display:block;background:#ECFDF5;color:#065F46;padding:12px 14px;border-radius:12px;margin-bottom:12px;font-weight:800;line-height:1.8">✅ راك سجلت بنجاح<br>مبروك، راك سجلت وملفك ظاهر للزبائن ✅ أول ما يطلبك زبون حقيقي، نعلموك هنا.</div>` : ""}
      <h3 class="section-title" style="font-size:16px">${t("feeTitle")}</h3>
      <p class="muted" style="line-height:1.7;margin:8px 0 12px">${t("feeDesc")}</p>
      <span class="badge">${t("feePaid")}</span>
      ${u.worker ? `<div style="display:flex;gap:12px;align-items:center;margin-top:14px;padding:12px;border:1px solid #E2E8F0;border-radius:14px;background:#fff;text-align:start">
        <img src="${escapeHtml(u.worker.photoUrl || "/images/worker-plumber.jpg")}" alt="${escapeHtml(u.worker.name || u.fullName || "مهني")}" style="width:56px;height:56px;border-radius:14px;object-fit:cover;flex:0 0 56px">
        <div style="min-width:0"><b style="display:block">${escapeHtml(u.worker.name || u.fullName || "مهني")}</b><small style="display:block">${escapeHtml(u.worker.profession || u.worker.category || "")} · ${escapeHtml(u.worker.city || "")}</small><small style="display:block">📞 ${escapeHtml(u.worker.whatsappPhone || u.worker.phone || "")}</small></div>
      </div>` : ""}
    </div>` : ""}

    <div class="panel" style="max-width:560px">
      <h3 class="section-title" style="font-size:16px">${t("myAccount")}</h3>
      <div class="meta-row" style="margin-top:12px">
        <span>${t("fullName")}: <b>${escapeHtml(u.fullName || "-")}</b></span>
        <span>${t("email")}: <b>${escapeHtml(u.email)}</b></span>
        <span>${t("roleLabel")}: <b>${role}</b></span>
      </div>
      <div style="margin-top:14px">${countrySelect()}</div>
    </div>

    <div class="section-head"><h2 class="section-title" style="font-size:18px">${t("myBookings")}</h2></div>
    <div class="cards-grid" id="my-bookings"><div class="empty">${t("loading")}</div></div>
  </main>`;
}

/* ------------------------------------------------------------------ admin dashboard */
const ADMIN_EMAIL = "__admin_removed__";

function adminLock() {
  const isAdminUser = state.user && state.user.role === "admin";
  if (!isAdminUser) {
    return `<main class="page container has-bottom-nav" dir="${t("dir")}">
      <div class="panel" style="max-width:520px;margin-top:20px">
        <h2 class="section-title">${t("adminDashboard")}</h2>
        <p class="muted" style="line-height:1.8">${t("adminWelcomeTitle")}</p>
        <a class="btn-primary" href="#/account" style="margin-top:12px">${ICON.user} ${t("loginTitle")}</a>
      </div></main>`;
  }
  const hasPin = !!localStorage.getItem("khadamati.adminPin");
  return `<main class="page container has-bottom-nav" dir="${t("dir")}">
    <div class="panel" style="max-width:480px;margin-top:20px">
      <div style="display:flex;gap:10px;align-items:center;margin-bottom:12px">
        <span style="display:grid;place-items:center;width:42px;height:42px;border-radius:12px;background:var(--k-navy);color:#fff">${ICON.lock}</span>
        <h2 class="section-title">${t("adminDashboard")}</h2>
      </div>
      <p class="muted">${hasPin ? t("password") : t("signupTitle")}</p>
      <form id="admin-unlock-form" class="stack" style="margin-top:12px">
        <div class="field"><label>${t("password")}</label><input class="input-field" type="password" name="pin" minlength="4" required /></div>
        ${state.adminError ? `<p style="color:#b91c1c;font-weight:700;font-size:13px;margin:0">${escapeHtml(state.adminError)}</p>` : ""}
        <button class="btn-primary" type="submit">${hasPin ? t("login") : t("signup")}</button>
      </form>
    </div></main>`;
}

function pageAdmin() {
  if (!state.adminUnlocked) return adminLock();
  const ov = state.adminOverview || {};
  const fee = state.feeStatus || {};
  const email = state.emailStatus || {};
  const suspects = state.adminSuspects || [];
  return `
  <main class="page container has-bottom-nav" dir="${t("dir")}">
    <div class="section-head" style="margin-top:0">
      <div style="display:flex;gap:12px;align-items:center">
        <span style="display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:var(--k-orange);color:#fff">${ICON.shield}</span>
        <div><h2 class="section-title">${t("adminDashboard")}</h2><p class="section-sub">${t("adminWelcomeTitle")}</p></div>
      </div>
      <button class="btn-ghost" data-action="admin-lock">${t("logout")}</button>
    </div>

    <div class="panel" style="border-color:var(--k-orange);background:var(--k-orange-soft);margin-bottom:18px">
      <p class="muted" style="line-height:1.8;margin:0">${t("adminWelcomeMsg")}</p>
    </div>

    <div class="section-head"><h2 class="section-title" style="font-size:18px">${t("adminOverview")}</h2></div>
    <div class="admin-stats">
      <div class="stat-card"><strong>${ov.workerCount ?? "-"}</strong><span>${t("totalWorkers")}</span></div>
      <div class="stat-card"><strong>${ov.bookingCount ?? "-"}</strong><span>${t("totalBookings")}</span></div>
      <div class="stat-card"><strong>${suspects.length}</strong><span>${t("securityTitle")}</span></div>
    </div>

    <div class="panel" style="margin-top:18px">
      <h3 class="section-title" style="font-size:16px">${t("feeTitle")}</h3>
      <p class="muted" style="line-height:1.7;margin:8px 0 12px">${t("feeDesc")}</p>
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <span class="badge">${fee.smallFeeEnabled ? t("feeActive") : t("feeRemoved")}</span>
        <button class="btn-secondary" data-action="toggle-fee" data-fee="${fee.smallFeeEnabled ? "0" : "1"}">${t("toggleFee")}</button>
      </div>
    </div>

    <div class="panel" style="margin-top:18px">
      <h3 class="section-title" style="font-size:16px">${t("emailDelivery")}</h3>
      <p class="muted" style="margin:8px 0 0">${email.configured ? `✓ ${email.provider || ""}` : t("emailNotConfigured")}</p>
    </div>

    <div class="section-head"><h2 class="section-title" style="font-size:18px">${t("securityTitle")}</h2></div>
    <div class="suspects-list">
      ${suspects.length ? suspects.map((s) => `
        <div class="suspect">
          <img src="${escapeHtml(s.photoUrl || "/images/worker-plumber.jpg")}" alt="${escapeHtml(s.name || "")}" />
          <div class="suspect-info">
            <strong>${escapeHtml(s.name || "")}</strong>
            <span class="muted">${escapeHtml(s.phone || "-")}</span>
            <span class="suspect-reason">${escapeHtml(reasonText(s.reason))}</span>
          </div>
          <div class="suspect-actions">
            <button class="btn-primary" data-action="suspect-approve" data-id="${escapeHtml(s.id)}" data-worker="${s.workerId ?? ""}">${t("approve")}</button>
            <button class="btn-secondary" data-action="suspect-block" data-id="${escapeHtml(s.id)}" data-worker="${s.workerId ?? ""}">${t("block")}</button>
          </div>
        </div>`).join("") : `<div class="empty">${t("securityNone")}</div>`}
    </div>
  </main>`;
}

function reasonText(reason) {
  const map = {
    duplicate_name: t("reasonDuplicateName"),
    duplicate_phone: t("reasonDuplicatePhone"),
    duplicate_photo: t("reasonDuplicatePhoto"),
  };
  return map[reason] || reason || t("blockReason");
}


function assistantPanel() {
  return `<div class="assistant-panel">
    <div class="assistant-head">
      <span style="display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--k-orange);color:#fff">${ICON.spark}</span>
      <strong style="flex:1">${t("assistantName")}</strong>
      <button class="btn-ghost btn-icon" data-action="assistant-close" aria-label="${t("close")}">${ICON.close}</button>
    </div>
    <div class="assistant-body" id="assistant-chat"></div>
    <div class="assistant-quick" aria-label="${t("assistantPickService")}">
      <span class="assistant-quick-title">${t("assistantPickService")}</span>
      ${Object.keys(CATEGORY_LABELS).map((c) => `<button type="button" class="pill" data-assistant-cat="${c}">${escapeHtml(catLabel(c))}</button>`).join("")}
    </div>
    <div class="assistant-foot">
      ${voiceControls("assistant")}
      <form id="assistant-form" class="chat-input-row">
        <input class="assistant-input" name="question" placeholder="${t("askPlaceholder")}" required />
        <button class="btn-primary btn-icon" type="submit" aria-label="${t("send")}">${ICON.send}</button>
      </form>
    </div>
  </div>`;
}
function assistantLessonPanel() {
  return `<div class="assistant-panel lesson-panel">
    <div class="assistant-head">
      <span style="display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--k-navy);color:#fff">${ICON.spark}</span>
      <strong style="flex:1">${t("assistantLessonName")}</strong>
      <button class="btn-ghost btn-icon" data-action="lesson-close" aria-label="${t("close")}">${ICON.close}</button>
    </div>
    <div class="assistant-body" id="lesson-chat"></div>
    <div class="assistant-quick" aria-label="${t("lessonQuickTitle")}">
      <span class="assistant-quick-title">${t("lessonQuickTitle")}</span>
      ${[t("lessonEg1"), t("lessonEg2"), t("lessonEg3")].map((e) => `<button type="button" class="pill" data-lesson-eg="${escapeHtml(e)}">${escapeHtml(e)}</button>`).join("")}
    </div>
    <div class="assistant-foot">
      ${voiceControls("lesson")}
      <form id="lesson-form" class="chat-input-row">
        <input class="assistant-input" name="question" placeholder="${t("askPlaceholder")}" required />
        <button class="btn-primary btn-icon" type="submit" aria-label="${t("send")}">${ICON.send}</button>
      </form>
    </div>
  </div>`;
}

// Two SEPARATE assistants, each with its own clearly-visible button that stays
// fixed above the bottom bar even while scrolling. Only one panel is open at a
// time, but both buttons remain visible so you can switch instantly.
function assistantLauncher() {
  return `<div class="assistant-launcher">
    <button class="assistant-fab services ${state.assistantOpen ? "active" : ""}" data-action="assistant-open" aria-label="${t("assistantName")}" title="${t("assistantName")}">
      ${ICON.chat}<span>${t("assistantName")}</span>
    </button>
    <button class="assistant-fab lesson ${state.lessonOpen ? "active" : ""}" data-action="lesson-open" aria-label="${t("assistantLessonName")}" title="${t("assistantLessonName")}">
      ${ICON.spark}<span>${t("assistantLessonName")}</span>
    </button>
  </div>
  ${state.assistantOpen ? assistantPanel() : ""}
  ${state.lessonOpen ? assistantLessonPanel() : ""}`;
}

/* ------------------------------------------------------------------ render */
function render() {
  HTML.lang = state.lang;
  HTML.dir = I18N[state.lang].dir;
  document.title = state.lang === "ar" ? "خدماتي DZ | حرفيين وحوانيت وزبائن"
    : state.lang === "fr" ? "Khadamati — des pros près de chez vous"
    : "Khadamati — local professionals near you";

  const route = parseRoute();
  let page = pageHome();
  if (route.name === "services") page = pageServices();
  else if (route.name === "worker") page = pageWorker(route.id);
  else if (route.name === "time") page = pageTime();
  else if (route.name === "police") page = pagePolice();
  else if (route.name === "ai") page = pageAi();
  else if (route.name === "account") page = pageAccount();

  const root = document.getElementById("root");
  root.className = "app-shell";
  root.innerHTML = `
    <header class="topbar">
      <div class="container topbar-row">
        <a class="brand" href="#/">
          <img class="brand-logo" src="/logo.svg" alt="Khadamati" />
          <span><span class="brand-name">Khadamati</span><span class="brand-tag">${t("brandTag")}</span></span>
        </a>
        <form class="header-search" data-action="search">
          ${ICON.search}
          <input type="search" name="q" value="${escapeHtml(state.filters.q)}" placeholder="${t("searchPlaceholder")}" />
          <button type="submit" aria-label="${t("searchPlaceholder")}">${ICON.search}</button>
        </form>
        <div class="topbar-actions">
          <button class="btn-ghost btn-icon voice-toggle ${state.muted ? "is-muted" : ""}" data-action="toggle-mute" title="${state.muted ? t("unmute") : t("mute")}" aria-label="${state.muted ? t("unmute") : t("mute")}">
            ${state.muted ? ICON.mute : ICON.speak}
          </button>
          ${regionChip()}
          ${langSwitcher()}
        </div>
      </div>
    </header>

    ${page}

    <nav class="bottom-nav">
      <div class="bottom-nav-inner">
        ${[
          { href: "#/", name: "home", icon: ICON.home, label: t("navHome") },
          { href: "#/services", name: "services", icon: ICON.tools, label: t("navWorkers") },
          { href: "#/time-organizer", name: "time", icon: ICON.clock, label: t("navTime") },
          { href: "#/police-ai", name: "police", icon: ICON.shield, label: t("navPoliceShort") },
          { href: "#/account", name: "account", icon: ICON.user, label: state.user ? t("accountTitle") : t("navAccount") },
        ].map((n) => `<a href="${n.href}" class="${currentNavName() === n.name ? "active" : ""}">${n.icon}<span>${n.label}</span></a>`).join("")}
      </div>
    </nav>

    ${assistantLauncher()}
    ${regionPicker()}
  `;
  bindEvents();
  renderConversations();
  renderVoiceIndicators();
  document.body.classList.toggle("modal-open", state.regionOpen);

  // Lazy-load data for the account and admin pages.
  if (route.name === "account" && state.user) loadMyBookings();
}

function renderVoiceIndicators() {
  document.querySelectorAll("[data-speaking]").forEach((el) => {
    el.hidden = !state.speaking;
  });
  document.querySelectorAll('[data-action="toggle-mute"]').forEach((btn) => {
    btn.classList.toggle("muted", state.muted);
    btn.classList.toggle("on", !state.muted);
  });
}

function appendBubble(containerId, role, text, opts = {}) {
  const box = document.getElementById(containerId);
  if (!box) return;
  const div = document.createElement("div");
  div.className = `bubble ${role}${opts.refused ? " refused" : ""}`;
  div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function renderConversations() {
  if (state.policeMessages.length === 0) {
    state.policeMessages.push({ role: "bot", text: t("policeLead") });
  }
  const pBox = document.getElementById("police-chat");
  if (pBox) pBox.innerHTML = state.policeMessages.map((m) => `<div class="bubble ${m.role}">${escapeHtml(m.text)}</div>`).join("");

  if (!state.aiMessages || state.aiMessages.length === 0) state.aiMessages = [{ role: "bot", text: t("aiLead") }];
  const aBox = document.getElementById("ai-chat");
  if (aBox) aBox.innerHTML = state.aiMessages.map((m) => `<div class="bubble ${m.role}">${escapeHtml(m.text)}</div>`).join("");

  if (state.assistantMessages.length === 0) state.assistantMessages.push({ role: "bot", text: state.entryGreeting || t("assistantHello") });
  renderAssistantChat();
  renderLessonChat();

  const tBox = document.getElementById("time-chat");
  if (tBox && state.timeMessages.length === 0) {
    tBox.innerHTML = `<div class="empty" style="padding:16px">${t("askAi")} ✦</div>`;
  } else if (tBox) {
    tBox.innerHTML = state.timeMessages.map((m) => `<div class="bubble ${m.role}">${escapeHtml(m.text)}</div>`).join("");
    tBox.scrollTop = tBox.scrollHeight;
  }
}

/* ------------------------------------------------------------------ events */
function bindEvents() {
  const root = document.getElementById("root");

  root.querySelectorAll("[data-lang]").forEach((btn) =>
    btn.addEventListener("click", () => setLanguage(btn.dataset.lang)));

  root.querySelectorAll("[data-action='region-open']").forEach((btn) =>
    btn.addEventListener("click", () => { state.regionOpen = true; state.regionQuery = ""; render(); }));
  root.querySelectorAll("[data-action='region-close']").forEach((btn) =>
    btn.addEventListener("click", () => { state.regionOpen = false; render(); }));
  const regionBackdrop = root.querySelector("[data-region-backdrop]");
  if (regionBackdrop) regionBackdrop.addEventListener("click", (e) => {
    if (e.target === regionBackdrop) { state.regionOpen = false; render(); }
  });
  const regionSearch = root.querySelector("[data-region-search]");
  if (regionSearch) regionSearch.addEventListener("input", () => {
    state.regionQuery = regionSearch.value;
    const q = regionSearch.value.trim().toLowerCase();
    const items = regionSortedList();
    let visible = 0;
    root.querySelectorAll("[data-region-country]").forEach((btn) => {
      const item = items.find((x) => x.code === btn.dataset.regionCountry);
      const show = !q || (item && item.search.includes(q));
      btn.hidden = !show;
      if (show) visible += 1;
    });
    const none = root.querySelector(".region-no-results");
    if (none) none.hidden = visible > 0;
  });
  root.querySelectorAll("[data-region-country]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      await setCountry(btn.dataset.regionCountry);
      document.querySelector(".region-option.active")?.scrollIntoView({ block: "nearest" });
    }));

  root.querySelectorAll("[data-action]").forEach((el) => {
    const action = el.dataset.action;
    if (action === "search") {
      el.addEventListener("submit", (e) => {
        e.preventDefault();
        state.filters.q = el.querySelector("input").value.trim();
        applyFilters();
      });
    } else if (action === "speak-intro") {
      el.addEventListener("click", () => speak(`${t("heroTitle")}. ${t("heroLead")}`));
    } else if (action === "speak-worker") {
      el.addEventListener("click", () => {
        const w = state.allWorkers.find((x) => String(x.id) === String(el.dataset.workerId)) || state.workers.find((x) => String(x.id) === String(el.dataset.workerId));
        if (w) speak(`${w.name}. ${catLabel(w.category)}. ${cityLabel(w.city)}. ${w.description}`);
      });
    } else if (action === "assistant-open") {
      el.addEventListener("click", openAssistant);
    } else if (action === "assistant-close") {
      el.addEventListener("click", closeAssistant);
    } else if (action === "lesson-open") {
      el.addEventListener("click", openLessonAssistant);
    } else if (action === "lesson-close") {
      el.addEventListener("click", closeLessonAssistant);
    } else if (action === "toggle-mute") {
      el.addEventListener("click", toggleMute);
    } else if (action === "replay") {
      el.addEventListener("click", replayVoice);
    } else if (action === "stop") {
      el.addEventListener("click", stopSpeaking);
    } else if (action === "share-app") {
      el.addEventListener("click", shareApp);
    } else if (action === "cancel-booking") {
      el.addEventListener("click", cancelBooking);
    }
  });

  root.querySelectorAll("[data-cat]").forEach((btn) =>
    btn.addEventListener("click", () => { state.filters.category = btn.dataset.cat; applyFilters(); }));

  root.querySelectorAll("[data-city]").forEach((btn) =>
    btn.addEventListener("click", () => { state.filters.city = btn.dataset.city; applyFilters(); }));

  root.querySelectorAll("[data-fav]").forEach((btn) =>
    btn.addEventListener("click", () => toggleFavorite(btn.dataset.fav)));

  root.querySelectorAll("[data-share-worker]").forEach((btn) =>
    btn.addEventListener("click", () => shareWorker(btn.dataset.shareWorker)));

  root.querySelectorAll("[data-assistant-cat]").forEach((btn) =>
    btn.addEventListener("click", () => selectAssistantCategory(btn.dataset.assistantCat)));

  root.querySelectorAll("[data-lesson-eg]").forEach((btn) =>
    btn.addEventListener("click", () => sendLesson(btn.dataset.lessonEg)));

  // Assistant conversation clicks (candidate card + "like" / "find another" buttons).
  const assistantChat = document.getElementById("assistant-chat");
  if (assistantChat) {
    assistantChat.addEventListener("click", (e) => {
      const like = e.target.closest("[data-assistant-like]");
      if (like) { state.assistantOpen = false; navigate(`/worker/${like.dataset.assistantLike}`); return; }
      const another = e.target.closest("[data-assistant-another]");
      if (another) { e.preventDefault(); findAnotherWorker(); return; }
      const open = e.target.closest("[data-assistant-open-worker]");
      if (open) { state.assistantOpen = false; }
    });
  }

  const bookingForm = document.getElementById("booking-form");
  if (bookingForm) bookingForm.addEventListener("submit", submitBooking);

  const slotForm = document.getElementById("slot-form");
  if (slotForm) slotForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(slotForm);
    state.slots.push({ time: fd.get("time"), title: String(fd.get("title")).trim() });
    localStorage.setItem("khadamati.slots", JSON.stringify(state.slots));
    render();
  });
  root.querySelectorAll("[data-del-slot]").forEach((btn) =>
    btn.addEventListener("click", () => {
      state.slots.splice(Number(btn.dataset.delSlot), 1);
      localStorage.setItem("khadamati.slots", JSON.stringify(state.slots));
      render();
    }));

  root.querySelectorAll("[data-time-mode]").forEach((btn) =>
    btn.addEventListener("click", () => {
      root.querySelectorAll("[data-time-mode]").forEach((b) => b.classList.toggle("active", b === btn));
    }));
  const timeForm = document.getElementById("time-form");
  if (timeForm) timeForm.addEventListener("submit", submitTimeQuestion);

  const policeForm = document.getElementById("police-form");
  if (policeForm) policeForm.addEventListener("submit", submitPolice);
  root.querySelectorAll("[data-police-quick]").forEach((btn) =>
    btn.addEventListener("click", () => sendPolice(btn.dataset.policeQuick)));

  const aiForm = document.getElementById("ai-form");
  if (aiForm) aiForm.addEventListener("submit", (e) => { e.preventDefault(); const v = new FormData(aiForm).get("question"); aiForm.reset(); sendAi(v); });

  const assistantForm = document.getElementById("assistant-form");
  if (assistantForm) assistantForm.addEventListener("submit", (e) => { e.preventDefault(); const v = new FormData(assistantForm).get("question"); assistantForm.reset(); sendAssistant(v); });

  const lessonForm = document.getElementById("lesson-form");
  if (lessonForm) lessonForm.addEventListener("submit", (e) => { e.preventDefault(); const v = new FormData(lessonForm).get("question"); lessonForm.reset(); sendLesson(v); });

  // account / auth
  root.querySelectorAll("[data-auth-mode]").forEach((btn) =>
    btn.addEventListener("click", () => { state.authMode = btn.dataset.authMode; state.authError = ""; render(); }));
  root.querySelectorAll("[data-auth-role]").forEach((btn) =>
    btn.addEventListener("click", () => { state.authRole = btn.dataset.authRole; render(); }));
  root.querySelectorAll("[data-action='country']").forEach((sel) =>
    sel.addEventListener("change", async () => {
      await setCountry(sel.value);
    }));
  root.querySelectorAll("[data-action='currency']").forEach((sel) =>
    sel.addEventListener("change", () => {
      state.currency = sel.value;
      localStorage.setItem("khadamati.currency", state.currency);
      const list = document.querySelector(".region-list");
      const scrollTop = list ? list.scrollTop : 0;
      render();
      const next = document.querySelector(".region-list");
      if (next) next.scrollTop = scrollTop;
    }));
  const authForm = document.getElementById("auth-form");
  if (authForm) authForm.addEventListener("submit", submitAuth);
  root.querySelectorAll("[data-action='logout']").forEach((btn) =>
    btn.addEventListener("click", logout));
  root.querySelectorAll("[data-action='pay-fee']").forEach((btn) =>
    btn.addEventListener("click", payFee));

  // admin dashboard
  const adminUnlock = document.getElementById("admin-unlock-form");
  if (adminUnlock) adminUnlock.addEventListener("submit", submitAdminUnlock);
  root.querySelectorAll("[data-action='admin-lock']").forEach((btn) =>
    btn.addEventListener("click", () => {
      state.adminUnlocked = false;
      sessionStorage.removeItem("khadamati.admin");
      render();
    }));
  root.querySelectorAll("[data-action='toggle-fee']").forEach((btn) =>
    btn.addEventListener("click", () => toggleFee(btn.dataset.fee === "1")));
  root.querySelectorAll("[data-action='suspect-approve']").forEach((btn) =>
    btn.addEventListener("click", () => reviewSuspect(btn.dataset.id, btn.dataset.worker, "approve")));
  root.querySelectorAll("[data-action='suspect-block']").forEach((btn) =>
    btn.addEventListener("click", () => reviewSuspect(btn.dataset.id, btn.dataset.worker, "block")));

  // time-organizer alarms
  const alarmForm = document.getElementById("alarm-form");
  if (alarmForm) alarmForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(alarmForm);
    state.alarms.push({ time: String(fd.get("alarmTime")), title: String(fd.get("alarmTitle")).trim(), on: true });
    localStorage.setItem("khadamati.alarms", JSON.stringify(state.alarms));
    render();
  });
  root.querySelectorAll("[data-del-alarm]").forEach((btn) =>
    btn.addEventListener("click", () => {
      state.alarms.splice(Number(btn.dataset.delAlarm), 1);
      localStorage.setItem("khadamati.alarms", JSON.stringify(state.alarms));
      render();
    }));
  root.querySelectorAll("[data-toggle-alarm]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const a = state.alarms[Number(btn.dataset.toggleAlarm)];
      if (a) a.on = !a.on;
      localStorage.setItem("khadamati.alarms", JSON.stringify(state.alarms));
      render();
    }));
}

function applyFilters() {
  computeFiltered();
  render();
}

/* ------------------------------------------------------------------ account actions */
async function submitAuth(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const fd = new FormData(form);
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  state.authError = "";
  try {
    let user;
    if (state.authMode === "signup") {
      const fullName = String(fd.get("fullName") || "").trim();
      const phone = String(fd.get("phone") || "").trim();
      const acc = await api("/auth/signup", { method: "POST", body: JSON.stringify({ email, password, fullName, countryCode: state.countryCode }) });
      user = { ...acc.user };
      if (state.authRole === "craftsman") {
        user.role = "craftsman";
        const reg = await api("/craftsman/register", { method: "POST", body: JSON.stringify({ email, name: fullName, phone, countryCode: state.countryCode }) });
        user.worker = reg.worker || null;
        user.feePaid = !!reg.feePaid;
        user.needsFee = false;
        user.justRegistered = true;
      }
    } else {
      const res = await api("/auth/login", { method: "POST", body: JSON.stringify({ email, password, countryCode: state.countryCode }) });
      user = res.user;
    }
    state.user = user;
    localStorage.setItem("khadamati.user", JSON.stringify(user));

    let suspicious = false;
    try {
      const lc = await api("/security/location-check", { method: "POST", body: JSON.stringify({ email, countryCode: state.countryCode }) });
      suspicious = !!lc.suspicious;
    } catch (_e) { /* ignore */ }

    if (user.role === "admin") {
      // The public app never exposes an admin entry or redirects to the secret admin link.
      user.role = "customer";
      state.adminUnlocked = false;
    }
    showToast(suspicious ? t("locationSuspicious") : t("welcomeBack"));
    if (user.role === "craftsman" && user.justRegistered) {
      speak("مبروك، راك سجلت وملفك ظاهر للزبائن ✅ أول ما يطلبك زبون حقيقي، نعلموك هنا.", "ar", true);
    } else {
      speak(suspicious ? t("locationSuspicious") : `${t("welcomeBack")} ${user.fullName || ""}`);
    }
    render();
  } catch (err) {
    state.authError = t("error");
    render();
  }
}

function logout() {
  state.user = null;
  localStorage.removeItem("khadamati.user");
  state.adminUnlocked = false;
  sessionStorage.removeItem("khadamati.admin");
  showToast(t("logout"));
  render();
}

async function payFee() {
  if (!state.user) return;
  try {
    await api("/craftsman/pay", { method: "POST", body: JSON.stringify({ email: state.user.email }) });
    state.user.feePaid = true;
    state.user.needsFee = false;
    localStorage.setItem("khadamati.user", JSON.stringify(state.user));
    showToast(t("feePaid"));
    speak(t("feePaid"));
  } catch (_e) { showToast(t("error")); }
  render();
}

/* ------------------------------------------------------------------ admin actions */
function submitAdminUnlock(e) {
  e.preventDefault();
  const pin = String(new FormData(e.currentTarget).get("pin") || "").trim();
  const stored = localStorage.getItem("khadamati.adminPin");
  state.adminError = "";
  if (!stored) {
    if (pin.length < 4) { state.adminError = t("error"); render(); return; }
    localStorage.setItem("khadamati.adminPin", pin);
    unlockAdmin();
  } else if (pin === stored) {
    unlockAdmin();
  } else {
    state.adminError = t("error");
    render();
  }
}
function unlockAdmin() {
  state.adminUnlocked = true;
  sessionStorage.setItem("khadamati.admin", "1");
  loadAdminData();
  render();
}
async function loadAdminData() {
  state.adminLoadTried = true;
  try {
    const [ov, sec, workers, fee, email] = await Promise.all([
      api("/admin/overview"),
      api("/security/similar-profiles"),
      api("/admin/workers"),
      api("/platform-fee/status"),
      api("/admin/email/readiness"),
    ]);
    state.adminOverview = ov;
    state.adminSuspects = sec.suspects || [];
    state.blockVoiceMessage = sec.blockVoiceMessage || "";
    state.adminWorkers = workers.workers || [];
    state.feeStatus = fee;
    state.emailStatus = email;
  } catch (_e) { /* keep whatever we have */ }
  render();
}
async function toggleFee(enabled) {
  try {
    const res = await api("/admin/platform-fee", { method: "PATCH", body: JSON.stringify({ smallFeeEnabled: enabled, smallFeeDzd: 100 }) });
    state.feeStatus = res;
    const msg = enabled ? t("feeActive") : t("feeRemoved");
    showToast(msg);
    speak(msg);
  } catch (_e) { showToast(t("error")); }
  render();
}
async function reviewSuspect(id, workerId, action) {
  try {
    await api("/admin/security/review", { method: "POST", body: JSON.stringify({ id, workerId: workerId ? Number(workerId) : null, action, reason: action === "block" ? "duplicate/fake" : "" }) });
    state.adminSuspects = (state.adminSuspects || []).filter((s) => String(s.id) !== String(id));
    const msg = action === "block" ? (state.blockVoiceMessage || t("block")) : t("approve");
    showToast(msg);
    speak(msg);
  } catch (_e) { showToast(t("error")); }
  render();
}

async function loadMyBookings() {
  const box = document.getElementById("my-bookings");
  if (!box) return;
  try {
    const list = await api("/bookings");
    box.innerHTML = Array.isArray(list) && list.length
      ? list.map((b) => `<div class="card"><strong>${escapeHtml(b.workerName || "")}</strong>
          <p class="muted" style="margin:6px 0 0">${escapeHtml(b.bookingDate || "")} · ${escapeHtml(b.bookingTime || "")}</p>
          <p class="muted" style="margin:4px 0 0">${t("yourCode")}: ${escapeHtml(b.lookupCode || "")}</p></div>`).join("")
      : `<div class="empty">${t("noBookings")}</div>`;
  } catch (_e) {
    box.innerHTML = `<div class="empty">${t("noBookings")}</div>`;
  }
}

/* ------------------------------------------------------------------ تظم وقتك alarms (for everyone) */
const alarmFired = {};
function alarmMessage(title) {
  const name = String(title || "").trim();
  if (!name) return t("alarmTitle");
  const cheers = {
    ar: `حان وقت ${name}! الله يعطيك الصحة، نظّم وقتك وربح صحتك.`,
    fr: `C'est l'heure : ${name} ! Bravo, organisez bien votre temps.`,
    en: `It's time for ${name}! Great job, keep your time organized.`,
  };
  return cheers[state.lang] || cheers.en;
}
function ringAlarm(a) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    o.type = "sine";
    o.frequency.value = 880;
    g.gain.value = 0.15;
    o.start();
    setTimeout(() => { try { o.stop(); ctx.close(); } catch (_e) { /* ignore */ } }, 1500);
  } catch (_e) { /* audio not available */ }
  const msg = alarmMessage(a.title);
  speak(msg);
  showToast(msg);
}
function checkAlarms() {
  if (!state.alarms.length) return;
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const day = now.toISOString().slice(0, 10);
  state.alarms.forEach((a) => {
    if (!a.on || a.time !== hhmm) return;
    const key = `${day} ${a.time}`;
    if (alarmFired[key]) return;
    alarmFired[key] = true;
    ringAlarm(a);
  });
}

/* ------------------------------------------------------------------ actions */
async function submitBooking(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const fd = new FormData(form);
  const payload = {
    workerId: Number(form.dataset.workerId),
    customerName: fd.get("customerName"),
    phone: fd.get("phone"),
    address: fd.get("address"),
    bookingDate: fd.get("bookingDate"),
    bookingTime: fd.get("bookingTime"),
    notes: fd.get("notes"),
  };
  if (!payload.customerName || !payload.phone || !payload.address) { showToast(t("required")); return; }
  const result = document.getElementById("booking-result");
  try {
    const created = await api("/bookings", { method: "POST", body: JSON.stringify(payload) });
    result.classList.remove("hidden");
    const waiting = created.contactReleased === false;
    result.innerHTML = `<div class="card" style="border-color:${waiting ? "#fde68a" : "#bbf7d0"};background:${waiting ? "#fffbeb" : "#f0fdf4"}">
      <strong style="color:${waiting ? "#92400e" : "#166534"}">${ICON.check} ${waiting ? "وصل طلبك، وراح يتواصل معاك المهني" : t("bookingDone")}</strong>
      <p class="muted" style="margin:8px 0 0">${t("yourCode")}: <b>${escapeHtml(created.lookupCode || "")}</b></p>
      ${waiting ? `<p class="muted" style="margin:8px 0 0;line-height:1.7">راح يتواصل معاك المهني لتأكيد الموعد. تقدر تختار مهني آخر إذا حبيت.</p><a class="btn-secondary" style="margin-top:10px;display:inline-flex" href="#/services">اختار مهني آخر</a>` : ""}
    </div>`;
    const cancelBox = document.getElementById("booking-cancel");
    if (cancelBox) cancelBox.classList.remove("hidden");
    showToast(t("bookingDone"));
    speak(waiting ? "وصل طلبك. راح يتواصل معاك المهني." : t("bookingDone"));
  } catch (err) {
    showToast(t("error"));
  }
}

async function submitTimeQuestion(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const question = new FormData(form).get("question");
  form.reset();
  const modeBtn = document.querySelector("[data-time-mode].active");
  const mode = modeBtn ? modeBtn.dataset.timeMode : "goals";
  state.timeMessages.push({ role: "user", text: question });
  renderConversations();
  try {
    const res = await api("/time-organizer/ask", {
      method: "POST",
      body: JSON.stringify({ question, mode, language: state.lang }),
    });
    const reply = res.reply || t("error");
    state.timeMessages.push({ role: "bot", text: reply });
    renderConversations();
    speak(reply, res.detectedLanguage || state.lang);
  } catch (err) {
    state.timeMessages.push({ role: "bot", text: t("error") });
    renderConversations();
  }
}

async function submitPolice(e) { e.preventDefault(); const f = e.currentTarget; const v = new FormData(f).get("question"); f.reset(); sendPolice(v); }
async function sendPolice(question) {
  state.policeMessages.push({ role: "user", text: question });
  renderConversations();
  try {
    const res = await api("/police-ai/chat", {
      method: "POST",
      body: JSON.stringify({ question, language: state.lang, workers: state.workers.map((w) => ({ name: w.name, category: w.category, city: w.city, rating: w.rating })) }),
    });
    state.policeMessages.push({ role: "bot", text: res.reply, refused: res.refused });
    renderConversations();
    speak(res.reply, state.lang);
  } catch (err) {
    state.policeMessages.push({ role: "bot", text: t("error") });
    renderConversations();
  }
}

async function sendAi(question) {
  state.aiMessages.push({ role: "user", text: question });
  renderConversations();
  try {
    const res = await api("/assistant/chat", {
      method: "POST",
      body: JSON.stringify({ messages: state.aiMessages, language: state.lang, category: state.filters.category, city: state.filters.city }),
    });
    let reply = res.reply || t("error");
    if (Array.isArray(res.candidates) && res.candidates.length) {
      reply += "\n" + res.candidates.map((c) => `• ${c.worker.name} — ${catLabel(c.worker.category)} · ${cityLabel(c.worker.city)}`).join("\n");
    }
    state.aiMessages.push({ role: "bot", text: reply });
    renderConversations();
    speak(reply, state.lang);
  } catch (err) {
    state.aiMessages.push({ role: "bot", text: t("error") });
    renderConversations();
  }
}

// Open the app assistant and SPEAK the greeting out loud (only once).
function openAssistant() {
  if (state.assistantOpen) { closeAssistant(); return; }
  state.assistantOpen = true;
  state.lessonOpen = false;
  let greet = "";
  if (state.assistantMessages.length === 0) {
    greet = state.entryGreeting || t("assistantHello");
    state.assistantMessages.push({ role: "bot", text: greet });
  } else if (!state.assistantGreeted) {
    greet = state.assistantMessages[0].text || t("assistantHello");
  }
  state.assistantGreeted = true;
  render();
  if (greet) speak(greet);
}
function closeAssistant() {
  state.assistantOpen = false;
  stopSpeaking();
  render();
}

// Local-first answer engine: the assistant ALWAYS answers from the local
// workers/categories knowledge, so it truly answers the question, remembers the
// conversation, and never just repeats the greeting — even if the backend is down.
function assistantAnswer(text) {
  const reply = buildAssistantReply(text, {
    lang: state.lang,
    workers: state.allWorkers.length ? state.allWorkers : FALLBACK_WORKERS,
    rejected: state.assistantRejected,
    category: state.assistantCategory,
    city: state.filters.city,
  });

  reply.messages.forEach((msg) => state.assistantMessages.push({ role: "bot", text: msg }));

  // Remember the conversation context so the next message does not restart from the greeting.
  if (reply.carry && reply.carry.category) state.assistantCategory = reply.carry.category;

  // Suggest ONE real worker from the workers list (name + service); keep only the latest.
  if (reply.workerId != null) {
    state.assistantRejected.push(reply.workerId);
    state.assistantCandidateId = reply.workerId;
  } else {
    state.assistantCandidateId = null;
  }

  renderAssistantChat();
  speak(reply.speak); // speak the answer out loud in the selected language
}

function sendAssistant(question) {
  const text = String(question || "").trim();
  if (!text) return;
  // Show MY message first, on my side, before the assistant answers.
  state.assistantMessages.push({ role: "user", text });
  renderAssistantChat();
  assistantAnswer(text);
}

// The user can also CHOOSE a service from the quick buttons.
function selectAssistantCategory(cat) {
  state.assistantRejected = [];
  state.assistantMessages.push({ role: "user", text: catLabel(cat) });
  renderAssistantChat();
  assistantAnswer(catLabel(cat));
}

function findAnotherWorker() {
  const text = t("assistantAnother");
  state.assistantMessages.push({ role: "user", text });
  renderAssistantChat();
  assistantAnswer(text);
}

// Rebuild the assistant conversation from state so MY bubble is always visible.
function assistantChatHtml() {
  const pool = state.allWorkers.length ? state.allWorkers : FALLBACK_WORKERS;
  let html = state.assistantMessages.map((m) => `<div class="bubble ${m.role}">${escapeHtml(m.text)}</div>`).join("");
  if (state.assistantCandidateId != null) {
    const w = pool.find((x) => String(x.id) === String(state.assistantCandidateId));
    if (w) {
      html += `<a class="assistant-candidate" href="#/worker/${w.id}" data-assistant-open-worker="${w.id}">
        <img src="${escapeHtml(w.photoUrl || "/images/worker-plumber.jpg")}" alt="${escapeHtml(w.name)}" />
        <div>
          <strong>${escapeHtml(w.name)}</strong>
          <span class="assistant-candidate-cat">${escapeHtml(catLabel(w.category))} · ${escapeHtml(cityLabel(w.city))}</span>
          <span class="muted">${ICON.star} ${Number(w.rating).toFixed(1)} · ${t("from")} ${money(w.priceDzd)} ${t("perVisit")}</span>
        </div>
      </a>
      <div class="assistant-actions">
        <button type="button" class="btn-primary" data-assistant-like="${w.id}">${escapeHtml(t("assistantLike"))}</button>
        <button type="button" class="btn-secondary" data-assistant-another="1">${escapeHtml(t("assistantAnother"))}</button>
      </div>`;
    }
  }
  return html;
}

function renderAssistantChat() {
  const box = document.getElementById("assistant-chat");
  if (!box) return;
  box.innerHTML = assistantChatHtml();
  box.scrollTop = box.scrollHeight;
}

/* ---------------------------------------------- lessons assistant (separate) */
// A completely separate assistant, opened by its own button. It ONLY solves
// lessons/exercises and helps with positive life problems — step by step,
// spoken out loud, always encouraging, never bad words, never harmful help.
function openLessonAssistant() {
  if (state.lessonOpen) { closeLessonAssistant(); return; }
  state.lessonOpen = true;
  state.assistantOpen = false;
  let greet = "";
  if (state.lessonMessages.length === 0) {
    greet = t("assistantLessonHello");
    state.lessonMessages.push({ role: "bot", text: greet });
  } else if (!state.lessonGreeted) {
    greet = state.lessonMessages[0].text || t("assistantLessonHello");
  }
  state.lessonGreeted = true;
  render();
  if (greet) speak(greet);
}
function closeLessonAssistant() {
  state.lessonOpen = false;
  stopSpeaking();
  render();
}

function lessonAnswer(text) {
  const reply = buildLessonAssistantReply(text, { lang: state.lang });
  reply.messages.forEach((msg) => state.lessonMessages.push({ role: "bot", text: msg }));
  renderLessonChat();
  speak(reply.speak);
}

function sendLesson(question) {
  const text = String(question || "").trim();
  if (!text) return;
  // Show MY message first, on my side, before the assistant answers.
  state.lessonMessages.push({ role: "user", text });
  renderLessonChat();
  lessonAnswer(text);
}

function renderLessonChat() {
  const box = document.getElementById("lesson-chat");
  if (!box) return;
  if (state.lessonMessages.length === 0) state.lessonMessages.push({ role: "bot", text: t("assistantLessonHello") });
  box.innerHTML = state.lessonMessages.map((m) => `<div class="bubble ${m.role}">${escapeHtml(m.text)}</div>`).join("");
  box.scrollTop = box.scrollHeight;
}

/* ------------------------------------------------------------------ language */
function setLanguage(lang) {
  if (!I18N[lang]) return;
  state.lang = lang;
  localStorage.setItem("khadamati.lang", lang);
  const u = state.user || {};
  state.entryGreeting = buildGreeting({ name: u.fullName || u.email || "", role: u.role || "" }, lang).text;
  state.policeMessages = [];
  state.aiMessages = [{ role: "bot", text: t("aiLead") }];
  state.timeMessages = [];
  state.assistantMessages = [{ role: "bot", text: state.entryGreeting }];
  state.assistantCategory = "";
  state.assistantRejected = [];
  state.assistantCandidateId = null;
  state.assistantGreeted = true;
  state.lessonMessages = [{ role: "bot", text: t("assistantLessonHello") }];
  state.lessonGreeted = false;
  state.lastSpoken = null;
  render();
  if (state.assistantOpen) speak(state.entryGreeting);
  if (state.lessonOpen) speak(t("assistantLessonHello"));
  showToast(t("langChanged"));
}

/* ------------------------------------------------------------------ greeting on entry */
// On ENTRY the assistant greets and SPEAKS out loud (Arabic first), personalized
// with the registered info, and greets admins as admin with a friendly update.
let pendingGreeting = "";
let pendingGreetingToast = "";
let greetingSpoken = false;
let greetingGestureArmed = false;
let pendingGreetingAt = 0;

function speakPendingGreeting(fromGesture = false) {
  if (!pendingGreeting || greetingSpoken || state.muted) return;
  // A quick first tap must not speak the same greeting twice while it starts.
  if (fromGesture && Date.now() - pendingGreetingAt < 1200) {
    greetingGestureArmed = false;
    armGreetingGesture();
    return;
  }
  pendingGreetingAt = Date.now();
  speak(pendingGreeting, state.lang, () => { greetingSpoken = true; });
}

// Phones block speech until the first user gesture. Arm the very first gesture
// before the workers API call so a quick first tap can never be missed.
function armGreetingGesture() {
  if (greetingGestureArmed || !("speechSynthesis" in window)) return;
  greetingGestureArmed = true;
  const fire = (ev) => {
    const target = ev && ev.target;
    if (target && target.closest && target.closest("[data-action='toggle-mute'], [data-action='stop'], [data-action='replay'], [data-action='speak-intro'], [data-action='speak-worker']")) {
      greetingGestureArmed = false;
      armGreetingGesture();
      return;
    }
    ["click", "keydown"].forEach((ev2) => document.removeEventListener(ev2, fire));
    speakPendingGreeting(true);
  };
  // "click" is the gesture iOS/Android reliably accept for speechSynthesis.
  // Listening to pointerdown too would burn the gesture before click on iOS.
  ["click", "keydown"].forEach((ev) => document.addEventListener(ev, fire, { once: true, passive: true }));
}

function greetOnEntry() {
  if (state.greetOnEntryDone) return;
  state.greetOnEntryDone = true;
  const u = state.user || {};
  const g = buildGreeting({ name: u.fullName || u.email || "", role: u.role || "" }, state.lang);
  state.entryGreeting = g.text;
  if (state.assistantMessages.length === 0) state.assistantMessages.push({ role: "bot", text: g.text });
  state.assistantGreeted = true;
  pendingGreetingToast = g.text;
  pendingGreeting = g.speak;
  armGreetingGesture();
  speakPendingGreeting();
}

/* ------------------------------------------------------------------ boot */
async function boot() {
  window.addEventListener("hashchange", () => {
    if (state.regionOpen) state.regionOpen = false;
    render();
  });
  greetOnEntry();
  await loadWorkers();
  render();
  if (pendingGreetingToast) { showToast(pendingGreetingToast); pendingGreetingToast = ""; }
  // Free live exchange rates (base DZD), so prices show in the user's chosen currency worldwide.
  // Graceful: if the network is unavailable we simply keep the Algerian dinar value.
  fetch("https://open.er-api.com/v6/latest/DZD")
    .then((r) => r.json())
    .then((j) => { if (j && j.rates) { state.rates = j.rates; render(); } })
    .catch(() => {});
  // تظم وقتك alarms: check every 30s so an alarm rings and the assistant speaks.
  setInterval(checkAlarms, 30000);
  if ("serviceWorker" in navigator && navigator.serviceWorker) {
    // updateViaCache:"none" always fetches the newest sw.js (never an old cached copy).
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((reg) => reg.update().catch(() => {}))
      .catch(() => {});
    // If the OLD service worker is replaced, reload ONCE so this page loads the fresh app.
    // Guarded so it can never turn into an infinite reload loop.
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      try {
        const last = Number(sessionStorage.getItem("khadamati.reloadedAt") || 0);
        if (Date.now() - last < 15000) return; // avoid any rapid reload loop
        sessionStorage.setItem("khadamati.reloadedAt", String(Date.now()));
      } catch (_e) {
        /* ignore */
      }
      window.location.reload();
    });
  }
}
// Small, stable bridge for the growth/registration module. It exposes only
// UI helpers, never admin secrets or auth internals.
window.Khadamati = {
  state,
  loadWorkers,
  render,
  navigate,
  showToast,
  speak,
  t,
  refreshWorkers: async () => { await loadWorkers(); render(); },
  setUser: (user) => {
    state.user = user || null;
    if (user) localStorage.setItem("khadamati.user", JSON.stringify(user));
    else localStorage.removeItem("khadamati.user");
    render();
  },
  setCountry: async (code) => {
    state.countryCode = String(code || "DZ").toUpperCase();
    localStorage.setItem("khadamati.country", state.countryCode);
    await loadWorkers();
    render();
  },
};
window.addEventListener("beforeunload", stopSpeaking);
boot();
