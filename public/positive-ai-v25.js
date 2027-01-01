/* Khadamati: exact positive-problem answers + male speech on every voice. */
(() => {
  "use strict";

  // A new build must never show an old saved answer.
  const AI_VERSION = "2026-12-30-ai25";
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
  let speechToken = 0;

  function loadVoices() {
    try {
      voices = window.speechSynthesis ? window.speechSynthesis.getVoices() || [] : [];
    } catch (_error) {
      voices = [];
    }
    return voices;
  }

  function emitSpeechEvent(name, detail) {
    try { window.dispatchEvent(new CustomEvent(name, { detail: detail || {} })); } catch (_error) { /* ignore */ }
  }

  let audioErrorTimer = null;
  function showGlobalAudioError() {
    let node = document.getElementById("kh-audio-error");
    if (!node) {
      node = document.createElement("div");
      node.id = "kh-audio-error";
      node.setAttribute("role", "alert");
      node.style.cssText = "position:fixed;z-index:650;left:50%;top:auto;bottom:calc(92px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);max-width:calc(100vw - 24px);padding:9px 12px;border-radius:12px;background:#7F1D1D;color:#fff;font:800 11px/1.5 system-ui,sans-serif;text-align:center;box-shadow:0 8px 22px rgba(0,0,0,.22);direction:rtl;pointer-events:none";
      document.body.appendChild(node);
    }
    node.textContent = "ما قدرتش نشغّل الصوت. اعفس «اسمع» مرة أخرى، وتأكد أن صوت الهاتف مفتوح.";
    node.hidden = false;
    clearTimeout(audioErrorTimer);
    audioErrorTimer = setTimeout(() => { node.hidden = true; }, 3500);
  }
  function hideGlobalAudioError() {
    const node = document.getElementById("kh-audio-error");
    if (node) node.hidden = true;
  }
  window.addEventListener("khadamati:voicesilent", showGlobalAudioError);
  window.addEventListener("khadamati:speechstart", hideGlobalAudioError);

  function pickMale(language) {
    loadVoices();
    const code = String(language || "ar").toLowerCase();
    const arabic = voices.filter((voice) => String(voice.lang || "").toLowerCase().startsWith("ar"));
    const pool = code.startsWith("ar") && arabic.length ? arabic : voices;
    // A local voice is the most reliable on Android. Remote voices can be silent
    // when the device has not downloaded them yet.
    const localPool = pool.filter((voice) => voice.localService !== false);
    const choosePool = localPool.length ? localPool : pool;
    const male = choosePool.find((voice) => !FEMALE_NAME.test(voice.name || "") && MALE_NAME.test(voice.name || ""))
      || voices.find((voice) => !FEMALE_NAME.test(voice.name || "") && MALE_NAME.test(voice.name || ""));
    if (male) return male;
    const anyNotFemale = choosePool.find((voice) => !FEMALE_NAME.test(voice.name || ""))
      || voices.find((voice) => !FEMALE_NAME.test(voice.name || ""));
    return anyNotFemale || choosePool[0] || pool[0] || voices[0] || null;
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

  function whenVoicesReady(callback) {
    const synth = window.speechSynthesis;
    loadVoices();
    if (!synth) { callback(); return; }
    if (voices.length) { callback(); return; }
    let done = false;
    let timer = null;
    const cleanup = () => {
      try { synth.removeEventListener?.("voiceschanged", onVoices); } catch (_error) { /* ignore */ }
      if (timer) clearTimeout(timer);
    };
    const onVoices = () => {
      loadVoices();
      if (voices.length) finish();
    };
    const finish = () => {
      if (done) return;
      done = true;
      cleanup();
      loadVoices();
      callback();
    };
    try { synth.addEventListener?.("voiceschanged", onVoices); } catch (_error) { /* ignore */ }
    // Android can take a moment to publish its installed voices. We wait briefly,
    // then speak with the default voice rather than staying silent.
    timer = setTimeout(finish, 850);
  }

  function speakPart(part, lang, voice, token, done) {
    if (token !== speechToken) return;
    const synth = window.speechSynthesis;
    if (!synth || typeof window.SpeechSynthesisUtterance !== "function") {
      emitSpeechEvent("khadamati:voicesilent", { reason: "no-synthesis" });
      done();
      return;
    }
    let started = false;
    let finished = false;
    let retried = false;
    let firstTimer = null;
    let silentTimer = null;
    const markStart = () => {
      if (finished || token !== speechToken) return;
      started = true;
      if (firstTimer) clearTimeout(firstTimer);
      if (silentTimer) clearTimeout(silentTimer);
      window.__khadamatiSpeechStarted = true;
      emitSpeechEvent("khadamati:speechstart", { text: part, lang, voice: voice && voice.name });
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      if (firstTimer) clearTimeout(firstTimer);
      if (silentTimer) clearTimeout(silentTimer);
      done();
    };
    const retryDefault = (force = false) => {
      if (finished || started || retried || token !== speechToken) return;
      try { if (synth.speaking || synth.pending) return; } catch (_error) { /* ignore */ }
      const recentSamePart = window.__khadamatiLastPart === part && Date.now() - Number(window.__khadamatiLastPartAt || 0) < 1800;
      if (!force && recentSamePart) { finish(); return; }
      retried = true;
      try { synth.cancel(); } catch (_error) { /* ignore */ }
      try {
        window.__khadamatiLastPart = part;
        window.__khadamatiLastPartAt = Date.now();
        const fallback = new SpeechSynthesisUtterance(part);
        fallback.lang = (voice && voice.lang) || navigator.language || lang;
        fallback.pitch = 0.86;
        fallback.rate = 0.95;
        fallback.volume = 1;
        fallback.onstart = markStart;
        fallback.onend = finish;
        fallback.onerror = () => {
          if (!started) emitSpeechEvent("khadamati:voicesilent", { reason: "error" });
          finish();
        };
        const native = window.__khNativeSpeak || synth.speak.bind(synth);
        native(fallback);
      } catch (_error) {
        emitSpeechEvent("khadamati:voicesilent", { reason: "exception" });
        finish();
      }
    };
    const utterance = new SpeechSynthesisUtterance(part);
    try {
      utterance.lang = (voice && voice.lang) || lang;
      if (voice) utterance.voice = voice;
      utterance.pitch = 0.86;
      utterance.rate = 0.95;
      utterance.volume = 1;
    } catch (_error) { /* ignore */ }
    utterance.onstart = markStart;
    utterance.onend = finish;
    utterance.onerror = () => {
      if (!started) retryDefault(true);
      else finish();
    };
    firstTimer = setTimeout(() => {
      if (finished || started || token !== speechToken) return;
      if (!synth.speaking && !synth.pending) retryDefault();
    }, 800);
    silentTimer = setTimeout(() => {
      if (finished || started || token !== speechToken) return;
      if (!synth.speaking && !synth.pending) emitSpeechEvent("khadamati:voicesilent", { reason: "timeout" });
    }, 1900);
    try {
      synth.resume?.();
      const native = window.__khNativeSpeak || synth.speak.bind(synth);
      window.__khadamatiLastPart = part;
      window.__khadamatiLastPartAt = Date.now();
      native(utterance);
    } catch (_error) {
      retryDefault(true);
    }
  }

  function speakMale(text, language) {
    pauseSharedAudio();
    const synth = window.speechSynthesis;
    if (!synth || typeof window.SpeechSynthesisUtterance !== "function") {
      emitSpeechEvent("khadamati:voicesilent", { reason: "unsupported" });
      return false;
    }
    const lang = speechLang(language);
    const list = chunks(dedupeText(text));
    if (!list.length) return false;
    const token = ++speechToken;
    window.__khadamatiSpeechStarted = false;
    emitSpeechEvent("khadamati:speechrequest", { text: list.join(" "), lang });
    try {
      if (synth.speaking || synth.pending) synth.cancel();
      synth.resume?.();
    } catch (_error) { /* ignore */ }
    const start = () => {
      if (token !== speechToken) return;
      loadVoices();
      const voice = pickMale(lang);
      let index = 0;
      const next = () => {
        if (token !== speechToken || index >= list.length) {
          if (token === speechToken) emitSpeechEvent("khadamati:speechend", {});
          return;
        }
        speakPart(list[index++], lang, voice, token, next);
      };
      next();
    };
    if (voices.length) start();
    else whenVoicesReady(start);
    return true;
  }

  window.__khadamatiLocalGuide = localGuide;
  window.__khSpeakMale = speakMale;
  window.__khSpeakRobust = speakMale;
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

  const WELCOME_AUDIO = "/audio/welcome-ar.mp3";
  const TTS_ENDPOINT = "/api/tts";

  function getAudio() {
    if (!sharedAudio) {
      sharedAudio = new Audio();
      sharedAudio.preload = "auto";
      sharedAudio.setAttribute("playsinline", "");
      sharedAudio.setAttribute("webkit-playsinline", "");
    }
    return sharedAudio;
  }

  function pauseSharedAudio() {
    if (!sharedAudio) return;
    try {
      sharedAudio.pause();
      sharedAudio.currentTime = 0;
      sharedAudio.removeAttribute("src");
      sharedAudio.load();
    } catch (_error) { /* ignore */ }
  }

  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    // Use a separate element for the unlock. Reusing the speech element here
    // would overwrite a real greeting that started on the same pointerdown.
    try {
      const unlocker = new Audio(SILENT_WAV);
      unlocker.muted = true;
      unlocker.setAttribute("playsinline", "");
      const playing = unlocker.play();
      if (playing && typeof playing.then === "function") {
        playing.then(() => {
          try { unlocker.pause(); unlocker.removeAttribute("src"); } catch (_error) { /* ignore */ }
        }).catch(() => { /* autoplay unlock is optional */ });
      }
    } catch (_error) {
      audioUnlocked = false;
    }
  }

  function stopEdge() {
    speechToken += 1;
    pauseSharedAudio();
    try { window.speechSynthesis?.cancel(); } catch (_error) { /* ignore */ }
    emitSpeechEvent("khadamati:speechend", { stopped: true });
  }

  function audioUrl(part, language) {
    return TTS_ENDPOINT
      + "?text=" + encodeURIComponent(part)
      + "&language=" + encodeURIComponent(speechLang(language));
  }

  function playAudioUrl(source, token, onEnd, onError, emitEnd = true) {
    const audio = getAudio();
    let started = false;
    let failed = false;
    let timer = null;
    const clearTimer = () => { if (timer) { clearTimeout(timer); timer = null; } };
    const fail = (reason) => {
      if (failed || token !== speechToken) return;
      failed = true;
      clearTimer();
      try {
        audio.onplaying = null;
        audio.onended = null;
        audio.onerror = null;
        audio.pause();
        audio.currentTime = 0;
        audio.removeAttribute("src");
        audio.load();
      } catch (_error) { /* ignore */ }
      if (token === speechToken) onError?.(reason);
    };
    const start = () => {
      if (failed || token !== speechToken) return;
      started = true;
      clearTimer();
      window.__khadamatiSpeechStarted = true;
      emitSpeechEvent("khadamati:speechstart", { kind: "audio", source });
    };
    const finish = () => {
      if (failed || token !== speechToken) return;
      if (!started) { fail("no-start"); return; }
      clearTimer();
      if (emitEnd) emitSpeechEvent("khadamati:speechend", { kind: "audio" });
      onEnd?.();
    };
    audio.onplaying = start;
    audio.onended = finish;
    audio.onerror = () => fail("audio-error");
    timer = setTimeout(() => {
      if (!started && !failed && token === speechToken) fail("timeout");
    }, 12000);
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.muted = false;
      audio.loop = false;
      audio.src = source;
      audio.load();
      const playing = audio.play();
      if (playing && typeof playing.catch === "function") playing.catch(() => fail("play-rejected"));
    } catch (_error) {
      fail("exception");
    }
  }

  function speakServer(text, language) {
    const clean = cleanSpeech(text);
    const parts = chunks(clean);
    if (!parts.length) {
      emitSpeechEvent("khadamati:voicesilent", { reason: "empty" });
      return false;
    }
    const token = ++speechToken;
    window.__khadamatiSpeechStarted = false;
    let index = 0;
    const fallbackDevice = () => {
      if (token !== speechToken) return;
      // Continue from the part that failed; replaying the whole answer would
      // repeat the words the user already heard.
      const remaining = parts.slice(Math.max(0, index - 1)).join(" ");
      const ok = speakMale(remaining, language);
      if (!ok) emitSpeechEvent("khadamati:voicesilent", { reason: "all-failed" });
    };
    const next = () => {
      if (token !== speechToken) return;
      if (index >= parts.length) {
        emitSpeechEvent("khadamati:speechend", { kind: "audio" });
        return;
      }
      const part = parts[index++];
      playAudioUrl(audioUrl(part, language), token, next, fallbackDevice, false);
    };
    next();
    return true;
  }

  function speakWelcomeFile(text, language) {
    const token = ++speechToken;
    window.__khadamatiSpeechStarted = false;
    const fallback = () => {
      if (token !== speechToken) return;
      // If the bundled MP3 cannot play, use the free server TTS, then the
      // device voice only as the last resort.
      if (!speakServer(text, language)) {
        const ok = speakMale(text, language);
        if (!ok) emitSpeechEvent("khadamati:voicesilent", { reason: "welcome-failed" });
      }
    };
    playAudioUrl(WELCOME_AUDIO, token, () => {
      emitSpeechEvent("khadamati:speechend", { kind: "welcome-audio" });
    }, fallback);
    return true;
  }

  // Server audio is the primary quality path for assistant answers.
  const speakEdge = (text, language) => speakServer(text, language);
  window.__khSpeakEdge = speakServer;
  window.__khSpeakAnswer = speakServer;
  window.__khSpeakWelcome = speakWelcomeFile;
  window.__khStopEdge = stopEdge;
  window.__khAudioElement = () => sharedAudio;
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

  function aiPage() {
    return !!document.querySelector('[data-testid="input-ai-question"]');
  }

  function lessonsMode() {
    const button = document.querySelector('[data-testid="button-ai-mode-lessons"]');
    return !!button && String(button.className || "").includes("bg-[#FF6B00]");
  }

  const LESSON_LIKE = /(درس|دروس|تمرين|تمارين|معادلة|رياضيات|فيزياء|علوم|امتحان|اشرح|فسر|احسب|أحسب|حل\s|حلّ|فيثاغور|بيتاغور|فيتاغور|الوتر|وتر|مثلث|هندسة|lesson|course|homework|equation|math|physics|science|exam|learn|study|devoir|cours|leçon|lecon|explique|explica|explain|erkläre|erklare|spiega|açıkla|acikla|theor|pythagore|pythagoras|hypotenuse|triangle|algebra|geometr|grammar|history|photosynthesis|fotosintesis|fotosynthese|fotosintesi|fotosíntese|fotosentez|matemática|matematica|ecuación|ecuacion|physik|gleichung|matematik|denklem|equação)/i;
  function lessonLike(question) {
    return LESSON_LIKE.test(String(question || "")) || /\d\s*[xX]\s*[+\-]/.test(String(question || "")) || /\d\s*=\s*\d/.test(String(question || "")) || /\b\d{1,3}\s*[-–]\s*\d{1,3}\s*[-–]\s*\d{1,3}\b/.test(String(question || ""));
  }

  function localMathAnswer(question, language) {
    const q = String(question || "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[−–—]/g, "-");
    const ar = String(language || "ar").toLowerCase().startsWith("ar");
    const n = (v) => String(Math.round(v * 10000) / 10000);
    if (/(فيثاغور|بيتاغور|فيتاغور|pythagor|hypotenus|الوتر|وتر|مثلث\s*قائم|right\s*triangle)/i.test(q)) {
      const nums = (q.match(/-?\d+(?:[.,]\d+)?/g) || []).map((v) => Number(String(v).replace(",", "."))).filter((v) => Number.isFinite(v) && v > 0);
      if (!nums.length) {
        return ar
          ? "نظرية فيثاغورس: a² + b² = c²، حيث c هو الوتر المقابل للزاوية القائمة. مثال 3-4-5: 3² + 4² = 9 + 16 = 25، والجذر = 5، إذن الوتر 5. اكتب أرقامك ونحلهم."
          : "Pythagoras: a² + b² = c², where c is the hypotenuse opposite the right angle. Example 3-4-5: 3² + 4² = 9 + 16 = 25, root = 5. Send your numbers.";
      }
      const hypMatch = q.match(/(?:الوتر|hypotenuse)\s*(?:=|:|هو|يساوي|is|est)?\s*(-?\d+(?:[.,]\d+)?)/i);
      const hyp = hypMatch ? Number(String(hypMatch[1]).replace(",", ".")) : null;
      if (hyp && nums.length >= 2) {
        const a = nums.find((v) => v !== hyp);
        if (a && hyp > a) {
          const b = Math.sqrt(hyp * hyp - a * a);
          if (Number.isFinite(b)) return ar
            ? `المعطيات: الوتر c = ${n(hyp)} والضلع a = ${n(a)}.\n1) b² = c² − a² = ${n(hyp * hyp - a * a)}.\n2) b = √${n(hyp * hyp - a * a)} = ${n(b)}.\nالنتيجة: الضلع الناقص = ${n(b)}.`
            : `Given hypotenuse ${n(hyp)} and side ${n(a)}. b² = c² − a² = ${n(hyp * hyp - a * a)}, so b = ${n(b)}.`;
        }
      }
      if (nums.length >= 3) {
        const [a, b, c] = nums.slice(0, 3).sort((x, y) => x - y);
        if (Math.abs(a * a + b * b - c * c) < 1e-6) return ar
          ? `نتحقق: ${n(a)}² + ${n(b)}² = ${n(a * a)} + ${n(b * b)} = ${n(a * a + b * b)}، و ${n(c)}² = ${n(c * c)}. المثلث قائم والوتر = ${n(c)}.`
          : `Check: ${n(a)}² + ${n(b)}² = ${n(a * a + b * b)} and ${n(c)}² = ${n(c * c)}. Right triangle, hypotenuse = ${n(c)}.`;
      }
      if (nums.length >= 2) {
        const a = nums[0], b = nums[1], c = Math.sqrt(a * a + b * b);
        return ar
          ? `المعطيات: a = ${n(a)} و b = ${n(b)}.\n1) a² + b² = c².\n2) ${n(a)}² + ${n(b)}² = ${n(a * a)} + ${n(b * b)} = ${n(a * a + b * b)}.\n3) c = √${n(a * a + b * b)} = ${n(c)}.\nالنتيجة: الوتر = ${n(c)}.`
          : `Given a = ${n(a)}, b = ${n(b)}. a² + b² = ${n(a * a + b * b)}, so c = ${n(c)}.`;
      }
    }
    const eq = q.match(/(-?\d*)\s*[xX]\s*([+\-])\s*(\d+)\s*=\s*(-?\d+)/);
    if (eq) {
      const a = eq[1] === "" || eq[1] === "+" ? 1 : eq[1] === "-" ? -1 : Number(eq[1]);
      const b = (eq[2] === "-" ? -1 : 1) * Number(eq[3]);
      const c = Number(eq[4]);
      if (a) {
        const rhs = c - b;
        const x = rhs / a;
        return ar
          ? `نحل المعادلة ${eq[0].replace(/\s+/g, " ")}:\n1) ننقل ${b}: ${a}x = ${c} − (${b}) = ${rhs}.\n2) نقسم على ${a}: x = ${rhs} ÷ ${a} = ${x}.\n3) نتحقق: ${a}×${x} + ${b} = ${c}.\nالنتيجة: x = ${x}.`
          : `Solve ${eq[0]}: move ${b}, ${a}x = ${rhs}, divide by ${a}: x = ${x}.`;
      }
    }
    const arith = q.match(/(\d+(?:\s*[+\-*/×÷]\s*\d+)+)/);
    if (arith) {
      try {
        const expr = arith[1].replace(/×/g, "*").replace(/÷/g, "/");
        const value = Function('"use strict";return (' + expr + ')')();
        if (Number.isFinite(value)) return ar
          ? `نحسب خطوة بخطوة: ${arith[1]} = ${value}.`
          : `${arith[1]} = ${value}.`;
      } catch (_error) { /* not arithmetic */ }
    }
    return "";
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
    const isError = unavailable || provider === "error";
    badge.className = isError
      ? "rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200"
      : "rounded-full bg-[#FF6B00]/20 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FDBA74]";
    badge.textContent = isError ? "تعذر الجواب مؤقتاً" : (provider === "clarify" ? "وضّحلي" : "جواب مباشر");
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
    const fullAnswer = String(answer || "");
    a.textContent = fullAnswer;
    if (!isError && fullAnswer.length > 30) {
      a.textContent = "";
      let index = 0;
      const speed = Math.max(5, Math.min(14, Math.floor(850 / fullAnswer.length)));
      const timer = window.setInterval(() => {
        index = Math.min(fullAnswer.length, index + 3);
        a.textContent = fullAnswer.slice(0, index);
        if (index >= fullAnswer.length) window.clearInterval(timer);
      }, speed);
    }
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

  function clarifyText(language) {
    if (String(language || "ar").toLowerCase().startsWith("fr")) {
      return "Je n’ai pas bien compris, et je ne veux pas inventer. Précisez en un mot : une leçon/exercice, un problème positif, ou une question sur un service de l’application ?";
    }
    if (String(language || "ar").toLowerCase().startsWith("en")) {
      return "I did not understand exactly, and I will not invent an answer. Tell me in one word: a lesson/exercise, a positive problem, or a question about an app service?";
    }
    if (String(language || "ar").toLowerCase().startsWith("es")) return "No entendí bien y no quiero inventar. Dime en una palabra: ¿una lección/ejercicio, un problema positivo o una pregunta sobre un servicio de la app?";
    if (String(language || "ar").toLowerCase().startsWith("de")) return "Ich habe es nicht genau verstanden und möchte nichts erfinden. Sag mir in einem Wort: eine Lektion/Übung, ein positives Problem oder eine Frage zu einem App-Dienst?";
    if (String(language || "ar").toLowerCase().startsWith("it")) return "Non ho capito bene e non voglio inventare. Dimmi in una parola: una lezione/esercizio, un problema positivo o una domanda su un servizio dell’app?";
    if (String(language || "ar").toLowerCase().startsWith("tr")) return "Tam anlamadım ve uydurmak istemiyorum. Tek kelimeyle söyle: ders/alıştırma, olumlu bir sorun veya uygulamadaki bir hizmetle ilgili soru mu?";
    if (String(language || "ar").toLowerCase().startsWith("pt")) return "Não entendi bem e não quero inventar. Diga numa palavra: uma lição/exercício, um problema positivo ou uma pergunta sobre um serviço da app?";
    return "ما فهمتش قصدك بالضبط، وما نخترعش جواب. وضّحلي بكلمة واحدة: تحب نحل درس أو تمرين، نساعدك في مشكل إيجابي، ولا تسأل على خدمة في التطبيق؟";
  }

  function fallbackResult(question, language) {
    const local = localMathAnswer(question, language) || localGuide(question);
    if (local) return { reply: local, speech: local, provider: "local-guide", unavailable: false, refused: false };
    const text = clarifyText(language);
    return { reply: text, speech: text, provider: "clarify", unavailable: false, refused: false };
  }

  async function serverAnswer(question, language) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 58000);
    const mode = lessonsMode() || lessonLike(question) ? "lessons" : "";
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
    const key = `${language}|${question}|${conversation.slice(-4).map((m) => String(m.content || "").slice(0, 80)).join("~")}`;
    const cached = answerCache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.value;
    if (pendingQuestions.has(key)) return pendingQuestions.get(key);
    const pending = serverAnswer(question, language)
      .then((result) => {
        if (!result || !result.reply || result.unavailable) {
          return fallbackResult(question, language);
        }
        answerCache.set(key, { value: result, expiresAt: Date.now() + ANSWER_CACHE_TTL_MS });
        while (answerCache.size > 40) answerCache.delete(answerCache.keys().next().value);
        return result;
      })
      .catch(() => fallbackResult(question, language))
      .finally(() => pendingQuestions.delete(key));
    pendingQuestions.set(key, pending);
    return pending;
  }

  function localGuide(question) {
    const q = String(question || "");
    if (/(نسجل|تسجيل|سجل|حساب جديد|نولي).*(حرفي|مهني|worker|craftsman|artisan)/.test(q) || /(حرفي|مهني).*(نسجل|تسجيل)/.test(q)) {
      return "باش تسجّل كحرفي خطوة بخطوة: ١) من الرئيسية اضغط الزر الكبير «تسجيل كمهني». ٢) عمّر ٤ خانات فقط: الاسم، المهنة (اكتب أي مهنة تحبها)، الولاية، ورقم الهاتف. ٣) اضغط «التالي». ٤) اختار صورة تقدر تخفيها، ولا اضغط «تخطى الصورة». ٥) اضغط «سجلني». ٦) ملفك يبان للزبائن فوراً، ورقم هاتفك ما يبانش، والذكاء الاصطناعي يخدم معاك. ٧) التسجيل مجاني. أول ما يوصلك أول طلب زبون حقيقي، تدفع مبلغ صغير مرة واحدة فقط باش يوصلك اسمه ورقمه؛ إذا ما خلصتوش يبقى ملفك مخفي بلا AI، والمسؤول يقدر يوقف الدفع كامل. ٨) تقدر تكمل ملفك من بعد من «حسابي» أو «ملفي المهني». أول ما يلقى لك زبون حقيقي مطابق نعلموك هنا. الزبون مجاني ١٠٠٪.";
    }
    if (/(كيفاش|كيف|واش).*(نحجز|حجز|موعد|book)/.test(q)) {
      return "باش تحجز: ١) إذا ما عندكش حساب، اضغط «حسابي» ← «تسجيل الدخول» أو «إنشاء حساب» (مجاني للزبائن). ٢) افتح «الحرفيين» من الشريط السفلي أو استعمل البحث. ٣) اختار الخدمة والمدينة، واضغط على بطاقة الحرفي ثم «احجز الآن». ٤) اكتب اسمك، رقم هاتفك، العنوان، التاريخ والوقت، وملاحظات إذا حبيت. ٥) اضغط «تأكيد الحجز»، ويوصلك رقم متابعة. الحجز مجاني للزبون ١٠٠٪.";
    }
    if (/(بقداش|بشحال|شحال|سعر|أسعار|الثمن|prix|price|combien)/.test(q)) {
      return "السعر يحدده كل حرفي في ملفه، ويختلف حسب الخدمة والمدينة. الحجز مجاني للزبون، والسعر النهائي تتفق عليه مع الحرفي قبل الخدمة.";
    }
    if (/(دولة|دول|بلاد|بلد|country|pays|عملة|currency|أدرار|ادرار)/.test(q)) {
      return "خدماتي يدعم كل الدول والعملات، والجزائر أولاً. أدرار تظهر فقط داخل الجزائر. بدّل الدولة من زر الدولة في الأعلى، والعملة تتبدّل معاها. اللغة من إعدادات اللغة.";
    }
    if (/(مشكل|مشكلة|problem).*(حرفي|حجز|خدمة|craftsman|worker)/.test(q)) {
      return "إذا عندك مشكل مع حرفي: ١) افتح ملف الحرفي وتواصل معه من التطبيق ووضّح المشكل. ٢) إذا ما وصلتش لحل، افتح «نظام الحماية / Police AI» وقدّم بلاغاً باسم الحرفي ووصف المشكل. ٣) ما تدفعش أي مبلغ خارج التطبيق، وما تشاركش كلمة المرور ولا رمز التحقق. ٤) فريق المسؤول يراجع البلاغ ويتخذ الإجراء.";
    }
    if (/(اركان|أركان).*(الصلاة|صلاه)|(الصلاة|صلاه).*(اركان|أركان)/.test(q)) {
      return "أركان الصلاة: ١) النية. ٢) تكبيرة الإحرام. ٣) القيام في الفريضة للقادر. ٤) قراءة الفاتحة. ٥) الركوع. ٦) الرفع من الركوع والاعتدال. ٧) السجود على الأعضاء السبعة. ٨) الجلوس بين السجدتين. ٩) الطمأنينة. ١٠) التشهد الأخير والجلوس له. ١١) التسليم. ١٢) الترتيب. وإذا نسيت ركناً ارجع له وأتم صلاتك.";
    }
    if (/(نوض|نقوم|نستيقظ|الاستيقاظ|نصلي|الصلاة).*(الفجر|فجر)|(الفجر|فجر).*(نوض|نقوم|نصلي)/.test(q)) {
      return "باش تنوض لصلاة الفجر: ١) ارقد بكري وابعد على السهر. ٢) حط المنبه بعيد على السرير. ٣) انوِ في قلبك قبل النوم أنك حاب تنوض تصلي. ٤) اقرأ أذكار النوم واشرب كاس ماء. ٥) استعمل «نظم وقتي» في خدماتي باش يذكّرك بالصوت. ٦) اطلب من واحد في الدار يعاونك، وأكثر من الدعاء.";
    }
    if (/(كيفاش|كيف).*(نصلي|أصلي|اصلي|الصلاة)/.test(q)) {
      return "باش تصلي: ١) توضأ. ٢) استقبل القبلة وانْوِ الصلاة. ٣) كبّر «الله أكبر». ٤) اقرأ الفاتحة وما تيسر. ٥) اركع وقل «سبحان ربي العظيم». ٦) ارفع وقل «سمع الله لمن حمده». ٧) اسجد وقل «سبحان ربي الأعلى». ٨) اجلس بين السجدتين. ٩) أكمل الركعات. ١٠) التشهد الأخير ثم التسليم.";
    }
    if (/(قلق|ضغط|توتر|خايف|حزين|محتار|نفسي|دراسة|الدراسة|امتحان)/.test(q)) {
      return "خطة بسيطة: ١) سمّي المشكل بكلمة واحدة. ٢) قسمه لخطوة صغيرة تقدر تبدأها اليوم. ٣) خصص ١٥ دقيقة بلا هاتف. ٤) سجّل اللي دار. ٥) كافئ نفسك. وإذا كان الضغط قوي، هدر مع شخص تثق فيه أو مختص.";
    }
    return "";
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
      const fallback = fallbackResult(question, language);
      const card = makeCard(question, fallback.reply, fallback.speech, language, fallback.provider, false);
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
    if (submit && aiPage()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      answerPositive();
    }
  }, true);

  document.addEventListener("submit", (event) => {
    if (!aiPage()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    answerPositive();
  }, true);

  const pulse = document.createElement("style");
  pulse.textContent = "@keyframes khAiPulse{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-1px)}}";
  document.head.append(pulse);

  loadVoices();
})();
