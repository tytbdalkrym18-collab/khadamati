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
const DEFAULT_WORKERS = [
  { id: 1, name: "كريم بن علي", category: "Plombier", city: "الجزائر", priceDzd: 2000, rating: 4.9 },
  { id: 2, name: "أمين بوزيد", category: "Electricien", city: "وهران", priceDzd: 1800, rating: 4.8 },
  { id: 3, name: "ياسين بوعبد الله", category: "Climatisation", city: "أدرار", priceDzd: 2500, rating: 5 },
];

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
      "الحجز عندنا بسيط، 3 خطوات:",
      "1) اختار الحرفي اللي يعجبك وافتح ملفه.",
      "2) اضغط «احجز الآن» واملا: الاسم، رقم الهاتف، العنوان، التاريخ والوقت.",
      "3) أكّد الحجز، ويوصلك رقم متابعة باش تتبع طلبك.",
    ],
    cancel: [
      "باش تلغي ولا تبدّل حجزك:",
      "1) ارجع لملف الحرفي ولا لصفحة الحجز.",
      "2) عاود أكّد حجز جديد بالوقت اللي يناسبك.",
      "الحجز مجاني، وتقدر تعاود تتصل بالحرفي على واتساب. ما تخلصش أي فلوس للتطبيق.",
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
      "• نقترحلك حرفي حسب الخدمة والولاية • نشرحلك كيفاش تحجز وتلغي • نعطيك الأسعار • نشرحلك «نظم وقتك» و«Police AI» • ونحل معاك تمارين الدروس خطوة بخطوة.",
      "قولي واش تحتاج؟",
    ],
    priceCat: (cat, min) => `خدمة ${cat}: الزيارة تبدأ من ${min} دج.`,
    priceAll: (min) => `الأسعار عندنا تبدأ من ${min} دج، وتختلف حسب الخدمة والمنطقة.`,
    priceExample: (name, cat, city, price) => `مثال: ${name} — ${cat} · ${city} · يبدأ من ${price} دج.`,
    priceNote: "التطبيق ما يخلصش فلوس؛ تدفع للحرفي مباشرة بعد ما تتفقو.",
    workersIntro: "هاذو الحرفيين المتوفرين عندنا:",
    workersLine: (name, cat, city, rating, price) => `• ${name} — ${cat} · ${city} · ⭐${rating} · من ${price} دج`,
    lessonMethod: [
      "باش نحلّو أي درس بثلاث خطوات:",
      "1) نكتبو المعطيات (واش عندنا). 2) نطبّقو القاعدة المناسبة. 3) نتأكدو من النتيجة.",
      "اكتبلي المعادلة ولا التمرين بالأرقام ونحلّه معاك خطوة بخطوة.",
    ],
    clarify: (text) => `ما فهمتش قصدك بالضبط من «${text}». وضّحلي أكثر: تقصد سباك، كهربائي، تكييف؟ ولا تحب نحسبلك سعر، ولا نشرحلك كيفاش تحجز؟`,
  },
  fr: {
    booking: [
      "Réserver est simple, 3 étapes :",
      "1) Choisissez l'artisan qui vous plaît et ouvrez son profil.",
      "2) Cliquez « Réserver » et remplissez : nom, téléphone, adresse, date et heure.",
      "3) Confirmez : vous recevez un numéro de suivi.",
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
      "• proposer un artisan selon le service et la ville • expliquer comment réserver et annuler • donner les prix • expliquer « Organise ton temps » et « Police IA » • résoudre les exercices étape par étape.",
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
    clarify: (text) => `Je n'ai pas bien saisi « ${text} ». Précisez : plombier, électricien, climatisation ? Ou voulez-vous un prix, ou savoir comment réserver ?`,
  },
  en: {
    booking: [
      "Booking is simple, 3 steps:",
      "1) Pick the craftsman you like and open the profile.",
      "2) Tap “Book now” and fill in: name, phone, address, date and time.",
      "3) Confirm: you get a tracking code.",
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
      "• suggest a craftsman by service and city • explain how to book and cancel • give prices • explain “Organize your time” and “Police AI” • solve lesson exercises step by step.",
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
    clarify: (text) => `I did not quite catch “${text}”. Tell me more: plumber, electrician, air conditioning? Or do you want a price, or how to book?`,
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

// Solve a numeric exercise / linear equation step by step (returns null if it is not a sum).
function solveLesson(text, lang) {
  const q = String(text || "").trim();

  const eq = q.match(/(-?\d*)\s*[xX]\s*([+\-])\s*(\d+)\s*=\s*(-?\d+)/);
  if (eq) {
    const a = eq[1] === "" || eq[1] === "+" ? 1 : eq[1] === "-" ? -1 : Number(eq[1]);
    const sign = eq[2] === "-" ? -1 : 1;
    const b = sign * Number(eq[3]);
    const c = Number(eq[4]);
    if (a !== 0) {
      const rhs = c - b;
      const x = rhs / a;
      if (lang === "ar") return `نحلّو المعادلة خطوة بخطوة: ننقل (${b}) للطرف الثاني فتصبح ${a}x = ${rhs}، ثم نقسم على ${a} فنجد x = ${x}. ✅`;
      if (lang === "fr") return `Étape 1 : on déplace (${b}) → ${a}x = ${rhs}. Étape 2 : on divise par ${a} → x = ${x}. ✅`;
      return `Step 1: move (${b}) → ${a}x = ${rhs}. Step 2: divide by ${a} → x = ${x}. ✅`;
    }
  }

  // Pure arithmetic, e.g. "12 * 8" or "45 + 30".
  if (/^[\d\s+\-*/().×÷]+$/.test(q) && /[+\-*/×÷]/.test(q)) {
    try {
      const clean = q.replace(/×/g, "*").replace(/÷/g, "/");
      // eslint-disable-next-line no-new-func
      const value = Function(`"use strict";return (${clean})`)();
      if (typeof value === "number" && isFinite(value)) {
        if (lang === "ar") return `نحسبو خطوة بخطوة: ${q} = ${Math.round(value * 1e6) / 1e6}. ✅`;
        if (lang === "fr") return `Calcul : ${q} = ${Math.round(value * 1e6) / 1e6}. ✅`;
        return `Result: ${q} = ${Math.round(value * 1e6) / 1e6}. ✅`;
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

  // 9) a lesson / exercise -> solve it step by step, or explain the method.
  const solved = solveLesson(text, lang);
  if (solved) return make("lesson", [solved], null, contextCategory);
  if (isLesson(q)) return make("lesson", K.lessonMethod, null, contextCategory);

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
