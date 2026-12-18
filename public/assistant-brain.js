/* ==========================================================================
   Khadamati · خدماتي — assistant brain
   Self-contained, network-free intent engine for the floating AI assistant.
   It always answers from the local workers/categories data, so it never
   depends on a backend being available and never repeats the greeting.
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

const STRINGS = {
  ar: {
    hello: "السلام عليكم، مرحبا بيك في خدماتي.",
    askService: "واش تحتاج اليوم؟ قولي الخدمة ولا اختار من الليستة.",
    servicesIntro: "هذي هي الخدمات اللي عندنا:",
    suggestPrefix: "نقترحلك هذا الحرفي:",
    askLike: "يعجبك هذا ولا نحوس لك على واحد آخر؟",
    didntGet: "ما فهمتش بالضبط، بصح هذي الخدمات المتوفرة عندنا:",
    noWorkers: "دابا ما لقيناش حرفيين متاحين، عاود جرّب من بعد شوية.",
  },
  fr: {
    hello: "Bonjour, bienvenue sur Khadamati.",
    askService: "De quel service avez-vous besoin ? Dites-le ou choisissez dans la liste.",
    servicesIntro: "Voici nos services :",
    suggestPrefix: "Je vous propose :",
    askLike: "Celui-ci vous plaît, ou j'en cherche un autre ?",
    didntGet: "Je n'ai pas tout compris, mais voici nos services :",
    noWorkers: "Aucun artisan disponible pour le moment, réessayez plus tard.",
  },
  en: {
    hello: "Hello, welcome to Khadamati.",
    askService: "What do you need today? Tell me or choose from the list.",
    servicesIntro: "Here are our services:",
    suggestPrefix: "I suggest:",
    askLike: "Do you like this one, or should I find another?",
    didntGet: "I did not quite get that, but here are our services:",
    noWorkers: "No craftsmen available right now, please try again later.",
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

/**
 * Build the assistant answer for one user turn.
 * @returns {{kind:string, messages:string[], workerId:(number|null), speak:string, carry:{category:string}}}
 */
export function buildAssistantReply(text, ctx = {}) {
  const lang = STRINGS[ctx.lang] ? ctx.lang : "ar";
  const S = STRINGS[lang];
  const workers = Array.isArray(ctx.workers) ? ctx.workers : [];
  const rejected = Array.isArray(ctx.rejected) ? ctx.rejected.slice() : [];
  const contextCategory = ctx.category || "";
  const contextCity = ctx.city || "";
  const q = normalizeText(text);

  // 1) "what services do you have?" -> list all categories, never a greeting.
  if (isListServices(q)) {
    const list = listText(lang);
    return { kind: "services", messages: [S.servicesIntro, list], workerId: null, speak: `${S.servicesIntro} ${list}`, carry: { category: contextCategory } };
  }

  // 2) "find another one" -> a DIFFERENT worker from the previous suggestion.
  if (isFindAnother(q)) {
    const worker = firstFree(workers, rejected, contextCategory, contextCity)
      || firstFree(workers, rejected, contextCategory)
      || firstFree(workers, rejected)
      || workers.find((w) => !rejected.includes(w.id))
      || workers[0]
      || null;
    if (!worker) return { kind: "fallback", messages: [S.noWorkers], workerId: null, speak: S.noWorkers, carry: { category: contextCategory } };
    return { kind: "suggest", messages: [workerLine(worker, S, lang), S.askLike], workerId: worker.id, speak: `${workerLine(worker, S, lang).replace("👇", "").trim()}. ${S.askLike}`, carry: { category: contextCategory } };
  }

  // 3) a specific service was asked for -> suggest a matching worker.
  const askedCategory = detectCategory(q);
  if (askedCategory) {
    const city = detectCity(q) || contextCity;
    const worker = firstFree(workers, rejected, askedCategory, city)
      || firstFree(workers, rejected, askedCategory)
      || firstFree(workers, rejected)
      || workers[0]
      || null;
    if (!worker) return { kind: "fallback", messages: [S.noWorkers], workerId: null, speak: S.noWorkers, carry: { category: askedCategory } };
    return { kind: "suggest", messages: [workerLine(worker, S, lang), S.askLike], workerId: worker.id, speak: `${workerLine(worker, S, lang).replace("👇", "").trim()}. ${S.askLike}`, carry: { category: askedCategory } };
  }

  // 4) a greeting mid-conversation -> greet + ask the service.
  if (isGreeting(q)) {
    return { kind: "greeting", messages: [S.hello, S.askService], workerId: null, speak: `${S.hello} ${S.askService}`, carry: { category: contextCategory } };
  }

  // 5) anything else -> useful fallback: list services. NEVER repeat the greeting.
  const list = listText(lang);
  return { kind: "fallback", messages: [S.didntGet, list], workerId: null, speak: `${S.didntGet} ${list}`, carry: { category: contextCategory } };
}
