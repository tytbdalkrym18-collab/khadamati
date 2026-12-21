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
      try {
        window.__khNativeSpeaking = true;
        const native = window.__khNativeSpeak || synth.speak.bind(synth);
        native(utterance);
      } catch (_error) { /* ignore */ }
      finally { window.__khNativeSpeaking = false; }
    }
    return list.length > 0;
  }

  window.__khSpeakMale = speakMale;
  window.__khPickMale = pickMale;

  const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  let sharedAudio = null;
  let audioUnlocked = false;

  const AR_ONES = ["صفر", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
  const AR_TEENS = ["عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
  const AR_TENS = ["", "عشرة", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
  const AR_HUNDREDS = ["", "مئة", "مئتان", "ثلاث مئة", "أربع مئة", "خمس مئة", "ست مئة", "سبع مئة", "ثماني مئة", "تسع مئة"];

  function arabicNumber(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return String(value);
    if (n < 10) return AR_ONES[n];
    if (n < 20) return AR_TEENS[n - 10];
    if (n < 100) {
      const rest = n % 10;
      return AR_TENS[Math.floor(n / 10)] + (rest ? " و" + AR_ONES[rest] : "");
    }
    if (n < 1000) {
      const rest = n % 100;
      return AR_HUNDREDS[Math.floor(n / 100)] + (rest ? " و" + arabicNumber(rest) : "");
    }
    if (n < 10000) {
      const thousands = Math.floor(n / 1000);
      const rest = n % 1000;
      const head = thousands === 1 ? "ألف" : thousands === 2 ? "ألفان" : AR_ONES[thousands] + " آلاف";
      return head + (rest ? " و" + arabicNumber(rest) : "");
    }
    return String(value).split("").map((digit) => AR_ONES[Number(digit)] || "").join(" ");
  }

  function numbersToWords(value) {
    return String(value).replace(/\d+/g, (match) => {
      if (match.length > 4 || (match.length > 1 && match[0] === "0")) {
        return match.split("").map((digit) => AR_ONES[Number(digit)] || "").join(" ");
      }
      return arabicNumber(Number(match));
    });
  }

  function cleanSpeech(value) {
    return numbersToWords(String(value || ""))
      .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, " ")
      .replace(/[«»*_`#<>&]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getAudio() {
    if (!sharedAudio) {
      sharedAudio = new Audio();
      sharedAudio.preload = "auto";
      sharedAudio.setAttribute("playsinline", "");
    }
    return sharedAudio;
  }

  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try {
      const audio = getAudio();
      audio.muted = true;
      audio.src = SILENT_WAV;
      const playing = audio.play();
      if (playing && typeof playing.then === "function") {
        playing.then(() => {
          try { audio.pause(); audio.currentTime = 0; audio.removeAttribute("src"); audio.muted = false; } catch (_error) { /* ignore */ }
        }).catch(() => { audio.muted = false; });
      }
    } catch (_error) {
      audioUnlocked = false;
    }
  }

  async function speakEdge(text, language) {
    const clean = cleanSpeech(text);
    if (!clean) return false;
    unlockAudio();
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean, language: speechLang(language) }),
      });
      if (!response.ok) throw new Error("TTS HTTP " + response.status);
      const blob = await response.blob();
      if (!blob.size) throw new Error("TTS empty");
      const audio = getAudio();
      const url = URL.createObjectURL(blob);
      audio.pause();
      audio.muted = false;
      audio.src = url;
      audio.load();
      await audio.play();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return true;
    } catch (_error) {
      return speakMale(clean, language);
    }
  }

  window.__khSpeakEdge = speakEdge;
  document.addEventListener("pointerdown", unlockAudio, { capture: true, passive: true });

  /* Force male settings for every voice in the app, including legacy callers. */
  try {
    const synth = window.speechSynthesis;
    if (synth && !synth.__khMaleWrapped) {
      const nativeSpeak = synth.speak.bind(synth);
      window.__khNativeSpeak = nativeSpeak;
      synth.speak = (utterance) => {
        if (window.__khNativeSpeaking) return nativeSpeak(utterance);
        const text = utterance && utterance.text ? String(utterance.text) : "";
        if (text.trim()) {
          speakEdge(text, utterance.lang);
          return;
        }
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

  const SPEECH_LABEL = {
    prayer: "الصلاةِ والانتظامِ فيها",
    work: "العملِ والرزقِ",
    money: "المالِ والميزانيةِ",
    family: "العلاقاتِ والعائلةِ",
    study: "الدراسةِ والمراجعةِ",
    health: "الصحةِ والراحةِ النفسيةِ",
    time: "تنظيمِ الوقتِ",
    self: "الثقةِ والتحفيزِ",
    general: "الموضوعِ الذي تتحدثُ عنه",
  };

  const SPEECH_STEPS = {
    prayer: [
      "الصلاةُ راحةٌ للقلبِ.",
      "ابدأْ بفرضٍ واحدٍ فقط في اليومِ.",
      "حدِّدْ وقتَ الصلاةِ قبلَ أن يبدأَ.",
      "تَوضَّأْ في مكانٍ نظيفٍ قبلَ الوقتِ.",
      "ضعْ تذكيراً قبلَ الأَذانِ بعشرِ دقائقَ.",
      "استحضِرِ النيةَ في قلبِكَ، ثم صلِّ الفرضَ في وقتِهِ.",
      "بعدَ الصلاةِ سجِّلْ علامةً صغيرةً.",
      "إذا فاتَكَ فرضٌ، فارجعْ إلى الفرضِ الذي بعدَهُ بلا لومٍ.",
      "راجعْ نفسَكَ بعدَ أسبوعٍ، وزِدْ فرضاً واحداً إذا كنتَ مرتاحاً.",
    ],
    work: [
      "اكتبْ مهاراتِكَ والخدماتِ التي تُتقنُها في ورقةٍ واحدةٍ.",
      "جهِّزْ سيرةً قصيرةً وواضحةً، وضعْ رقمَ الهاتفِ في أولِها.",
      "أخبرْ أصدقاءَكَ وعائلتَكَ أنَّكَ تبحثُ عن عملٍ.",
      "تقدَّمْ كلَّ يومٍ لفرصةٍ واحدةٍ على الأقلِّ، وسجِّلْ أينَ تقدَّمْتَ.",
      "راجعْ الردودَ بعدَ أسبوعٍ، وحدِّثْ سيرتَكَ وطريقةَ تقديمِكَ.",
    ],
    money: [
      "اكتبْ كلَّ ما يدخلُ وكلَّ ما يخرجُ لمدةِ سبعةِ أيامٍ.",
      "قسِّمِ المصروفَ إلى ضروريٍّ وإلى ما يمكنُ تأجيلُهُ.",
      "أجِّلْ أيَّ شراءٍ غيرِ ضروريٍّ ثمانياً وأربعينَ ساعةً.",
      "حدِّدْ مبلغاً صغيراً للطوارئِ، واحفظْهُ بعيداً عن المصروفِ اليوميِّ.",
      "ابحثْ عن دخلٍ صغيرٍ إضافيٍّ يناسبُ مهارةً عندَكَ.",
    ],
    family: [
      "اختَرْ وقتاً هادئاً بلا هاتفٍ وبلا مقاطعةٍ.",
      "تحدَّثْ عن إحساسِكَ بكلماتٍ هادئةٍ، بلا اتهامٍ للطرفِ الآخرِ.",
      "استمعْ إلى الطرفِ الآخرِ حتى يُكملَ كلامَهُ.",
      "اتفقا على حلٍّ صغيرٍ واحدٍ يمكنُ تنفيذُهُ هذا الأسبوعَ.",
      "راجعا النتيجةَ بعدَ أيامٍ، وغيِّرا ما لم ينجحْ.",
    ],
    study: [
      "قسِّمِ الدرسَ إلى أجزاءٍ صغيرةٍ، وابدأْ بأسهلِ جزءٍ.",
      "ادرسْ خمساً وعشرينَ دقيقةً بتركيزٍ، ثم استرحْ خمسَ دقائقَ.",
      "حلَّ تمريناً واحداً بعدَ كلِّ جزءٍ، ولا تكتفِ بالقراءةِ.",
      "راجعْ ما حفظتَهُ قبلَ النومِ وفي الصباحِ.",
      "اجعلِ المراجعةَ يوميةً قصيرةً، لا ليلةً واحدةً طويلةً.",
    ],
    health: [
      "خُذْ نفساً عميقاً وبطيئاً، وابتعدْ عن الهاتفِ قليلاً.",
      "نظِّمْ نومَكَ: وقتٌ ثابتٌ للنومِ ووقتٌ ثابتٌ للاستيقاظِ.",
      "اشربِ الماءَ وتناولْ شيئاً خفيفاً قبلَ التفكيرِ في حلٍّ كبيرٍ.",
      "إذا استمرَّ الألمُ أو القلقُ، فاستشرْ طبيباً أو مختصاً.",
      "اختَرْ خطوةً صغيرةً واحدةً يمكنُكَ تنفيذُها اليومَ.",
    ],
    time: [
      "اكتبْ ثلاثَ أولوياتٍ فقط لليومِ.",
      "حدِّدْ لكلِّ أولويةٍ وقتاً واضحاً في الهاتفِ.",
      "قلْ لا للمهامِّ التي لا تخصُّكَ، أو أجِّلْها.",
      "اتركْ وقتاً للراحةِ والصلاةِ، ولا تحسبْهُ وقتاً ضائعاً.",
      "راجعْ يومَكَ ليلاً، وعدِّلْ خطةَ الغدِ.",
    ],
    self: [
      "اختَرْ هدفاً واحداً صغيراً يمكنُ إنجازُهُ في أسبوعٍ.",
      "قسِّمْهُ إلى خطواتٍ صغيرةٍ، وابدأْ بأسهلِ خطوةٍ.",
      "كافئْ نفسَكَ بعدَ كلِّ خطوةٍ، ولو كانت صغيرةً.",
      "سجِّلْ تقدمَكَ في ورقةٍ أو في الهاتفِ.",
      "لا تقارنْ نفسَكَ بالآخرينَ، قارنْ نفسَكَ بنفسِكَ أمسِ.",
    ],
    general: [
      "صِفْ لي بدقةٍ ما حدثَ، ومن أينَ بدأَ الموضوعُ.",
      "اختَرْ أصغرَ جزءٍ يمكنُكَ التحكمُ فيهِ اليومَ.",
      "نفِّذْ خطوةً واحدةً صغيرةً دونَ أن تحمِّلَ نفسَكَ كلَّ الشيءِ.",
      "لاحِظْ بعدَها ما تغيَّرَ، وأكملْ من هناكَ.",
      "إذا توقفتَ، أخبرني أينَ بالضبطِ لنقسِّمَ الخطوةَ أكثرَ.",
    ],
  };

  const SPEECH_CLOSE = {
    prayer: "الصلاةُ راحةٌ وليستْ ضغطاً. خطوةٌ صغيرةٌ كلَّ يومٍ أفضلُ من نيةٍ كبيرةٍ لا تكتملُ.",
    work: "كلُّ محاولةٍ تقرِّبُكَ من الفرصةِ. لا تتوقفْ بعدَ أولِ رفضٍ.",
    money: "التحكمُ في المصروفِ يبدأُ بمعلومةٍ واضحةٍ، لا بالحرمانِ.",
    family: "الكلمةُ الهادئةُ تفتحُ باباً، والصبرُ يجعلُ الحلَّ يدومُ.",
    study: "المراجعةُ المنتظمةُ أقوى من ليلةٍ واحدةٍ طويلةٍ.",
    health: "راحتُكَ مهمةٌ، والخطوةُ الصغيرةُ اليومَ خيرٌ من الانتظارِ.",
    time: "الوقتُ ينتظمُ بقراراتٍ صغيرةٍ، لا بالضغطِ.",
    self: "الثقةُ تُبنى بالخطواتِ، لا بالكلامِ.",
    general: "أنتَ لستَ وحدَكَ، وكلُّ خطوةٍ صغيرةٍ تُحسبُ.",
  };

  function buildSpeech(topic, repeated) {
    const intro = repeated
      ? `نُكملُ من حيثُ توقفنا في ${SPEECH_LABEL[topic]}. هذه المرةَ نركزُ على خطوةٍ جديدةٍ.`
      : `سمعتُ سؤالَكَ عن ${SPEECH_LABEL[topic]}. هذا موضوعٌ مهمٌّ، وسنحلُّهُ خطوةً بخطوةٍ.`;
    return [intro, ...SPEECH_STEPS[topic], SPEECH_CLOSE[topic]].join(" ");
  }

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
    return {
      display: `${intro}\n${steps}\n${close}`,
      speech: buildSpeech(topic, repeated),
    };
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
          const result = buildPositive(question, language);
          return new Response(JSON.stringify({
            reply: result.display,
            speech: result.speech,
            detectedLanguage: language,
            refused: false,
            language,
            background: null,
          }), { status: 200, headers: { "content-type": "application/json" } });
        }
      }
      return nativeFetch(input, init);
    };
  }

  function positiveMode() {
    const button = document.querySelector('[data-testid="button-ai-mode-positive"]');
    return !!button && String(button.className || "").includes("bg-[#FF6B00]");
  }

  function makeCard(question, answer, speech, language) {
    const card = document.createElement("article");
    card.className = "rounded-xl border border-white/15 bg-white/10 p-4";
    card.setAttribute("data-kh-positive-card", "1");
    card.setAttribute("data-kh-speech", String(speech || ""));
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

  function stopEdge() {
    if (sharedAudio) {
      try { sharedAudio.pause(); sharedAudio.currentTime = 0; } catch (_error) { /* ignore */ }
    }
    try { window.speechSynthesis?.cancel(); } catch (_error) { /* ignore */ }
  }

  function answerPositive() {
    const input = document.querySelector('[data-testid="input-ai-question"]');
    if (!input) return;
    const question = String(input.value || "").trim();
    if (question.length < 2) return;
    const language = document.documentElement.lang || "ar";
    const result = buildPositive(question, language);
    speakEdge(result.speech, language);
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
    list.prepend(makeCard(question, result.display, result.speech, language));
    setInput(input, "");
  }

  document.addEventListener("click", (event) => {
    const speak = event.target.closest && event.target.closest("[data-kh-positive-speak]");
    if (speak) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const card = speak.closest("[data-kh-positive-card]");
      if (card) {
        const playing = speak.getAttribute("data-playing") === "1";
        if (playing) {
          stopEdge();
          speak.removeAttribute("data-playing");
          speak.textContent = "اسمع بالصوت المجاني";
        } else {
          speakEdge(card.getAttribute("data-kh-speech") || "", document.documentElement.lang || "ar");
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
