/* Khadamati unified assistant chat: service, lessons, positive problems, time, Police AI. */
(() => {
  "use strict";

  const ICON = {
    bot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 3v4M8 12h.01M16 12h.01M9 16h6"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4Z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 4 17 8-17 8 4-8Z"/><path d="M8 12h13"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9Z"/><path d="M17 9a4 4 0 0 1 0 6"/><path d="M19.5 6.5a8 8 0 0 1 0 11"/></svg>',
  };

  const CONFIG = {
    "support": {
      key: "support",
      title: "مساعد خدماتي",
      sub: "حجز، تسجيل، أسعار، وكل خدمات التطبيق",
      welcome: "مرحبا بيك في خدماتي. اكتب سؤالك: كيفاش تسجل، كيفاش تحجز، الأسعار، الدول، ولا أي خدمة في التطبيق.",
      placeholder: "اكتب سؤالك هنا...",
      camera: false,
      modes: false,
      kind: "service",
    },
    "ai-helper": {
      key: "ai-helper",
      title: "مساعد الدروس",
      sub: "دروس، تمارين، ومشاكل إيجابية · صوت رجل",
      welcome: "أنا مساعد الدروس. اكتب درسك أو تمرينك، وأنا نحله خطوة بخطوة. وإذا عندك مشكل إيجابي، اختار «مشاكل إيجابية».",
      placeholder: "اكتب درسك هنا...",
      camera: true,
      modes: true,
      kind: "lessons",
    },
    "time-organizer": {
      key: "time-organizer",
      title: "مساعد نظم وقتي",
      sub: "اكتب برنامجك بالدارجة، وأنا نبني الجدول والتذكير",
      welcome: "اكتب برنامجك هنا... مثال نوضني غدوة على 5 للفجر وبعدها راجع دروسي ساعة.",
      placeholder: "اكتب برنامجك هنا... مثال نوضني غدوة على 5 للفجر",
      camera: false,
      modes: false,
      kind: "time",
    },
    "police-ai": {
      key: "police-ai",
      title: "مساعد Police AI",
      sub: "حماية الحرفيين والعملاء · بكل اللغات",
      welcome: "اكتب مشكلتك الأمنية هنا: حساب مشبوه، دخول غريب، أو رسالة احتيال. ما تشاركش كلمة المرور ولا رمز التحقق.",
      placeholder: "اكتب مشكلتك هنا...",
      camera: false,
      modes: false,
      kind: "police",
    },
  };

  let state = null;
  let pathKey = "";
  let imageObserver = null;

  function $(selector, root = document) { return root.querySelector(selector); }
  function $$(selector, root = document) { return [...root.querySelectorAll(selector)]; }
  function esc(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function clean(value) {
    return String(value || "")
      .replace(/\r/g, "")
      .replace(/[*_`#>]+/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
  function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
  function pageLanguage() {
    const select = $('[data-testid="select-ai-language"]');
    const value = select ? String(select.value || "") : "";
    if (value && value !== "auto") return value;
    return String(document.documentElement.lang || "ar").split("-")[0] || "ar";
  }
  function autoSpeakOn() {
    const checkbox = $('[data-testid="checkbox-ai-autospeak"]');
    return !checkbox || !!checkbox.checked;
  }
  function stopSpeech() {
    try { window.__khStopEdge?.(); } catch (_error) { /* ignore */ }
    try { window.speechSynthesis?.cancel(); } catch (_error) { /* ignore */ }
  }
  function speakText(text, language) {
    const value = clean(text);
    if (!value) return;
    const lang = pageLanguage() || language || "ar";
    try {
      if (typeof window.__khSpeakAnswer === "function") {
        window.__khSpeakAnswer(value, lang);
        return;
      }
      if (typeof window.__khSpeakRobust === "function") {
        window.__khSpeakRobust(value, lang);
        return;
      }
      stopSpeech();
      if (typeof window.__khSpeakMale === "function") {
        window.__khSpeakMale(value, lang);
        return;
      }
      if (!("speechSynthesis" in window)) return;
      const utterance = new SpeechSynthesisUtterance(value);
      utterance.lang = String(lang).startsWith("ar") ? "ar-DZ" : lang;
      utterance.pitch = 0.82;
      utterance.rate = 0.94;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch (_error) { /* speech unavailable */ }
  }

  function configForPath() {
    const path = location.pathname.replace(/\/+$/, "") || "/";
    return CONFIG[path.replace(/^\//, "")] || null;
  }

  function modeButtons() {
    return {
      lessons: $('[data-testid="button-ai-mode-lessons"]'),
      positive: $('[data-testid="button-ai-mode-positive"]'),
    };
  }
  function currentMode() {
    const buttons = modeButtons();
    if (buttons.positive && String(buttons.positive.className || "").includes("bg-[#FF6B00]")) return "positive";
    return "lessons";
  }
  function setMode(mode) {
    const buttons = modeButtons();
    const target = mode === "positive" ? buttons.positive : buttons.lessons;
    if (target && !String(target.className || "").includes("bg-[#FF6B00]")) target.click();
    if (!state) return;
    state.mode = mode;
    $$(".kh-uc-modes button", state.root).forEach((button) => {
      button.classList.toggle("is-active", button.getAttribute("data-kh-uc-mode") === mode);
    });
    const title = $(".kh-uc-title strong", state.root);
    const sub = $(".kh-uc-title small", state.root);
    const input = $(".kh-uc-compose textarea", state.root);
    if (mode === "positive") {
      if (title) title.textContent = "حل المشاكل الإيجابية";
      if (sub) sub.textContent = "مشاكل الحياة اليومية، الدراسة، والصحة · صوت رجل";
      if (input) input.placeholder = "اكتب مشكلتك هنا...";
    } else {
      if (title) title.textContent = "مساعد الدروس";
      if (sub) sub.textContent = "دروس، تمارين، ومشاكل إيجابية · صوت رجل";
      if (input) input.placeholder = "اكتب درسك هنا...";
    }
  }

  function syncViewport() {
    const nav = document.getElementById("khadamati-bottom-nav");
    const navHeight = nav ? nav.getBoundingClientRect().height : 0;
    const viewport = window.visualViewport;
    const keyboard = viewport ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
    const bottom = Math.max(navHeight + 8, keyboard + 8);
    document.documentElement.style.setProperty("--kh-uc-bottom", `${Math.round(bottom)}px`);
  }

  function scrollBottom() {
    if (!state) return;
    const log = $(".kh-uc-log", state.root);
    if (!log) return;
    requestAnimationFrame(() => {
      log.scrollTop = log.scrollHeight;
      window.setTimeout(() => { log.scrollTop = log.scrollHeight; }, 90);
    });
  }

  function addRow(role, text, options = {}) {
    if (!state) return null;
    const log = $(".kh-uc-log", state.root);
    if (!log) return null;
    const row = document.createElement("div");
    row.className = `kh-uc-row ${role}`;
    if (role === "bot") {
      const avatar = document.createElement("span");
      avatar.className = "kh-uc-msg-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.innerHTML = ICON.bot;
      row.appendChild(avatar);
    }
    const answer = document.createElement("div");
    answer.className = "kh-uc-answer";
    const bubble = document.createElement("div");
    bubble.className = "kh-uc-bubble";
    bubble.textContent = clean(text);
    answer.appendChild(bubble);
    if (role === "bot") {
      const actions = document.createElement("div");
      actions.className = "kh-uc-actions";
      const speak = document.createElement("button");
      speak.type = "button";
      speak.setAttribute("data-kh-uc-speak", bubble.textContent);
      speak.innerHTML = `${ICON.speaker}<span>اسمع بصوت رجل</span>`;
      const stop = document.createElement("button");
      stop.type = "button";
      stop.setAttribute("data-kh-uc-stop", "1");
      stop.innerHTML = `${ICON.stop}<span>أوقف</span>`;
      actions.append(speak, stop);
      answer.appendChild(actions);
    }
    row.appendChild(answer);
    log.appendChild(row);
    state.history.push({ role: role === "user" ? "user" : "assistant", content: bubble.textContent });
    if (state.history.length > 20) state.history = state.history.slice(-20);
    if (options.scroll !== false) scrollBottom();
    if (role === "bot" && options.speak && autoSpeakOn()) speakText(bubble.textContent);
    return row;
  }

  function addTyping() {
    if (!state) return null;
    const log = $(".kh-uc-log", state.root);
    if (!log) return null;
    const row = document.createElement("div");
    row.className = "kh-uc-row bot kh-uc-typing";
    row.setAttribute("role", "status");
    row.setAttribute("aria-label", "المساعد يكتب");
    row.innerHTML = `<span class="kh-uc-msg-avatar" aria-hidden="true">${ICON.bot}</span><div class="kh-uc-answer"><div class="kh-uc-bubble"><i></i><i></i><i></i></div></div>`;
    log.appendChild(row);
    scrollBottom();
    return row;
  }

  function setBusy(value) {
    if (!state) return;
    state.busy = value;
    const send = $(".kh-uc-send", state.root);
    if (send) send.disabled = value;
  }

  async function askServer(question, mode) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 58000);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          messages: state.history.slice(-10),
          language: pageLanguage(),
          mode,
          previousAnswers: state.history.filter((message) => message.role === "assistant").slice(-4).map((message) => message.content),
        }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok && !(data && data.reply)) throw new Error(`HTTP ${response.status}`);
      if (!data || !data.reply || data.unavailable) throw new Error("AI unavailable");
      return { text: clean(data.reply), speech: clean(data.speech || data.reply), provider: data.provider || "ai" };
    } finally {
      clearTimeout(timer);
    }
  }

  function localTimeAnswer(question) {
    const pro = window.__khTimePro;
    if (!pro || typeof pro.parsePlan !== "function") return null;
    let parsed;
    try { parsed = pro.parsePlan(question); } catch (_error) { return null; }
    if (!parsed) return null;
    if (parsed.question && !parsed.items && !parsed.report && !parsed.today && !parsed.weekly) {
      return { text: parsed.question, speech: parsed.question, provider: "time-local" };
    }
    const input = $("#kh-time-input");
    if (input) input.value = question;
    try { pro.createFromInput(); } catch (_error) { return null; }
    const reply = $("#kh-time-reply");
    const text = clean(reply ? reply.textContent : "");
    if (text) return { text, speech: text, provider: "time-local", alreadySpoken: true };
    return null;
  }

  function securityNote(question) {
    const security = window.__khSecurityPro;
    if (!security || typeof security.scamResult !== "function") return "";
    try {
      const result = security.scamResult(question);
      if (!result || Number(result.score || 0) < 30) return "";
      return `⚠️ النتيجة: ${result.risk} (${result.score}/100)\n• ${(result.reasons || []).join("\n• ")}\n\n${result.warning || ""}`.trim();
    } catch (_error) { return ""; }
  }

  function policeLocalAnswer(question) {
    const note = securityNote(question);
    if (note) return { text: note, speech: note, provider: "police-local" };
    const q = String(question || "");
    if (/(حماية|نحمي|أحمي|احمي|آمن|امن|أمان|امان|احتيال|تصيد|phishing|scam|fraud|password|كلمة\s*(?:ال)?مرور|رمز|otp|دخول|حساب|مشبوه|مشبوهة|verify|verification|secure|security)/i.test(q)) {
      const text = [
        "نصائح الحماية خطوة بخطوة:",
        "١) ما تشاركش كلمة المرور ولا رمز التحقق مع حتى واحد، حتى إذا قالك «المسؤول».",
        "٢) ما تدفعش خارج التطبيق، وما تحوّلش لبريدي موب ولا بطاقة بلا تحقق.",
        "٣) تحقق من اسم الحرفي، رقمه، تقييمه، وصورته قبل أي دفعة.",
        "٤) إذا الحساب مشبوه: استعمل «حساب مشبوه» تحت، عمّر الاسم والهاتف، واضغط افحص.",
        "٥) إذا وصلتك رسالة احتيال: الصقها في «رسالة احتيال» واضغط افحص الرسالة.",
        "٦) بدّل كلمة المرور، وفعّل التحقق بخطوتين، وما تعاودش نفس الكلمة.",
        "٧) إذا عندك شك، بلّغ من «البلاغات» باش نحميو الآخرين.",
      ].join("\n");
      return { text, speech: text, provider: "police-local" };
    }
    return null;
  }

  function secretQuestion(text) {
    return /(admin|administrator|مسؤول|المسؤول|ادمن|كلمة\s*(?:ال)?مرور|password|passcode|رمز\s*(?:ال)?دخول|كود\s*(?:ال)?سري)/i.test(String(text || ""));
  }

  async function answerFor(question) {
    if (state.config.kind === "service") {
      if (secretQuestion(question)) {
        const refusal = "ما نقدرش نعطيك كلمة سر المسؤول ولا أي معلومة إدارية خاصة. إذا نسيت كلمة سر حسابك، استعمل «نسيت كلمة المرور» في صفحة الدخول.";
        return { text: refusal, speech: refusal, provider: "local-guide" };
      }
      const local = typeof window.__khadamatiLocalGuide === "function"
        ? window.__khadamatiLocalGuide(question)
        : "";
      if (local) return { text: local, speech: local, provider: "local-guide" };
      try {
        return await askServer(question, "support");
      } catch (_error) {
        return {
          text: "ما قدرتش نوصل للجواب الآن. عاود اكتب سؤالك بجملة واحدة: تسجيل حرفي، حجز، سعر، ولا دولة.",
          speech: "ما قدرتُ أن أصلَ إلى الجوابِ الآن. أعدْ كتابةَ سؤالِكَ بجملةٍ واحدة.",
        };
      }
    }
    if (state.config.kind === "time") {
      const local = localTimeAnswer(question);
      if (local) return local;
      return askServer(question, "time");
    }
    if (state.config.kind === "police") {
      const local = policeLocalAnswer(question);
      if (local) return local;
      try {
        const answer = await askServer(question, "police");
        if (/(مجاني|دفع|سعر|درس|تمرين|حرفي|حجز|دولة|عملة)/i.test(answer.text)) {
          return policeLocalAnswer("حماية") || answer;
        }
        return answer;
      } catch (_error) {
        return policeLocalAnswer("حماية");
      }
    }
    const mode = state.mode === "positive" ? "positive" : "lessons";
    try {
      return await askServer(question, mode);
    } catch (_error) {
      return {
        text: mode === "positive"
          ? "ما قدرتش نوصل للجواب الآن. عاود اكتب مشكلتك بجملة واحدة، وأنا نعاونك."
          : "ما قدرتش نوصل للجواب الآن. عاود اكتب الدرس أو التمرين، وأنا نحله معك.",
        speech: "ما قدرتُ أن أصلَ إلى الجوابِ الآن. أعدْ كتابةَ السؤالِ من فضلك.",
      };
    }
  }

  async function send() {
    if (!state || state.busy) return;
    const input = $(".kh-uc-compose textarea", state.root);
    if (!input) return;
    const question = String(input.value || "").trim();
    if (question.length < 2) return;
    input.value = "";
    input.style.height = `${input.dataset.khMin || 42}px`;
    setBusy(true);
    addRow("user", question);
    const typing = addTyping();
    try {
      const result = await answerFor(question);
      if (typing) typing.remove();
      addRow("bot", result.text, { speak: !result.alreadySpoken });
    } catch (_error) {
      if (typing) typing.remove();
      addRow("bot", "وقع خطأ صغير. عاود المحاولة بعد لحظة.", { speak: false });
    } finally {
      setBusy(false);
      scrollBottom();
      try { input.focus({ preventScroll: true }); } catch (_error) { /* ignore */ }
    }
  }

  function startMic() {
    if (!state) return;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const button = $(".kh-uc-mic", state.root);
    const input = $(".kh-uc-compose textarea", state.root);
    if (!Recognition) {
      addRow("bot", "الميكروفون ما متوفرش في هذا المتصفح. اكتب سؤالك هنا، وأنا نعاونك.", { speak: false });
      return;
    }
    if (state.recognition) {
      try { state.recognition.stop(); } catch (_error) { /* ignore */ }
      return;
    }
    const recognition = new Recognition();
    state.recognition = recognition;
    recognition.lang = String(pageLanguage()).startsWith("ar") ? "ar-DZ" : pageLanguage();
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    button?.classList.add("is-listening");
    recognition.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript || "";
      if (text && input) {
        input.value = text;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        send();
      }
    };
    recognition.onerror = () => addRow("bot", "ما سمعتش مليح. عاود قول سؤالك أو اكتبه.", { speak: false });
    recognition.onend = () => {
      state.recognition = null;
      button?.classList.remove("is-listening");
    };
    try { recognition.start(); } catch (_error) {
      state.recognition = null;
      button?.classList.remove("is-listening");
      addRow("bot", "ما قدرتش نفتح الميكروفون. اكتب سؤالك هنا.", { speak: false });
    }
  }

  function armCamera() {
    if (!state || !state.config.camera) return;
    const button = $(".kh-uc-camera", state.root);
    if (!button) return;
    button.hidden = false;
    button.addEventListener("click", () => {
      const fileInput = $("[data-kh-lesson-camera-input]") || $('[data-testid="panel-ai-helper-main"] input[type="file"][accept*="image"]');
      if (!fileInput) {
        addRow("bot", "أداة الكاميرا ما زالت تتحمّل. جرّب بعد لحظة.", { speak: false });
        return;
      }
      fileInput.click();
    });
    const attach = () => {
      const fileInput = $("[data-kh-lesson-camera-input]") || $('[data-testid="panel-ai-helper-main"] input[type="file"][accept*="image"]');
      if (!fileInput || fileInput.dataset.khUcCamera === "1") return false;
      fileInput.dataset.khUcCamera = "1";
      fileInput.addEventListener("change", () => {
        if (fileInput.files && fileInput.files.length) {
          addRow("user", "📷 صورة التمرين");
          state.awaitingImage = true;
        }
      });
      return true;
    };
    attach();
    if (!imageObserver) {
      imageObserver = new MutationObserver(() => {
        if (!state || !state.awaitingImage) return;
        const host = $("[data-kh-lesson-result]");
        const answer = host ? $(".kh-lesson-answer", host) : null;
        const text = clean(answer ? answer.textContent : "");
        if (!text) return;
        state.awaitingImage = false;
        addRow("bot", text, { speak: true });
      });
      imageObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
    window.setTimeout(attach, 900);
  }

  function markLegacy() {
    if (!state) return;
    if (state.config.kind === "lessons") {
      const panel = $('[data-testid="panel-ai-helper-main"]');
      if (panel) {
        panel.classList.add("kh-uc-legacy");
        $$("form", panel).forEach((node) => node.classList.add("kh-uc-hide"));
        $$(".grid.grid-cols-2.gap-2", panel).forEach((node) => node.classList.add("kh-uc-hide"));
        $$(".mt-3.flex.flex-wrap.gap-1\\.5", panel).forEach((node) => node.classList.add("kh-uc-hide"));
        $$('[data-testid="list-ai-replies"]', panel).forEach((node) => node.classList.add("kh-uc-hide"));
      }
      const hero = $("main > div.mb-6");
      if (hero) hero.classList.add("kh-uc-legacy-hero");
    }
    if (state.config.kind === "time") {
      const panel = $("#kh-time-pro");
      if (panel) panel.classList.remove("kh-uc-legacy");
    }
    if (state.config.kind === "police") {
      const panel = $("#kh-security-pro");
      if (panel) panel.classList.add("kh-uc-legacy");
    }
    if (state.config.kind === "service") {
      const main = $("main");
      if (main) main.classList.add("kh-uc-support-legacy");
    }
    if (location.pathname !== "/support") {
      document.querySelectorAll("main.kh-uc-support-legacy").forEach((main) => main.classList.remove("kh-uc-support-legacy"));
    }
  }

  function createChat(config) {
    const main = $("main");
    if (!main) return false;
    const root = document.createElement("section");
    root.id = "kh-uc";
    root.className = "kh-uc";
    root.setAttribute("data-kh-uc", config.key);
    root.setAttribute("data-kh-chat", config.key);
    root.setAttribute("aria-label", config.title);
    root.innerHTML = `
      <header class="kh-uc-head">
        <span class="kh-uc-avatar" aria-hidden="true">${ICON.bot}</span>
        <div class="kh-uc-title"><strong>${esc(config.title)}</strong><small>${esc(config.sub)}</small></div>
        <button type="button" class="kh-uc-stop" aria-label="أوقف الصوت" title="أوقف الصوت">${ICON.stop}</button>
      </header>
      ${config.modes ? `<div class="kh-uc-modes" role="group" aria-label="نوع المساعدة">
        <button type="button" data-kh-uc-mode="lessons" class="is-active">حل الدروس</button>
        <button type="button" data-kh-uc-mode="positive">حل المشاكل الإيجابية</button>
      </div>` : ""}
      <div class="kh-uc-log" role="log" aria-live="polite" aria-label="المحادثة"></div>
      <div class="kh-uc-compose" role="group" aria-label="كتابة الرسالة">
        <button type="button" class="kh-uc-camera" hidden aria-label="صوّر التمرين" title="صوّر التمرين">${ICON.camera}</button>
        <textarea rows="${config.key === "time-organizer" ? 2 : 1}" data-kh-min="${config.key === "time-organizer" ? 55 : 42}" inputmode="text" enterkeyhint="send" placeholder="${esc(config.placeholder)}" aria-label="${esc(config.placeholder)}"></textarea>
        <button type="button" class="kh-uc-mic" aria-label="قول بالصوت" title="قول بالصوت">${ICON.mic}</button>
        <button type="button" class="kh-uc-send" aria-label="أرسل" title="أرسل">${ICON.send}</button>
      </div>
      <p class="kh-uc-hint">اسمع كل جواب بصوت رجل، وأوقف وقت ما تحب.</p>`;
    main.insertBefore(root, main.firstElementChild);
    state = { config, root, history: [], busy: false, mode: currentMode(), awaitingImage: false, recognition: null };
    document.body.classList.add("kh-uc-page");
    if (state.mode === "positive") setMode("positive");
    $(".kh-uc-stop", root).addEventListener("click", stopSpeech);
    $(".kh-uc-send", root).addEventListener("click", send);
    $(".kh-uc-mic", root).addEventListener("click", startMic);
    const input = $(".kh-uc-compose textarea", root);
    input.addEventListener("input", () => {
      input.style.height = "auto";
      input.style.height = `${Math.min(112, Math.max(Number(input.dataset.khMin || 42), input.scrollHeight))}px`;
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        send();
      }
    });
    input.addEventListener("focus", () => {
      syncViewport();
      window.setTimeout(() => { syncViewport(); scrollBottom(); }, 320);
    });
    root.addEventListener("click", (event) => {
      const speak = event.target.closest("[data-kh-uc-speak]");
      if (speak) {
        event.preventDefault();
        speakText(speak.getAttribute("data-kh-uc-speak") || "");
        return;
      }
      if (event.target.closest("[data-kh-uc-stop]")) {
        event.preventDefault();
        stopSpeech();
        return;
      }
      const mode = event.target.closest("[data-kh-uc-mode]");
      if (mode) {
        event.preventDefault();
        setMode(mode.getAttribute("data-kh-uc-mode") || "lessons");
      }
    });
    addRow("bot", config.welcome, { speak: false, scroll: false });
    if (config.key === "support") armServiceGreeting(config);
    armCamera();
    markLegacy();
    syncViewport();
    return true;
  }

  function armServiceGreeting(config) {
    let done = false;
    try { done = sessionStorage.getItem("khadamati.serviceGreetingSpoken") === "1"; } catch (_error) { /* storage unavailable */ }
    if (done || window.__khadamatiGreetingSpoken) return;
    let fired = false;
    const fire = () => {
      if (fired) return;
      fired = true;
      try { sessionStorage.setItem("khadamati.serviceGreetingSpoken", "1"); } catch (_error) { /* storage unavailable */ }
      window.__khadamatiGreetingSpoken = true;
      if (autoSpeakOn()) speakText(config.welcome);
    };
    document.addEventListener("pointerdown", fire, { once: true, capture: true });
    document.addEventListener("keydown", fire, { once: true, capture: true });
  }

  function boot() {
    const config = configForPath();
    if (!config) {
      if (pathKey) {
        $("#kh-uc")?.remove();
        document.body.classList.remove("kh-uc-page");
        pathKey = "";
        state = null;
      }
      document.querySelectorAll("main.kh-uc-support-legacy").forEach((main) => main.classList.remove("kh-uc-support-legacy"));
      return;
    }
    if (pathKey === config.key && $("#kh-uc")) {
      const main = $("main");
      const root = $("#kh-uc");
      if (main && root && main.firstElementChild !== root && !(config.key === "time-organizer" && document.getElementById("kh-time-pro"))) main.insertBefore(root, main.firstElementChild);
      markLegacy();
      syncViewport();
      return;
    }
    pathKey = config.key;
    $("#kh-uc")?.remove();
    state = null;
    if (!createChat(config)) pathKey = "";
    markLegacy();
  }

  window.addEventListener("resize", syncViewport);
  window.addEventListener("orientationchange", () => window.setTimeout(syncViewport, 250));
  window.addEventListener("popstate", boot);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncViewport);
    window.visualViewport.addEventListener("scroll", syncViewport);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
  window.setInterval(boot, 900);
  window.setInterval(syncViewport, 1200);
})();
