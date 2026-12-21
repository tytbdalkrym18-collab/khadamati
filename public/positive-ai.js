/* Khadamati: exact positive-problem answers + male speech on every voice. */
(() => {
  "use strict";

  // A new build must never show an old saved answer.
  const AI_VERSION = "2026-12-29-ai16";
  try {
    const versionKey = "khadamati.ai.version";
    if (localStorage.getItem(versionKey) !== AI_VERSION) {
      Object.keys(localStorage).forEach((key) => {
        if (/positive|ai-?answer|ai-?reply/i.test(key) && key !== "khadamati.aiBackgroundIndex") {
          localStorage.removeItem(key);
        }
      });
      localStorage.setItem(versionKey, AI_VERSION);
    }
    // Remove the old answer key even if the version marker already exists.
    localStorage.removeItem("khadamati.positive.chat.v2");
    sessionStorage.removeItem("khadamati.positive.chat.v2");
  } catch (_error) { /* storage unavailable */ }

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
    const list = chunks(text);
    if (!list.length) return false;
    const token = ++speechToken;
    try { synth.cancel(); } catch (_error) { /* ignore */ }
    let index = 0;
    const next = () => {
      if (token !== speechToken || index >= list.length) return;
      const part = list[index++];
      const utterance = new SpeechSynthesisUtterance(part);
      try {
        utterance.lang = lang;
        if (voice) utterance.voice = voice;
        utterance.pitch = 0.8;
        utterance.rate = 0.95;
        utterance.volume = 1;
      } catch (_error) { /* ignore */ }
      utterance.onend = next;
      utterance.onerror = next;
      try {
        window.__khNativeSpeaking = true;
        const native = window.__khNativeSpeak || synth.speak.bind(synth);
        native(utterance);
      } catch (_error) { /* ignore */ }
      finally { window.__khNativeSpeaking = false; }
    };
    next();
    return true;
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

  function cleanDisplay(value) {
    return String(value || "")
      .replace(/\r/g, "")
      .replace(/[*_`#>]+/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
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

  const CONVERSATION_KEY = "khadamati.positive.chat.v3";
  let conversation = [];
  let lastAnswers = [];
  let busy = false;
  const answerCache = new Map();
  const pendingQuestions = new Map();
  const ANSWER_CACHE_TTL_MS = 2 * 60 * 1000;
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
    if (form && form.parentNode) form.parentNode.insertBefore(list, form);
    else if (panel) panel.append(list);
    else return null;
    return list;
  }

  function makeCard(question, answer, speech, language, provider, unavailable = false) {
    const card = document.createElement("article");
    card.className = "rounded-xl border border-white/15 bg-white/10 p-4";
    card.setAttribute("data-kh-positive-card", "1");
    card.setAttribute("data-kh-ai-card", "1");
    card.style.background = "rgba(15, 23, 42, 0.94)";
    card.style.borderColor = "rgba(255, 255, 255, 0.22)";
    card.style.color = "#ffffff";
    card.setAttribute("data-kh-speech", String(speech || ""));
    if (provider) card.setAttribute("data-kh-provider", String(provider));
    const head = document.createElement("div");
    head.className = "flex flex-wrap items-center justify-between gap-2";
    const badge = document.createElement("span");
    const isError = unavailable || provider === "busy" || provider === "error";
    badge.className = isError
      ? "rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200"
      : "rounded-full bg-[#FF6B00]/20 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FDBA74]";
    badge.textContent = isError ? "تعذر الجواب مؤقتاً" : "جواب مباشر";
    if (!isError) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#FF6B00] px-3 py-1 text-xs font-extrabold text-white hover:bg-[#EA580C]";
      button.setAttribute("data-kh-positive-speak", "1");
      button.setAttribute("aria-label", "اسمع الجواب بالصوت");
      button.textContent = "اسمع الجواب";
      head.append(badge, button);
    } else {
      head.append(badge);
    }
    const q = document.createElement("p");
    q.className = "mt-2 text-xs font-bold text-[#CBD5E1]";
    q.dir = "auto";
    q.textContent = String(question || "");
    const a = document.createElement("p");
    a.className = "mt-2 whitespace-pre-line text-sm leading-7 text-white";
    a.dir = "auto";
    a.setAttribute("data-kh-positive-answer", "1");
    a.style.color = "#ffffff";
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

  function busyResult() {
    return {
      reply: "المساعد راهو مشغول، عاود بعد شوية.",
      speech: "المساعدُ راهو مشغولٌ، عاودْ بعدَ شويةٍ.",
      provider: "busy",
      unavailable: true,
      refused: false,
    };
  }

  async function serverAnswer(question, language) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 58000);
    const lessonsButton = document.querySelector('[data-testid="button-ai-mode-lessons"]');
    const mode = lessonsButton && String(lessonsButton.className || "").includes("bg-[#FF6B00]") ? "lessons" : "";
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          messages: conversation.slice(-10),
          language,
          previousAnswers: lastAnswers.slice(-6),
          mode,
        }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok && !(data && data.reply)) throw new Error("AI HTTP " + response.status);
      return {
        reply: cleanDisplay(data?.reply || ""),
        speech: dedupeText(data?.speech || data?.reply || ""),
        provider: data?.provider || "unknown",
        unavailable: !!data?.unavailable,
        refused: !!data?.refused,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  // The positive-problem screen has exactly one source of truth: POST /api/ai.
  // No keyword routing, no local plans, no client-side canned answer.
  async function requestAnswer(question, language) {
    const key = `${language}|${question}`;
    const cached = answerCache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.value;
    if (pendingQuestions.has(key)) return pendingQuestions.get(key);
    const pending = serverAnswer(question, language)
      .then((result) => {
        if (!result || !result.reply || result.unavailable) return busyResult();
        answerCache.set(key, { value: result, expiresAt: Date.now() + ANSWER_CACHE_TTL_MS });
        while (answerCache.size > 40) answerCache.delete(answerCache.keys().next().value);
        return result;
      })
      .catch(() => busyResult())
      .finally(() => pendingQuestions.delete(key));
    pendingQuestions.set(key, pending);
    return pending;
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
      const card = makeCard(question, result.reply, result.speech, language, result.provider, result.unavailable);
      list.prepend(card);
      try { card.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (_error) { /* ignore */ }
      conversation.push({ role: "user", content: question }, { role: "assistant", content: result.reply });
      conversation = conversation.slice(-12);
      lastAnswers = lastAnswers.concat(result.reply).slice(-8);
      saveConversation();
      if (autoSpeakEnabled() && !result.unavailable && result.provider !== "busy") speakEdge(result.speech, language);
    } catch (_error) {
      loading.remove();
      const busy = busyResult();
      const card = makeCard(question, busy.reply, busy.speech, language, "busy", true);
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
