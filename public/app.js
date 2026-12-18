/* ==========================================================================
   Khadamati · خدماتي — application
   Arabic-first (RTL) with Arabic / French / English switcher.
   Free browser text-to-speech (Web Speech API) — no paid API key.
   ========================================================================== */

import { buildAssistantReply } from "./assistant-brain.js";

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
    perVisit: "دج / الزيارة",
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
    assistantHello: "السلام عليكم، مرحبا بيك في خدماتي، واش تحتاج اليوم؟",
    assistantPickService: "اختر الخدمة اللي تحتاجها:",
    assistantLike: "✅ يعجبني، احجز",
    assistantAnother: "🔄 حوس لي على واحد آخر",
    assistantNoService: "قولي نوع الخدمة (سبّاك، كهربائي، تكييف...) والولاية، ونقترحلك أفضل الحرفيين.",
    assistantSuggest: "نقترحلك هذا الحرفي 👇",
    assistantAskLike: "يعجبك هذا ولا نحوس لك على واحد آخر؟",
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
    perVisit: "DA / visite",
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
    assistantHello: "Bonjour, bienvenue sur Khadamati. De quel service avez-vous besoin aujourd'hui ?",
    assistantPickService: "Choisissez le service dont vous avez besoin :",
    assistantLike: "✅ Ça me plaît, réserver",
    assistantAnother: "🔄 Cherchez-en un autre",
    assistantNoService: "Dites-moi le service souhaité (plombier, électricien, climatisation...) et votre ville.",
    assistantSuggest: "Je vous propose cet artisan 👇",
    assistantAskLike: "Celui-ci vous plaît, ou j'en cherche un autre ?",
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
    perVisit: "DZD / visit",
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
    assistantHello: "Hello, welcome to Khadamati. What service do you need today?",
    assistantPickService: "Choose the service you need:",
    assistantLike: "✅ I like it, book",
    assistantAnother: "🔄 Find another one",
    assistantNoService: "Tell me the service you need (plumber, electrician, AC...) and your city.",
    assistantSuggest: "Here is a craftsman for you 👇",
    assistantAskLike: "Do you like this one, or should I find another?",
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
  lastSpoken: null,
  speaking: false,
  assistantOpen: false,
  assistantMessages: [],
  assistantCategory: "",
  assistantRejected: [],
  assistantCandidateId: null,
  aiMessages: [],
  policeMessages: [],
  timeMessages: [],
  slots: JSON.parse(localStorage.getItem("khadamati.slots") || "[]"),
};

const t = (key) => (I18N[state.lang] && I18N[state.lang][key]) || I18N.ar[key] || key;
const catLabel = (cat) => (CATEGORY_LABELS[cat] && CATEGORY_LABELS[cat][state.lang]) || cat;
const cityLabel = (city) => (CITY_LABELS[city] && CITY_LABELS[city][state.lang]) || city;
const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtPrice = (n) => new Intl.NumberFormat(state.lang === "ar" ? "ar-DZ" : state.lang === "fr" ? "fr-FR" : "en-US").format(Number(n) || 0);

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
function pickVoice(lang) {
  if (!voicesCache.length) loadVoices();
  const want = VOICE_LOCALE[lang] || "en-US";
  const base = want.split("-")[0];
  return (
    voicesCache.find((v) => v.lang === want) ||
    voicesCache.find((v) => v.lang && v.lang.toLowerCase().startsWith(base)) ||
    null
  );
}
// Speak text out loud in the selected language. Uses only the browser's free voices.
function speak(text, lang = state.lang) {
  const clean = String(text || "").replace(/[*_`#]/g, "").trim();
  if (!clean) return;
  if (!("speechSynthesis" in window)) return;
  state.lastSpoken = { text: clean, lang }; // keep for the "replay" button
  if (state.muted) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = VOICE_LOCALE[lang] || "en-US";
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.rate = 0.98;
    u.pitch = 1;
    u.onstart = () => { state.speaking = true; renderVoiceIndicators(); };
    u.onend = () => { state.speaking = false; renderVoiceIndicators(); };
    u.onerror = () => { state.speaking = false; renderVoiceIndicators(); };
    window.speechSynthesis.speak(u);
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
const FALLBACK_WORKERS = [
  { id: 1, name: "كريم بن علي", category: "Plombier", city: "الجزائر", countryCode: "DZ", priceDzd: 2000, rating: 4.9, reviewCount: 24, topListing: true, photoUrl: "/images/worker-plumber.jpg", whatsappPhone: "+213550112233", description: "سباك محترف لإصلاح التسربات وتركيب الأنابيب والسخانات في الجزائر العاصمة وضواحيها." },
  { id: 2, name: "أمين بوزيد", category: "Electricien", city: "وهران", countryCode: "DZ", priceDzd: 1800, rating: 4.8, reviewCount: 19, topListing: false, photoUrl: "/images/worker-electrician.jpg", whatsappPhone: "+213661223344", description: "كهربائي منازل ومحال تجارية، تركيب اللوحات الكهربائية وحل الأعطال بسرعة وأمان." },
  { id: 3, name: "ياسين بوعبد الله", category: "Climatisation", city: "أدرار", countryCode: "DZ", priceDzd: 2500, rating: 5, reviewCount: 18, topListing: false, photoUrl: "/images/worker-ac.jpg", whatsappPhone: "+213770334455", description: "صيانة وتركيب وتنظيف المكيفات وتعبئة الغاز في أدرار ورقان والمناطق المجاورة." },
];

async function loadWorkers() {
  try {
    const list = await api("/workers");
    state.allWorkers = Array.isArray(list) && list.length ? list : FALLBACK_WORKERS.slice();
  } catch (e) {
    state.allWorkers = FALLBACK_WORKERS.slice();
  }
  computeFiltered();
}

// Filtering happens on the client, so tapping a category ALWAYS shows the workers we already have.
function computeFiltered() {
  if (!state.allWorkers.length) state.allWorkers = FALLBACK_WORKERS.slice();
  const q = state.filters.q.trim().toLowerCase();
  let list = state.allWorkers.filter((w) => {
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
  chat: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H8l-5 3 1.5-4.5A8 8 0 1 1 21 12Z"/></svg>',
  whatsapp: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.8-4.4-4-.1-.2-1.1-1.4-1.1-2.7s.7-1.9 1-2.2c.2-.2.4-.3.6-.3h.4c.1 0 .3 0 .5.4l.7 1.6c.1.1.1.3 0 .4l-.3.4-.3.3c-.1.1-.2.3-.1.5.1.2.6 1 1.3 1.6.9.8 1.6 1 1.8 1.1.2.1.3.1.5-.1l.6-.7c.1-.2.3-.2.5-.1l1.5.7c.2.1.4.2.4.3.1.2.1.9-.1 1.4Z"/></svg>',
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
  return `<article class="worker-card" data-worker="${w.id}">
    <div class="thumb">
      <img src="${escapeHtml(photo)}" alt="${escapeHtml(w.name)}" loading="lazy" />
      ${w.topListing ? `<span class="worker-badge">★ ${t("topWorkers").split(" ")[0]}</span>` : ""}
    </div>
    <div class="worker-body">
      <div>
        <p class="worker-name">${escapeHtml(w.name)}</p>
        <span class="worker-cat">${escapeHtml(catLabel(w.category))}</span>
      </div>
      <p class="worker-desc">${escapeHtml(w.description || "")}</p>
      <div class="worker-meta">
        <span class="rating">${ICON.star}${Number(w.rating).toFixed(1)} <span class="muted">(${w.reviewCount})</span></span>
        <span class="price">${t("from")} ${fmtPrice(w.priceDzd)} <small>${t("perVisit")}</small></span>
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

function workerGrid() {
  if (!state.workers.length) {
    if (state.allWorkers.length) return `<div class="cards-grid">${state.allWorkers.map(workerCard).join("")}</div>`;
    return `<div class="empty">${t("noResults")}</div>`;
  }
  return `<div class="cards-grid">${state.workers.map(workerCard).join("")}</div>`;
}

/* ------------------------------------------------------------------ pages */
function pageHome() {
  return `
  <main class="page container has-bottom-nav" dir="${t("dir")}">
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
        <button class="btn-primary" style="position:relative;z-index:1;margin-top:16px" data-action="speak-intro">
          ${ICON.speak} ${t("talk")}
        </button>
      </div>
    </section>

    <div class="section-head">
      <div><h2 class="section-title">${t("categories")}</h2></div>
    </div>
    ${chipsRow()}

    <div class="section-head">
      <div><h2 class="section-title">${t("topWorkers")}</h2></div>
      <a class="btn-ghost" href="#/services">${t("allWorkers")}</a>
    </div>
    ${workerGrid()}
  </main>`;
}

function pageServices() {
  return `
  <main class="page container has-bottom-nav" dir="${t("dir")}">
    <div class="section-head" style="margin-top:0">
      <div><h2 class="section-title">${t("allWorkers")}</h2><p class="section-sub">${t("heroLead")}</p></div>
    </div>
    ${chipsRow()}
    <div style="margin:16px 0">${workerGrid()}</div>
  </main>`;
}

function pageWorker(id) {
  const w = state.allWorkers.find((x) => String(x.id) === String(id)) || state.workers.find((x) => String(x.id) === String(id));
  if (!w) return `<main class="page container has-bottom-nav"><div class="empty">${t("loading")}</div></main>`;
  const photo = w.photoUrl || "/images/worker-plumber.jpg";
  const today = new Date().toISOString().slice(0, 10);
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
                <span class="price">${fmtPrice(w.priceDzd)} <small>${t("perVisit")}</small></span>
              </div>
            </div>
          </div>
          <hr class="divider"/>
          <h3 class="section-title" style="font-size:16px">${t("about")}</h3>
          <p class="muted" style="line-height:1.8">${escapeHtml(w.description || "")}</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
            <a class="btn-secondary" href="https://wa.me/${(w.whatsappPhone||"").replace(/[^0-9]/g,"")}" target="_blank" rel="noopener">${ICON.whatsapp} ${t("contactWhatsapp")}</a>
            <button class="btn-secondary" data-action="speak-worker" data-worker-id="${w.id}">${ICON.speak} ${t("talk")}</button>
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

/* ------------------------------------------------------------------ assistant (floating) */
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
function assistantLauncher() {
  if (state.assistantOpen) return assistantPanel();
  return `<div class="assistant-launcher">
    <button class="assistant-fab" data-action="assistant-open" aria-label="${t("assistantName")}">
      ${ICON.chat}
    </button>
  </div>`;
}

/* ------------------------------------------------------------------ render */
function render() {
  HTML.lang = state.lang;
  HTML.dir = I18N[state.lang].dir;
  document.title = state.lang === "ar" ? "خدماتي · Khadamati — مهنيون من حومتك"
    : state.lang === "fr" ? "Khadamati — des pros près de chez vous"
    : "Khadamati — local professionals near you";

  const route = parseRoute();
  let page = pageHome();
  if (route.name === "services") page = pageServices();
  else if (route.name === "worker") page = pageWorker(route.id);
  else if (route.name === "time") page = pageTime();
  else if (route.name === "police") page = pagePolice();
  else if (route.name === "ai") page = pageAi();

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
          { href: "#/ai-helper", name: "ai", icon: ICON.spark, label: t("navAiShort") },
        ].map((n) => `<a href="${n.href}" class="${currentNavName() === n.name ? "active" : ""}">${n.icon}<span>${n.label}</span></a>`).join("")}
      </div>
    </nav>

    ${assistantLauncher()}
  `;
  bindEvents();
  renderConversations();
  renderVoiceIndicators();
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

  if (state.assistantMessages.length === 0) state.assistantMessages.push({ role: "bot", text: t("assistantHello") });
  renderAssistantChat();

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
    } else if (action === "toggle-mute") {
      el.addEventListener("click", toggleMute);
    } else if (action === "replay") {
      el.addEventListener("click", replayVoice);
    } else if (action === "stop") {
      el.addEventListener("click", stopSpeaking);
    }
  });

  root.querySelectorAll("[data-cat]").forEach((btn) =>
    btn.addEventListener("click", () => { state.filters.category = btn.dataset.cat; applyFilters(); }));

  root.querySelectorAll("[data-assistant-cat]").forEach((btn) =>
    btn.addEventListener("click", () => selectAssistantCategory(btn.dataset.assistantCat)));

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
}

function applyFilters() {
  computeFiltered();
  render();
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
    result.innerHTML = `<div class="card" style="border-color:#bbf7d0;background:#f0fdf4">
      <strong style="color:#166534">${ICON.check} ${t("bookingDone")}</strong>
      <p class="muted" style="margin:8px 0 0">${t("yourCode")}: <b>${escapeHtml(created.lookupCode || "")}</b></p>
    </div>`;
    showToast(t("bookingDone"));
    speak(t("bookingDone"));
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

// Open the assistant and SPEAK the greeting out loud (only when the chat is fresh).
function openAssistant() {
  state.assistantOpen = true;
  const fresh = state.assistantMessages.length === 0;
  if (fresh) state.assistantMessages.push({ role: "bot", text: t("assistantHello") });
  render();
  if (fresh) speak(t("assistantHello"));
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
          <span class="muted">${ICON.star} ${Number(w.rating).toFixed(1)} · ${t("from")} ${fmtPrice(w.priceDzd)} ${t("perVisit")}</span>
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

/* ------------------------------------------------------------------ language */
function setLanguage(lang) {
  if (!I18N[lang]) return;
  state.lang = lang;
  localStorage.setItem("khadamati.lang", lang);
  state.policeMessages = [];
  state.aiMessages = [{ role: "bot", text: t("aiLead") }];
  state.timeMessages = [];
  state.assistantMessages = [{ role: "bot", text: t("assistantHello") }];
  state.assistantCategory = "";
  state.assistantRejected = [];
  state.assistantCandidateId = null;
  state.lastSpoken = null;
  render();
  if (state.assistantOpen) speak(t("assistantHello"));
  showToast(t("langChanged"));
}

/* ------------------------------------------------------------------ boot */
async function boot() {
  window.addEventListener("hashchange", render);
  await loadWorkers();
  render();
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
window.addEventListener("beforeunload", stopSpeaking);
boot();
