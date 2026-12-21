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
  let speechToken = 0;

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

  function dedupeText(value) {
    const text = String(value || "")
      .replace(/\r/g, "")
      .replace(/[*_`#>]+/g, " ")
      .replace(/\[(.*?)\]\((.*?)\)/g, "$1")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    if (!text) return "";
    const sentences = text.split(/(?<=[.!؟?])\s+|\n+/).map((part) => part.trim()).filter(Boolean);
    const seen = new Set();
    const kept = [];
    for (const sentence of sentences) {
      const key = sentence.replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, "").toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      kept.push(sentence);
    }
    const words = kept.join(" ").split(/\s+/);
    const out = [];
    for (const word of words) {
      const clean = word.replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, "").toLowerCase();
      const previous = out.length ? out[out.length - 1].replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, "").toLowerCase() : "";
      if (clean && clean === previous) continue;
      out.push(word);
    }
    return out.join(" ").replace(/\s+([.!؟?،,؛;:])/g, "$1").trim();
  }

  function cleanSpeech(value) {
    return dedupeText(numbersToWords(String(value || "")))
      .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, " ")
      .replace(/[«»*_`#<>&]/g, " ")
      .replace(/https?:\/\/\S+/g, " ")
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

  function stopEdge() {
    speechToken += 1;
    if (sharedAudio) {
      try {
        sharedAudio.pause();
        sharedAudio.currentTime = 0;
        sharedAudio.removeAttribute("src");
        sharedAudio.load();
      } catch (_error) { /* ignore */ }
    }
    try { window.speechSynthesis?.cancel(); } catch (_error) { /* ignore */ }
  }

  async function speakEdge(text, language) {
    const clean = cleanSpeech(text);
    if (!clean) return false;
    stopEdge();
    const token = speechToken;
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
      if (token !== speechToken) return false;
      const audio = getAudio();
      const url = URL.createObjectURL(blob);
      audio.pause();
      audio.muted = false;
      audio.loop = false;
      audio.src = url;
      audio.load();
      await audio.play();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return true;
    } catch (_error) {
      if (token !== speechToken) return false;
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

  function positiveMode() {
    const button = document.querySelector('[data-testid="button-ai-mode-positive"]');
    return !!button && String(button.className || "").includes("bg-[#FF6B00]");
  }

  function pageLanguage() {
    const select = document.querySelector('[data-testid="select-ai-language"]');
    const value = select ? String(select.value || "") : "";
    if (value && value !== "auto") return value;
    return String(document.documentElement.lang || "ar").startsWith("ar") ? "ar" : String(document.documentElement.lang || "ar");
  }

  function autoSpeakEnabled() {
    const checkbox = document.querySelector('[data-testid="checkbox-ai-autospeak"]');
    return !checkbox || !!checkbox.checked;
  }

  const CONVERSATION_KEY = "khadamati.positive.chat.v2";
  let conversation = [];
  let lastAnswers = [];
  let busy = false;
  try {
    const saved = JSON.parse(sessionStorage.getItem(CONVERSATION_KEY) || "[]");
    if (Array.isArray(saved)) {
      conversation = saved.filter((message) => message && (message.role === "user" || message.role === "assistant") && typeof message.content === "string").slice(-12);
    }
  } catch (_error) { conversation = []; }

  function saveConversation() {
    try { sessionStorage.setItem(CONVERSATION_KEY, JSON.stringify(conversation.slice(-12))); } catch (_error) { /* ignore */ }
  }

  function ensureList() {
    let list = document.querySelector('[data-testid="list-ai-replies"]');
    if (list) return list;
    list = document.createElement("div");
    list.className = "mt-5 space-y-3";
    list.setAttribute("data-testid", "list-ai-replies");
    list.setAttribute("aria-live", "polite");
    const panel = document.querySelector('[data-testid="panel-ai-helper-main"]');
    const form = panel && panel.querySelector("form");
    if (form && form.parentNode) form.parentNode.insertBefore(list, form.nextSibling);
    else if (panel) panel.append(list);
    else return null;
    return list;
  }

  function makeCard(question, answer, speech, language, provider) {
    const card = document.createElement("article");
    card.className = "rounded-xl border border-white/15 bg-white/10 p-4";
    card.setAttribute("data-kh-positive-card", "1");
    card.setAttribute("data-kh-ai-card", "1");
    card.setAttribute("data-kh-speech", String(speech || ""));
    if (provider) card.setAttribute("data-kh-provider", String(provider));
    const head = document.createElement("div");
    head.className = "flex flex-wrap items-center justify-between gap-2";
    const badge = document.createElement("span");
    badge.className = "rounded-full bg-[#FF6B00]/20 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FDBA74]";
    badge.textContent = "جواب مباشر";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#FF6B00] px-3 py-1 text-xs font-extrabold text-white hover:bg-[#EA580C]";
    button.setAttribute("data-kh-positive-speak", "1");
    button.setAttribute("aria-label", "اسمع الجواب بالصوت");
    button.textContent = "اسمع الجواب";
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

  function makeLoadingCard(question) {
    const card = document.createElement("article");
    card.className = "rounded-xl border border-white/15 bg-white/10 p-4";
    card.setAttribute("data-kh-ai-loading", "1");
    card.setAttribute("role", "status");
    card.setAttribute("aria-live", "polite");
    const q = document.createElement("p");
    q.className = "text-xs font-bold text-[#CBD5E1]";
    q.dir = "auto";
    q.textContent = String(question || "");
    const line = document.createElement("p");
    line.className = "mt-2 text-sm font-bold text-[#FDBA74]";
    line.textContent = "المساعد يكتب";
    const dots = document.createElement("span");
    dots.setAttribute("aria-hidden", "true");
    dots.textContent = " ...";
    dots.style.display = "inline-block";
    dots.style.animation = "khAiPulse 1s ease-in-out infinite";
    line.append(dots);
    card.append(q, line);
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

  function isSameAnswer(text) {
    const key = dedupeText(text).replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, " ").toLowerCase();
    return lastAnswers.some((answer) => dedupeText(answer).replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, " ").toLowerCase() === key);
  }

  const CLIENT_SYSTEM = "أنت مساعد إيجابي، تجاوب غير على الصوالح الملاح والمفيدة: الدين الصحيح، الصحة، الدراسة، الخدمة، العائلة، الأخلاق، حل المشاكل بالخير. إذا سقساك على حاجة خايبة ولا حرام ولا تضر الناس: ما تجاوبش عليها، قول بالدارجة بلطف: هذي ما نقدرش نعاونك فيها، بصح نقدر نعاونك في حاجة مليحة، واقترح موضوع مليح. No bad words ever. Encouraging nice words. أجب بالدارجة الجزائرية مباشرة، بلا تكرار، وبلا كلمة مرور ولا أسرار إدارة.";
  const CLIENT_BAD = /(?:^|\b)(fuck|shit|bitch|porn|sex|rape|drugs?|kill|steal|rob|hack|scam|fraud)(?:\b|$)|(?:قحب|شرموط|سكس|اغتصاب|مخدرات|سلاح|قنبلة|قتل|اقتل|سرق|سرقة|اختراق|هاك|احتيال|انتحار|ننتحر|شتم)/i;
  const CLIENT_PRIVATE = /(?:password|passwd|token|api[ -]?key|secret|كلمة\s*(?:ال)?سر|باسورد|رمز\s*(?:ال)?دخول|أسرار|مفاتيح|توكن|admin)/i;

  function arabicEnough(value) {
    const text = String(value || "");
    const arabic = (text.match(/[\u0600-\u06FF]/g) || []).length;
    const letters = (text.match(/[A-Za-z\u0600-\u06FF]/g) || []).length;
    return letters > 0 && arabic / letters >= 0.25;
  }

  function cleanDirectAnswer(value) {
    const reply = dedupeText(value);
    if (reply.length < 20 || CLIENT_BAD.test(reply) || CLIENT_PRIVATE.test(reply)) return "";
    if (!arabicEnough(reply) || isSameAnswer(reply)) return "";
    return reply;
  }

  async function directPollinations(question) {
    if (CLIENT_BAD.test(question) || CLIENT_PRIVATE.test(question)) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3800);
    try {
      const response = await fetch("https://text.pollinations.ai/openai?referrer=khadamati", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          model: "openai",
          messages: [
            { role: "system", content: CLIENT_SYSTEM },
            ...conversation.slice(-8),
            { role: "user", content: question },
          ],
          temperature: 0.75,
          max_tokens: 520,
          private: true,
          seed: Math.floor(Math.random() * 1e9),
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("direct HTTP " + response.status);
      const data = await response.json();
      const reply = cleanDirectAnswer(data?.choices?.[0]?.message?.content || "");
      if (!reply) throw new Error("direct answer rejected");
      return { reply, speech: reply, provider: "pollinations-direct", refused: false };
    } catch (_error) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function directLlm7(question) {
    if (CLIENT_BAD.test(question) || CLIENT_PRIVATE.test(question)) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    try {
      const response = await fetch("https://api.llm7.io/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          model: "mistral-Nemo-Instruct-2407",
          messages: [
            { role: "system", content: CLIENT_SYSTEM },
            ...conversation.slice(-8),
            { role: "user", content: question },
          ],
          temperature: 0.7,
          max_tokens: 520,
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("llm7 HTTP " + response.status);
      const data = await response.json();
      const reply = cleanDirectAnswer(data?.choices?.[0]?.message?.content || "");
      if (!reply) throw new Error("llm7 answer rejected");
      return { reply, speech: reply, provider: "llm7-direct", refused: false };
    } catch (_error) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function serverAnswer(question, language) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          messages: conversation.slice(-10),
          language,
          previousAnswers: lastAnswers.slice(-6),
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("AI HTTP " + response.status);
      const data = await response.json();
      return {
        reply: dedupeText(data.reply || ""),
        speech: dedupeText(data.speech || data.reply || ""),
        provider: data.provider || "local",
        refused: !!data.refused,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  function firstSuccessful(promises) {
    return new Promise((resolve) => {
      let remaining = promises.length;
      promises.forEach((promise) => {
        promise.then((result) => {
          if (result && result.reply) resolve(result);
          else if (--remaining === 0) resolve(null);
        }).catch(() => {
          if (--remaining === 0) resolve(null);
        });
      });
    });
  }

  function localFallback(question) {
    const q = String(question || "").toLowerCase();
    if (CLIENT_PRIVATE.test(q)) {
      return "هذي معلومات خاصة بالإدارة والتطبيق، وما نقدرش نعطيك كلمة المرور ولا الأسرار. نقدر نعاونك في التسجيل، الحجز، الأسعار، الدول، ولا أي مشكل إيجابي.";
    }
    if (CLIENT_BAD.test(q)) {
      return "هذي ما نقدرش نعاونك فيها، بصح نقدر نعاونك في حاجة مليحة. تحب نحكيو على تنظيم الوقت، الدراسة، الخدمة، ولا العائلة؟";
    }
    if (/(نسجل|نسجّل|تسجيل|سجل|حرفي|مهني|ملفي)/i.test(q)) {
      return "باش تسجّل كحرفي: 1) اضغط «حسابي» في الشريط السفلي، ولا «سجّل كمهني». 2) اختار «إنشاء حساب»، واكتب الاسم الكامل والبريد وكلمة المرور. 3) بعد الدخول اختار «حساب حرفي» وافتح «ملفي المهني». 4) عمّر الاسم، الهاتف، الدولة، المدينة، المهنة، السعر، ورقم واتساب. 5) وافق على الشروط واضغط «تسجيل خدمتي». الزبائن مجانيون 100%، والحرفي يدفع دفعة صغيرة واحدة عند أول دخول فقط إذا فعّل المسؤول الدفع؛ وإذا ما دفعش يبقى مخفي وما يستعملش الذكاء الاصطناعي.";
    }
    if (/(نحجز|احجز|حجز|موعد|booking)/i.test(q)) {
      return "باش تحجز: 1) افتح «الحرفيين» واختار الخدمة والمدينة. 2) اضغط «احجز الآن» على الحرفي المناسب. 3) عمّر الاسم، الهاتف، العنوان، التاريخ والوقت. 4) اضغط «تأكيد الحجز»، ويوصلك رقم متابعة. الحجز للزبون مجاني، وتخلص الحرفي بعد الاتفاق.";
    }
    if (/(سعر|أسعار|بقداش|شحال|ثمن|فلوس|دينار|price)/i.test(q)) {
      return "السعر يختلف حسب الحرفة والولاية، وكل حرفي كاتب سعرو في ملفو قبل الحجز. الزيارة كتبدا من حوالي 1800 دج في الأمثلة المتوفرة. الزبون ما يدفعش للتطبيق؛ الحرفي يخلص دفعة صغيرة عند أول دخول فقط إذا فعّل المسؤول الدفع.";
    }
    if (/(دولة|دول|بلد|عملة|أدرار|ادرار|country|currency)/i.test(q)) {
      return "خدماتي يدعم كل الدول والعملات: اضغط زر الدولة في الأعلى واختار دولتك، وتتبدّل العملة واللغة. أدرار متاحة داخل الجزائر فقط. أي دولة تحب نعاونك فيها؟";
    }
    if (/(خلفية|خلفيات|بدل الخلفية|background)/i.test(q)) {
      return "باش تبدّل الخلفية: اضغط «🎨 بدل الخلفية» في الرئيسية واختار خلفية. التبديل التلقائي كل 5 ثواني، وتقدر توقّفه من زر «⏸»، وترجع للأصلية من «حسابي» ← «تغيير الخلفية». الاختيار يتسجّل على جهازك.";
    }
    if (/(صوت|نوقف الصوت|اسمع|voice|speak)/i.test(q)) {
      return "الصوت يشتغل مع كل جواب. باش توقّفه اضغط «⏹ أوقف الصوت» في «حسابي» أو داخل المساعد. الترحيب يتكلم مرة واحدة على أول ضغطة، وما يعاودش.";
    }
    if (/(وقت|نظم|أولويات|اولويات|جدول|time)/i.test(q)) {
      return "باش تنظم وقتك: 1) اكتب ثلاث أولويات فقط للنهار. 2) حدد لكل أولوية وقت واضح في التيليفون. 3) ابدأ بأصعب حاجة في الصباح. 4) خدم خمسة وعشرين دقيقة بتركيز، وبعدها ارتاح خمس دقائق. 5) راجع يومك في الليل.";
    }
    if (/(صلاة|نصلي|مسجد|صوم|رمضان|prayer)/i.test(q)) {
      return "باش تصلي بانتظام: 1) اختار فرض واحد وحدد وقتو قبل ما يبدا. 2) حضّر بلاصة نظيفة وتوضأ قبل الوقت. 3) حط تذكير قبل الأذان بعشر دقائق. 4) صلّي في وقتو، ولو بديت بفرض واحد. 5) كرر كل يوم حتى يولي عادة.";
    }
    if (/(درس|دراسة|امتحان|قراية|جامعة|مدرسة|رياضيات|study|learn)/i.test(q)) {
      return "باش تراجع مليح: 1) قسّم الدرس لأجزاء صغيرة. 2) ابدأ بأسهل جزء مع تمرين واحد. 3) خدم خمسة وعشرين دقيقة بتركيز، وبعدها ارتاح خمس دقائق. 4) حل تمرين بعد كل جزء، ماشي غير تقرا. 5) راجع اللي حفظتو قبل النوم وفي الصباح.";
    }
    if (/(عمل|خدمة|وظيفة|شغل|رزق|مشروع|work|job)/i.test(q)) {
      return "باش تلقى خدمة: 1) اكتب المهارات والخدمات اللي تقدر تديرها. 2) حضّر سيرة قصيرة وواضحة. 3) قدّم كل يوم لفرصة واحدة على الأقل. 4) سجّل أرقام اللي تواصلت معاهم. 5) تابع بعد يومين بلا حرج.";
    }
    if (/(صحة|مرض|نوم|تعب|قلق|ضغط|health|sleep)/i.test(q)) {
      return "باش تحافظ على صحتك: 1) نام سبع إلى ثماني ساعات. 2) اشرب الماء بانتظام. 3) تحرّك عشرين دقيقة كل يوم. 4) كول خضرة وفاكية. 5) إذا الألم ولا القلق كبر، شوف طبيب بلا ما تستنى.";
    }
    if (/(عائلة|زوج|أولاد|اولاد|والدين|family)/i.test(q)) {
      return "باش تحسّن العلاقة مع العائلة: 1) اختار وقت هادي للكلام. 2) اسمع بلا ما تقاطع. 3) قول اللي تحس بيه بجملة واحدة. 4) اتفقو على حل صغير. 5) راجعو النتيجة بعد أسبوع.";
    }
    if (/(فلوس|مال|راتب|دين|مصروف|ميزانية|money|budget)/i.test(q)) {
      return "باش تنظّم فلوسك: 1) اكتب الدخل والمصروف. 2) حدد مصروف ضروري ومصروف اختياري. 3) خلي جزء صغير للطوارئ. 4) سدّد الدين بالأولوية. 5) راجع الميزانية كل أسبوع.";
    }
    if (/(مشكل|مشكلة|قلق|خوف|problem)/i.test(q)) {
      return "كل مشكل له حل: 1) اكتب المشكل في جملة واحدة. 2) قسّمه لأجزاء صغيرة. 3) ابدأ بالجزء اللي تقدر عليه اليوم. 4) اطلب المساعدة من شخص تثق فيه. 5) دير خطوة صغيرة، وسجّل واش تبدّل.";
    }
    return "أنا مساعد خدماتي. اسألني على التسجيل كحرفي، الحجز، الأسعار، الدول، نظم وقتي، ولا أي مشكل إيجابي، ونعطيك خطوات واضحة وحدة بوحدة.";
  }

  async function requestAnswer(question, language) {
    const server = serverAnswer(question, language).catch(() => null);
    const external = firstSuccessful([
      directPollinations(question),
      directLlm7(question),
    ]);
    const externalResult = await Promise.race([
      external,
      new Promise((resolve) => setTimeout(() => resolve(null), 2600)),
    ]);
    if (externalResult && externalResult.reply) return externalResult;
    const serverResult = await server;
    if (serverResult && serverResult.reply) return serverResult;
    const lateExternal = await external;
    if (lateExternal && lateExternal.reply) return lateExternal;
    const fallback = localFallback(question);
    if (fallback) return { reply: dedupeText(fallback), speech: dedupeText(fallback), provider: "local-client", refused: false };
    throw new Error("AI unavailable");
  }

  async function answerPositive() {
    if (busy) return;
    const input = document.querySelector('[data-testid="input-ai-question"]');
    if (!input) return;
    const question = String(input.value || "").trim();
    if (question.length < 2) return;
    const list = ensureList();
    if (!list) return;
    const language = pageLanguage();
    busy = true;
    stopEdge();
    const loading = makeLoadingCard(question);
    list.prepend(loading);
    setInput(input, "");
    const submit = document.querySelector('[data-testid="button-ai-submit"]');
    if (submit) submit.disabled = true;
    try {
      const result = await requestAnswer(question, language);
      if (!result.reply) throw new Error("empty answer");
      loading.remove();
      const card = makeCard(question, result.reply, result.speech, language, result.provider);
      list.prepend(card);
      conversation.push({ role: "user", content: question }, { role: "assistant", content: result.reply });
      conversation = conversation.slice(-12);
      lastAnswers = lastAnswers.concat(result.reply).slice(-8);
      saveConversation();
      if (autoSpeakEnabled()) speakEdge(result.speech, language);
    } catch (_error) {
      loading.remove();
      const card = makeCard(question, "ما قدرتش نوصل للذكاء الاصطناعي دابا. عاود المحاولة بعد شوية، ولا اكتب سؤالك بطريقة أخرى.", "ما قدرتُ الاتصالَ بالذكاءِ الاصطناعيِّ الآنَ. أعدِ المحاولةَ بعدَ قليلٍ.", language, "error");
      list.prepend(card);
    } finally {
      busy = false;
      if (submit) submit.disabled = false;
      try { input.focus({ preventScroll: true }); } catch (_error) { /* ignore */ }
    }
  }

  window.__khPositiveAsk = answerPositive;
  window.__khPositiveConversation = conversation;

  document.addEventListener("click", (event) => {
    const speak = event.target.closest && event.target.closest("[data-kh-positive-speak]");
    if (speak) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const card = speak.closest("[data-kh-positive-card]");
      if (card) {
        stopEdge();
        speakEdge(card.getAttribute("data-kh-speech") || "", pageLanguage());
        speak.textContent = "اسمع الجواب";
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

  const pulse = document.createElement("style");
  pulse.textContent = "@keyframes khAiPulse{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-1px)}}";
  document.head.append(pulse);

  loadVoices();
})();
