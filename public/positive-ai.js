/* Khadamati: exact positive-problem answers + male speech on every voice. */
(() => {
  "use strict";

  const MALE_NAME = /(majed|maged|hazem|tariq|tarik|nizar|youssef|yusuf|ali|hamza|mohamed|mohammad|ahmed|omar|khalid|saad|faisal|male|man|رجل|ذكر|مذكر)/i;
  const FEMALE_NAME = /(hoda|salma|zariyah|layla|laila|mona|amany|sana|female|woman|أنثى|انثى|امرأة|مرأة|هند|سلمى|ليلى|منى|أماني|سناء)/i;
  const seen = new Map();
  let voices = [];

  function loadVoices() {
    try {
      voices = window.speechSynthesis ? window.speechSynthesis.getVoices() || [] : [];
    } catch (_error) {
      voices = [];
    }
    return voices;
  }

  function pickMale(language) {
    if (!voices.length) loadVoices();
    const code = String(language || "ar").toLowerCase();
    const arabic = voices.filter((voice) => String(voice.lang || "").toLowerCase().startsWith("ar"));
    const pool = code.startsWith("ar") && arabic.length ? arabic : voices;
    const male = pool.find((voice) => !FEMALE_NAME.test(voice.name || "") && MALE_NAME.test(voice.name || ""));
    if (male) return male;
    const anyMale = voices.find((voice) => !FEMALE_NAME.test(voice.name || "") && MALE_NAME.test(voice.name || ""));
    if (anyMale) return anyMale;
    const notFemale = pool.find((voice) => !FEMALE_NAME.test(voice.name || ""));
    const anyNotFemale = voices.find((voice) => !FEMALE_NAME.test(voice.name || ""));
    return notFemale || anyNotFemale || pool[0] || null;
  }

  function speechLang(language) {
    const code = String(language || "ar").toLowerCase();
    return code.startsWith("ar") ? "ar-DZ" : (code || "ar-DZ");
  }

  function chunks(text) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    const parts = clean.match(/[^.!؟?؛;\n]+[.!؟?؛;]?/g) || [clean];
    const out = [];
    for (const part of parts) {
      let value = part.trim();
      while (value.length > 150) {
        let cut = value.lastIndexOf(" ", 150);
        if (cut < 60) cut = 150;
        out.push(value.slice(0, cut).trim());
        value = value.slice(cut).trim();
      }
      if (value) out.push(value);
    }
    return out;
  }

  function speakMale(text, language) {
    const synth = window.speechSynthesis;
    if (!synth || typeof window.SpeechSynthesisUtterance !== "function") return false;
    const lang = speechLang(language);
    loadVoices();
    const voice = pickMale(lang);
    try { synth.cancel(); } catch (_error) { /* ignore */ }
    const list = chunks(text);
    for (const part of list) {
      const utterance = new SpeechSynthesisUtterance(part);
      try {
        utterance.lang = lang;
        if (voice) utterance.voice = voice;
        utterance.pitch = 0.8;
        utterance.rate = 0.95;
        utterance.volume = 1;
      } catch (_error) { /* ignore */ }
      try { synth.speak(utterance); } catch (_error) { /* ignore */ }
    }
    return list.length > 0;
  }

  window.__khSpeakMale = speakMale;
  window.__khPickMale = pickMale;

  /* Force male settings for every voice in the app, including legacy callers. */
  try {
    const synth = window.speechSynthesis;
    if (synth && !synth.__khMaleWrapped) {
      const nativeSpeak = synth.speak.bind(synth);
      synth.speak = (utterance) => {
        try {
          const lang = speechLang(utterance.lang);
          const voice = pickMale(lang);
          utterance.lang = lang;
          utterance.pitch = 0.8;
          utterance.rate = 0.95;
          if (voice) utterance.voice = voice;
        } catch (_error) { /* ignore */ }
        return nativeSpeak(utterance);
      };
      synth.__khMaleWrapped = true;
      synth.addEventListener?.("voiceschanged", loadVoices);
    }
  } catch (_error) { /* ignore */ }

  function detectTopic(q) {
    if (/(صلاة|نصلي|نصلى|فرض|فريضة|مسجد|وضوء|قرآن|قران|ركعة|ركعات|الفجر|الظهر|العصر|المغرب|العشاء|أذان|اذان)/i.test(q)) return "prayer";
    if (/(عمل|خدمة|وظيفة|شغل|رزق|بطالة|مقابلة|مهنة|مشروع)/i.test(q)) return "work";
    if (/(فلوس|مال|راتب|دين|مصروف|قرض|فقر|ميزانية|شراء)/i.test(q)) return "money";
    if (/(عائلة|زوج|زوجة|أولاد|اولاد|والدين|أمي|امي|أبي|ابي|خوات|إخوة|اخوة|طلاق|خلاف|أصدقاء|اصدقاء)/i.test(q)) return "family";
    if (/(دراسة|امتحان|قراية|جامعة|مدرسة|تمرين|درس|حفظ|مراجعة)/i.test(q)) return "study";
    if (/(صحة|مرض|ألم|الم|نوم|تعب|قلق|ضغط|حزن|خوف|وحدة|غضب|توتر|نفسي)/i.test(q)) return "health";
    if (/(وقت|تنظيم|نظم|مشغول|إدارة|ادارة|أولويات|اولويات)/i.test(q)) return "time";
    if (/(ثقة|تحفيز|إرادة|ارادة|عادات|هدف|طموح|ملل|كسل)/i.test(q)) return "self";
    return "general";
  }

  const LABEL = {
    prayer: "الصلاة والانتظام فيها",
    work: "الخدمة والرزق",
    money: "الفلوس والميزانية",
    family: "العلاقات والعائلة",
    study: "القراية والمراجعة",
    health: "الصحة والراحة النفسية",
    time: "تنظيم الوقت",
    self: "الثقة والتحفيز",
    general: "الموضوع اللي راك تحكي عليه",
  };

  const STEPS = {
    prayer: [
      "اختار فرض واحد فقط اليوم، وحدد وقتو قبل ما يبدا.",
      "حضّر بلاصة نظيفة ووضوء قبل الوقت بشوية، باش ما تلحقش.",
      "حط تذكير قبل الأذان بعشر دقائق، وخلّي التيليفون بعيد عليك.",
      "بعد كل صلاة سجّل علامة صغيرة؛ إذا فاتك فرض، رجع للّي بعده بلا لوم.",
      "بعد جمعة راجع واش تحسّن، وزيد فرض واحد غير كي تكون مرتاح.",
    ],
    work: [
      "اكتب المهارات اللي عندك والخدمات اللي تقدر تديرها في ورقة واحدة.",
      "حضّر سيرة قصيرة وواضحة، وخلي رقم الهاتف في أولها.",
      "قول لأصحابك وعايلتك باللي راك تحوس على خدمة؛ الشبكة تعطي نتائج.",
      "قدّم كل يوم لفرصة واحدة على الأقل، وسجّل وين قدّمت.",
      "بعد كل أسبوع راجع الردود وبدّل السيرة والطريقة.",
    ],
    money: [
      "اكتب كل ما يدخل وكل ما يخرج لمدة سبعة أيام.",
      "قسّم المصروف إلى ضروري وقابل للتأجيل.",
      "أجّل أي شراء غير ضروري 48 ساعة قبل ما تقرر.",
      "حدد مبلغ صغير للطوارئ، وخليه بعيد على المصروف اليومي.",
      "ابحث على دخل صغير إضافي يخدم مهارة عندك.",
    ],
    family: [
      "اختار وقت هادي، بلا تلفون وبلا مقاطعة.",
      "احكي على إحساسك بكلمات هادية، بلا اتهام للطرف الآخر.",
      "اسمع الطرف الآخر حتى يكمل، ورد بعدها.",
      "اتفقو على حل صغير واحد تقدر تديروه هذا الأسبوع.",
      "راجعو النتيجة بعد أيام، وبدّلو اللي ما خدمش.",
    ],
    study: [
      "قسّم الدرس إلى أجزاء صغيرة، وابدأ بأسهل جزء.",
      "خدم 25 دقيقة بتركيز، وبعدها ارتاح 5 دقائق.",
      "حل تمرين واحد بعد كل جزء، ماشي غير تقرا.",
      "راجع اللي حفظتو قبل النوم وفي الصباح.",
      "خلّي المراجعة كل يوم شوية، ماشي كامل في ليلة الامتحان.",
    ],
    health: [
      "خذ نفس عميق وبطيء، وطلق الهاتف شوية.",
      "نظّم النوم: وقت ثابت للنوم ووقت ثابت للنهوض.",
      "شرب الماء وكول حاجة خفيفة قبل ما تفكر في حل كبير.",
      "إذا الألم أو القلق مستمر، شوف طبيب أو مختص بلا ما تأجل.",
      "اختار خطوة صغيرة واحدة تقدر تديرها اليوم.",
    ],
    time: [
      "اكتب ثلاث أولويات فقط للنهار، ماشي عشرة.",
      "حدد لكل أولوية وقت محدد في التيليفون.",
      "قول لا للمهام اللي ما تخصكش، ولا أجلها.",
      "خلي وقت للراحة والصلاة بلا ما تحسبها وقت ضايع.",
      "راجع النهار بالليل، وبدّل الخطة للغد.",
    ],
    self: [
      "اختار هدف واحد صغير تقدر تكمله في أسبوع.",
      "قسّمو إلى خطوات صغيرة، وابدأ بأسهل خطوة.",
      "كافئ روحك بعد كل خطوة، ولو كانت صغيرة.",
      "سجّل التقدم في ورقة أو في التيليفون.",
      "ما تقارنش روحك بالآخرين؛ قارن روحك بنفسك البارح.",
    ],
    general: [
      "وصف لي بالضبط واش صار، ومنين بدا الموضوع.",
      "اختار أصغر جزء تقدر تتحكم فيه اليوم.",
      "دير خطوة واحدة صغيرة بلا ما تحمّل روحك كامل.",
      "بعدها شوف واش تبدّل، وكمّل من هناك.",
      "إذا حبست، قولي وين بالضبط ونقسمو أكثر.",
    ],
  };

  function buildPositive(question, language) {
    const q = String(question || "").trim();
    const topic = detectTopic(q);
    const label = LABEL[topic];
    const key = q.toLowerCase().replace(/\s+/g, " ").trim();
    const repeated = seen.has(key);
    seen.set(key, (seen.get(key) || 0) + 1);
    const intro = repeated
      ? `نكملو من وين وقفنا في ${label}. هذي المرة نركزو على خطوة جديدة.`
      : `سمعتك مزيان: راك تحكي على ${label}. هذا موضوع يهمك، ونقادرو نحلوه بهدوء.`;
    const steps = STEPS[topic].map((step, index) => `${index + 1}) ${step}`).join("\n");
    const close = topic === "prayer"
      ? "الصلاة راحة، ماشي ضغط. خطوة صغيرة كل يوم خير من نية كبيرة ما تكملش."
      : topic === "work"
        ? "كل محاولة تقرّبك من الفرصة. ما توقفش بعد أول رفض."
        : topic === "money"
          ? "التحكم في المصروف يبدا بمعلومة واضحة، ماشي بالحرمان."
          : topic === "family"
            ? "الكلمة الهادية تفتح باب، والصبر يخلي الحل يدوم."
            : topic === "study"
              ? "المراجعة المنتظمة أقوى من ليلة واحدة طويلة."
              : topic === "health"
                ? "راحتك مهمة، والخطوة الصغيرة اليوم خير من انتظار يوم كامل."
                : topic === "time"
                  ? "الوقت يتنظم بالقرارات الصغيرة، ماشي بالضغط."
                  : topic === "self"
                    ? "الثقة تتبنى بالخطوات، ماشي بالكلام."
                    : "راك ما راكش وحدك، وكل خطوة صغيرة تحسب.";
    return `${intro}\n${steps}\n${close}`;
  }

  function parseBody(init) {
    try {
      if (!init || !init.body) return {};
      if (typeof init.body === "string") return JSON.parse(init.body);
      return {};
    } catch (_error) {
      return {};
    }
  }

  const nativeFetch = window.fetch ? window.fetch.bind(window) : null;
  if (nativeFetch) {
    window.fetch = async (input, init) => {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      if (/\/api\/time-organizer\/ask(?:\?|$)/.test(url)) {
        const body = parseBody(init);
        if (String(body.mode || "").toLowerCase() === "positive") {
          const question = String(body.question || "");
          const language = String(body.language || "ar");
          const reply = buildPositive(question, language);
          return new Response(JSON.stringify({
            reply,
            detectedLanguage: language,
            refused: false,
            language,
            background: null,
          }), { status: 200, headers: { "content-type": "application/json" } });
        }
      }
      if (/\/api\/assistant\/speech(?:\?|$)/.test(url)) {
        return new Response("", { status: 404 });
      }
      return nativeFetch(input, init);
    };
  }

  function positiveMode() {
    const button = document.querySelector('[data-testid="button-ai-mode-positive"]');
    return !!button && String(button.className || "").includes("bg-[#FF6B00]");
  }

  function makeCard(question, answer, language) {
    const card = document.createElement("article");
    card.className = "rounded-xl border border-white/15 bg-white/10 p-4";
    card.setAttribute("data-kh-positive-card", "1");
    const head = document.createElement("div");
    head.className = "flex flex-wrap items-center justify-between gap-2";
    const badge = document.createElement("span");
    badge.className = "rounded-full bg-[#FF6B00]/20 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FDBA74]";
    badge.textContent = `حل إيجابي · ${String(language || "ar").toUpperCase()}`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#FF6B00] px-3 py-1 text-xs font-extrabold text-white hover:bg-[#EA580C]";
    button.setAttribute("data-kh-positive-speak", "1");
    button.textContent = "اسمع بالصوت المجاني";
    head.append(badge, button);
    const q = document.createElement("p");
    q.className = "mt-2 text-xs font-bold text-[#CBD5E1]";
    q.dir = "auto";
    q.textContent = String(question || "");
    const a = document.createElement("p");
    a.className = "mt-2 whitespace-pre-line text-sm leading-7 text-white";
    a.dir = "auto";
    a.setAttribute("data-kh-positive-answer", "1");
    a.textContent = String(answer || "");
    card.append(head, q, a);
    return card;
  }

  function setInput(input, value) {
    try {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      setter.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    } catch (_error) {
      input.value = value;
    }
  }

  function answerPositive() {
    const input = document.querySelector('[data-testid="input-ai-question"]');
    if (!input) return;
    const question = String(input.value || "").trim();
    if (question.length < 2) return;
    const language = document.documentElement.lang || "ar";
    const answer = buildPositive(question, language);
    speakMale(answer, language);
    let list = document.querySelector('[data-testid="list-ai-replies"]');
    if (!list) {
      list = document.createElement("div");
      list.className = "mt-5 space-y-3";
      list.setAttribute("data-testid", "list-ai-replies");
      const panel = document.querySelector('[data-testid="panel-ai-helper-main"]');
      const form = panel && panel.querySelector("form");
      if (form && form.parentNode) form.parentNode.insertBefore(list, form.nextSibling);
      else if (panel) panel.append(list);
      else return;
    }
    list.prepend(makeCard(question, answer, language));
    setInput(input, "");
  }

  document.addEventListener("click", (event) => {
    const speak = event.target.closest && event.target.closest("[data-kh-positive-speak]");
    if (speak) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const card = speak.closest("[data-kh-positive-card]");
      const answer = card && card.querySelector("[data-kh-positive-answer]");
      if (answer) {
        const playing = speak.getAttribute("data-playing") === "1";
        if (playing) {
          try { window.speechSynthesis?.cancel(); } catch (_error) { /* ignore */ }
          speak.removeAttribute("data-playing");
          speak.textContent = "اسمع بالصوت المجاني";
        } else {
          speakMale(answer.textContent || "", document.documentElement.lang || "ar");
          speak.setAttribute("data-playing", "1");
          speak.textContent = "أوقف الصوت";
        }
      }
      return;
    }
    const submit = event.target.closest && event.target.closest('[data-testid="button-ai-submit"]');
    if (submit && positiveMode()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      answerPositive();
    }
  }, true);

  document.addEventListener("submit", (event) => {
    if (!positiveMode()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    answerPositive();
  }, true);

  loadVoices();
})();
