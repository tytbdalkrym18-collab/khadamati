/* Khadamati professional time organizer: natural language plan, reminders, streak, weekly report. */
(() => {
  "use strict";

  const PLAN_KEY = "khadamati.pro.timePlan.v1";
  const PROFILE_KEY = "khadamati.pro.timeProfile.v1";
  const NATIVE_KEY = "khadamati.timeOrganizer.v1";
  const DAY = 86400000;
  const TYPE_META = {
    prayer: { label: "صلاة", icon: "🕌", color: "#0E7490" },
    study: { label: "دراسة", icon: "📚", color: "#7C3AED" },
    work: { label: "عمل", icon: "🛠️", color: "#C2410C" },
    rest: { label: "راحة", icon: "☕", color: "#15803D" },
    family: { label: "عائلة", icon: "🏠", color: "#BE123C" },
    custom: { label: "مهمة", icon: "✅", color: "#334155" },
  };

  let plan = [];
  let profile = { streak: 0, lastStreakDate: "", delays: 0, notifications: false };
  let busy = false;

  function $(selector, root = document) { return root.querySelector(selector); }
  function esc(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function dateKey(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function parseDate(key) { const [y, m, d] = String(key).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); }
  function addDays(d, n) { const copy = new Date(d.getTime()); copy.setDate(copy.getDate() + n); return copy; }
  function minutes(hhmm) { const [h, m] = String(hhmm || "00:00").split(":").map(Number); return (h || 0) * 60 + (m || 0); }
  function clock(total) { const v = ((Math.round(total) % 1440) + 1440) % 1440; return `${pad(Math.floor(v / 60))}:${pad(v % 60)}`; }
  function endClock(start, duration) { return clock(minutes(start) + Math.max(10, Number(duration) || 30)); }
  function durationText(item) { return `${item.start} → ${item.end}`; }
  function uid() { return `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; }

  function load() {
    try { plan = JSON.parse(localStorage.getItem(PLAN_KEY) || "[]"); } catch (_error) { plan = []; }
    if (!Array.isArray(plan)) plan = [];
    try { profile = { ...profile, ...JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}") }; } catch (_error) { /* ignore */ }
  }
  function save() {
    try { localStorage.setItem(PLAN_KEY, JSON.stringify(plan.slice(-250))); } catch (_error) { /* ignore */ }
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (_error) { /* ignore */ }
    writeIndexedDB(plan);
  }

  /* --------------------------------------------------------------- natural language */
  function normalizeArabic(value) {
    return String(value || "")
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
      .replace(/[إأآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/[ًٌٍَُِّْـ]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function clockFromText(raw, hint = "") {
    const text = normalizeArabic(raw);
    let match = text.match(/(?:من|from|de|desde|ab)\s*(\d{1,2})(?:\s*[:٫.]\s*(\d{2}))?/i);
    if (!match) match = text.match(/(?:الساعه|الساعة|على|ف|في|a|à|at)\s*(\d{1,2})(?:\s*[:٫.]\s*(\d{2}))?/i);
    if (!match) match = text.match(/(\d{1,2})\s*[:٫.]\s*(\d{2})/);
    if (!match) match = text.match(/\b(\d{1,2})\s*(?:لل|ل|du matin|am|pm|صباح|مساء|ليل|عشيه|فجر)/i);
    if (!match) return "";
    let hour = Number(match[1]);
    const minute = Number(match[2] || 0);
    if (!Number.isFinite(hour) || hour > 23 || minute > 59) return "";
    const lower = `${text} ${hint}`.toLowerCase();
    if (/(فجر|fajr|suhoor|سحور|صباح|morning|matin)/i.test(lower) && hour <= 12) hour = hour === 12 ? 0 : hour;
    else if (/(عشيه|مساء|ليل|evening|nuit|soir|pm)/i.test(lower) && hour < 12) hour += 12;
    return clock(hour * 60 + minute);
  }

  function clockNear(text, re, hint = "", before = 26, after = 34) {
    const match = String(text || "").match(re);
    if (!match || match.index == null) return "";
    const start = Math.max(0, match.index - Math.max(0, before));
    const end = Math.min(String(text).length, match.index + match[0].length + after);
    return clockFromText(String(text).slice(start, end), hint);
  }

  function dateFromText(text) {
    const q = normalizeArabic(text).toLowerCase();
    const today = new Date();
    if (/(غدوه|غدا|غداً|بكره|tomorrow|demain|mañana|morgen|domani|yarın)/i.test(q)) return dateKey(addDays(today, 1));
    if (/(بعد غد|after tomorrow|après-demain)/i.test(q)) return dateKey(addDays(today, 2));
    const weekdays = [
      [/(الأحد|الاحد|dimanche|sunday|domingo|sonntag|domenica|pazar)/i, 0],
      [/(الاثنين|الإثنين|lundi|monday|lunes|montag|lunedì|pazartesi)/i, 1],
      [/(الثلاثاء|mardi|tuesday|martes|dienstag|martedì|salı)/i, 2],
      [/(الأربعاء|الاربعاء|mercredi|wednesday|miércoles|mittwoch|mercoledì|çarşamba)/i, 3],
      [/(الخميس|jeudi|thursday|jueves|donnerstag|giovedì|perşembe)/i, 4],
      [/(الجمعة|vendredi|friday|viernes|freitag|venerdì|cuma)/i, 5],
      [/(السبت|samedi|saturday|sábado|samstag|sabato|cumartesi)/i, 6],
    ];
    for (const [re, day] of weekdays) {
      if (!re.test(q)) continue;
      let diff = (day - today.getDay() + 7) % 7;
      if (diff === 0) diff = 7;
      return dateKey(addDays(today, diff));
    }
    return dateKey(today);
  }

  function wantsWeekly(text) { return /(اسبوع|أسبوع|weekly|semaine|semana|woche|settimana|hafta)/i.test(normalizeArabic(text)); }
  function wantsReport(text) { return /(تقرير|حصيله|حصيلة|report|bilan|informe|bericht|rapporto|rapor)/i.test(normalizeArabic(text)); }
  function wantsToday(text) { return /(واش عندي|شنو عندي|برنامج اليوم|today|aujourd|hoy|heute|oggi|bugün)/i.test(normalizeArabic(text)); }

  function parsePlan(raw) {
    const text = normalizeArabic(raw);
    if (!text) return { missing: true, question: "اكتبلي الخطة: مثلاً «نوضني غدوة على 5 للفجر وبعدها راجع دروسي ساعة»." };
    if (wantsReport(text)) return { report: true };
    if (wantsWeekly(text) && !/(نوض|راجع|خدم|صلي|نرقد)/i.test(text)) return { weekly: true };
    if (wantsToday(text) && !/(نوض|راجع|خدم|صلي|نرقد)/i.test(text)) return { today: true };

    const items = [];
    const date = dateFromText(text);
    const globalClock = clockFromText(text);
    const hasAfter = /(وبعدها|وبعد|بعدها|ثم|and then|puis|después|danach|poi|sonra)/i.test(text);
    const sentences = text.split(/(?:وبعدها|وبعد|بعدها|ثم|and then|puis|después|danach|poi|sonra|،|,|\n)/i).map((x) => x.trim()).filter(Boolean);
    let cursor = globalClock ? minutes(globalClock) : null;

    function push(type, title, start, duration, note = "") {
      if (!start) return;
      const dur = Math.max(10, Number(duration) || 30);
      items.push({ id: uid(), title, type, date, start, end: endClock(start, dur), note, done: false, notified: false, snoozed: 0, createdAt: new Date().toISOString() });
      cursor = minutes(start) + dur;
    }

    const studyDur = /(نص ساعه|نصف ساعه|30\s*(?:دقيقه|min)|half an hour|demi-heure)/i.test(text) ? 30
      : /(ساعتين|2\s*(?:ساعات|hours|heures))/i.test(text) ? 120
        : /(ساعه|ساعة|hour|heure|hora|stunde|ora|saat)/i.test(text) ? 60 : 60;
    const workDur = /(8\s*(?:ساعات|hours|heures)|يوم كامل|full day)/i.test(text) ? 480 : 240;
    const sleepDur = /(8\s*(?:ساعات|hours|heures))/i.test(text) ? 480 : 420;

    // Main request: wake for Fajr then study.
    const hasFajr = /(فجر|fajr|صلاة الصبح|صلي الصبح)/i.test(text);
    const hasWake = /(نوضني|نوض|نفيق|استيقظ|wake|réveille|reveille|despierta|aufwachen|svegliami|uyandır)/i.test(text);
    const hasStudy = /(راجع|مراجعه|مراجعة|دروس|درس|study|révis|revis|repasar|lernen|ripassare|çalış)/i.test(text);
    const hasWork = /(خدم|عمل|work|travail|trabajo|arbeit|lavoro|iş)/i.test(text);
    const hasRest = /(ارتاح|راحه|راحة|rest|repos|descanso|pause|pausa|dinlen)/i.test(text);
    const hasSleep = /(نرقد|ننام|نوم|sleep|dormir|schlafen|dormire|uyu)/i.test(text);
    const hasFamily = /(عائله|عائلة|الدار|family|famille|familia|familie|famiglia|aile)/i.test(text);

    if (hasFajr || hasWake) {
      const start = clockNear(text, /(فجر|fajr|نوض|نفيق|wake|réveille|despierta|aufwachen|svegliami|uyandır)/i, "فجر") || globalClock;
      push("prayer", "صلاة الفجر والنهوض", start, 30, "نوض مبكر، توضأ، وصلّ الفجر");
    }
    if (hasStudy) {
      const own = clockNear(text, /(راجع|دروس|study|révis|revis|repasar|lernen|ripassare|çalış)/i, "", 0, 14);
      const start = own || (cursor != null ? clock(cursor) : "");
      push("study", "مراجعة الدروس", start, studyDur, "مراجعة مركزة بلا هاتف");
    }
    if (hasWork) {
      const own = clockNear(text, /(خدم|عمل|work|travail|trabajo|arbeit|lavoro|iş)/i, "", 0, 14);
      const range = text.match(/من\s*(\d{1,2})(?::(\d{2}))?\s*(?:حتى|حتي|إلى|الى|ل|to|until|jusqu|hasta|bis|fino|-)\s*(\d{1,2})(?::(\d{2}))?/i);
      let workDuration = workDur;
      if (range) {
        const a = Number(range[1]) * 60 + Number(range[2] || 0);
        let b = Number(range[3]) * 60 + Number(range[4] || 0);
        if (b <= a) b += 12 * 60;
        workDuration = Math.max(30, b - a);
      }
      push("work", "وقت العمل", own || (cursor != null ? clock(cursor + 10) : ""), workDuration, "عمل بتركيز مع راحة قصيرة");
    }
    if (hasRest) {
      const own = clockNear(text, /(ارتاح|راحه|راحة|rest|repos|descanso|pause|pausa|dinlen)/i, "", 0, 14);
      push("rest", "راحة قصيرة", own || (cursor != null ? clock(cursor + 5) : ""), 30, "تنفس، ماء، وابعد على الشاشة");
    }
    if (hasFamily) {
      const own = clockNear(text, /(عائله|عائلة|الدار|family|famille|familia|familie|famiglia|aile)/i, "", 0, 14);
      push("family", "وقت العائلة", own || (cursor != null ? clock(cursor + 5) : ""), 60, "وقت بلا هاتف مع العائلة");
    }
    if (hasSleep) {
      const own = clockNear(text, /(نرقد|ننام|نوم|sleep|dormir|schlafen|dormire|uyu)/i, "ليل", 0, 14);
      push("rest", "النوم", own || (cursor != null ? clock(cursor + 60) : ""), sleepDur, "نوم كافٍ باش تنوض نشيط");
    }

    if (!items.length) {
      return { missing: true, question: "فهمت أنك تحب خطة، بصح عطيني الوقت: «نوضني غدوة على 5 للفجر وبعدها راجع دروسي ساعة». وإذا الوقت ناقص، اكتبو ونجهزو." };
    }
    const hasClock = items.some((item) => item.start);
    if (!hasClock) return { missing: true, question: "الوقت ناقص. قول لي الساعة بالضبط: 5 للفجر؟ 8 للعمل؟ 11 للنوم؟" };
    return { items, date, text };
  }

  function conflictsFor(items) {
    const out = [];
    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        if (items[i].date !== items[j].date) continue;
        const a1 = minutes(items[i].start), a2 = minutes(items[i].end);
        const b1 = minutes(items[j].start), b2 = minutes(items[j].end);
        if (a1 < b2 && b1 < a2) out.push(`${items[i].title} (${items[i].start}–${items[i].end}) يتعارض مع ${items[j].title} (${items[j].start}–${items[j].end})`);
      }
    }
    return out;
  }

  function weeklyTemplate() {
    const items = [];
    const base = new Date();
    const template = [
      ["prayer", "صلاة الفجر", "05:00", 30],
      ["study", "مراجعة الدروس", "06:00", 60],
      ["work", "وقت العمل", "08:00", 240],
      ["rest", "راحة وغداء", "12:30", 60],
      ["family", "وقت العائلة", "18:00", 60],
      ["rest", "النوم", "23:00", 420],
    ];
    for (let d = 0; d < 7; d += 1) {
      const date = dateKey(addDays(base, d));
      for (const [type, title, start, dur] of template) {
        items.push({ id: uid(), title, type, date, start, end: endClock(start, dur), note: "خطة أسبوعية متوازنة", done: false, notified: false, snoozed: 0, createdAt: new Date().toISOString() });
      }
    }
    return items;
  }

  /* ------------------------------------------------------------------- storage */
  function writeIndexedDB(value) {
    try {
      const request = indexedDB.open("khadamati-time", 1);
      request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains("plan")) request.result.createObjectStore("plan"); };
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction("plan", "readwrite");
        tx.objectStore("plan").put(value, "current");
        tx.oncomplete = () => db.close();
      };
    } catch (_error) { /* IndexedDB unavailable */ }
  }

  function syncNative(items) {
    try {
      const current = JSON.parse(localStorage.getItem(NATIVE_KEY) || "[]");
      const list = Array.isArray(current) ? current : [];
      for (const item of items) {
        if (list.some((x) => x.id === item.id)) continue;
        list.unshift({
          id: item.id,
          role: "client",
          timeOfDay: item.start,
          label: item.title,
          category: item.type === "prayer" ? "prayer" : item.type === "work" ? "work" : item.type === "rest" ? "rest" : "custom",
          enabled: true,
          updatedAt: new Date().toISOString(),
        });
      }
      localStorage.setItem(NATIVE_KEY, JSON.stringify(list.slice(-100)));
    } catch (_error) { /* ignore */ }
  }

  /* --------------------------------------------------------------------- voice */
  function speak(text) {
    const value = String(text || "").replace(/[*_`#]/g, "").replace(/\s+/g, " ").trim();
    if (!value) return;
    try {
      if (typeof window.__khSpeakMale === "function") { window.__khStopEdge?.(); window.__khSpeakMale(value, "ar"); return; }
      const utterance = new SpeechSynthesisUtterance(value);
      utterance.lang = "ar-DZ";
      utterance.pitch = 0.8;
      utterance.rate = 0.94;
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    } catch (_error) { /* ignore */ }
  }
  function stopVoice() { try { window.__khStopEdge?.(); } catch (_error) { /* ignore */ } try { speechSynthesis.cancel(); } catch (_error) { /* ignore */ } }

  /* ------------------------------------------------------------------------ UI */
  function ensurePanel() {
    if (document.getElementById("kh-time-pro")) return;
    const main = document.querySelector("main");
    if (!main) return;
    const section = document.createElement("section");
    section.id = "kh-time-pro";
    section.className = "kh-time-pro";
    section.setAttribute("aria-labelledby", "kh-time-pro-title");
    section.innerHTML = `
      <div class="kh-time-head">
        <div class="kh-time-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 2h6"/></svg></div>
        <div class="kh-time-heading">
          <h2 id="kh-time-pro-title">مساعد نظم وقتي الاحترافي</h2>
          <p>اكتب أو قول بالدارجة: «نوضني غدوة على 5 للفجر وبعدها راجع دروسي ساعة». يبني الجدول، ينبّه بالصوت، ويتابع واش كملت.</p>
        </div>
        <span class="kh-time-badge">ذكي</span>
      </div>
      <div class="kh-time-composer">
        <label for="kh-time-input" class="sr-only">خطتك</label>
        <textarea id="kh-time-input" rows="2" placeholder="مثال: نوضني غدوة على 5 للفجر وبعدها راجع دروسي ساعة"></textarea>
        <div class="kh-time-actions">
          <button type="button" class="kh-time-btn ghost" id="kh-time-mic" aria-label="قول خطتك بالصوت">🎙️ قول</button>
          <button type="button" class="kh-time-btn primary" id="kh-time-plan">✨ رتّب لي</button>
          <button type="button" class="kh-time-btn ghost" id="kh-time-report">📊 تقرير الأسبوع</button>
          <button type="button" class="kh-time-btn ghost" id="kh-time-stop" aria-label="أوقف الصوت">⏹ أوقف الصوت</button>
        </div>
      </div>
      <div id="kh-time-reply" class="kh-time-reply" role="status" aria-live="polite"></div>
      <div class="kh-time-chips" id="kh-time-chips">
        <button type="button" data-kh-time-fill="نوضني غدوة على 5 للفجر وبعدها راجع دروسي ساعة">فجر + مراجعة</button>
        <button type="button" data-kh-time-fill="خطة أسبوعية">خطة أسبوعية</button>
        <button type="button" data-kh-time-fill="واش عندي اليوم؟">واش عندي اليوم؟</button>
        <button type="button" data-kh-time-fill="تقرير الأسبوع">تقرير الأسبوع</button>
      </div>
      <div class="kh-time-meta">
        <span id="kh-time-streak">🔥 السلسلة: 0 يوم</span>
        <button type="button" id="kh-time-notify">🔔 فعّل إشعارات PWA</button>
      </div>
      <div id="kh-time-conflicts" class="kh-time-conflicts" role="alert"></div>
      <div id="kh-time-list" class="kh-time-list"></div>
      <div id="kh-time-weekly" class="kh-time-weekly" hidden></div>
    `;
    main.insertBefore(section, main.firstElementChild);
    bindPanel(section);
    render();
  }

  function bindPanel(root) {
    $("#kh-time-plan", root).addEventListener("click", createFromInput);
    $("#kh-time-report", root).addEventListener("click", showReport);
    $("#kh-time-stop", root).addEventListener("click", stopVoice);
    $("#kh-time-mic", root).addEventListener("click", startMic);
    $("#kh-time-notify", root).addEventListener("click", enableNotifications);
    $("#kh-time-chips", root).addEventListener("click", (event) => {
      const button = event.target.closest("[data-kh-time-fill]");
      if (!button) return;
      $("#kh-time-input", root).value = button.getAttribute("data-kh-time-fill") || "";
      createFromInput();
    });
    $("#kh-time-list", root).addEventListener("click", (event) => {
      const done = event.target.closest("[data-kh-time-done]");
      const snooze = event.target.closest("[data-kh-time-snooze]");
      const remove = event.target.closest("[data-kh-time-remove]");
      const speakButton = event.target.closest("[data-kh-time-speak]");
      if (done) markDone(done.getAttribute("data-kh-time-done"));
      if (snooze) snoozeItem(snooze.getAttribute("data-kh-time-snooze"));
      if (remove) removeItem(remove.getAttribute("data-kh-time-remove"));
      if (speakButton) speak(speakButton.getAttribute("data-kh-time-speak") || "");
    });
    $("#kh-time-input", root).addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); createFromInput(); }
    });
  }

  function reply(text, options = {}) {
    const box = $("#kh-time-reply");
    if (box) {
      box.textContent = text;
      box.classList.toggle("is-warn", !!options.warn);
    }
    if (options.speak !== false) speak(text);
  }

  function createFromInput() {
    if (busy) return;
    const input = $("#kh-time-input");
    const text = String(input?.value || "").trim();
    if (!text) { reply("اكتبلي خطتك الأولى، مثلاً: نوضني غدوة على 5 للفجر وبعدها راجع دروسي ساعة.", { warn: true }); return; }
    busy = true;
    try {
      if (wantsReport(text)) { showReport(); return; }
      if (wantsToday(text)) { showToday(); return; }
      const parsed = parsePlan(text);
      if (parsed.report) { showReport(); return; }
      if (parsed.today) { showToday(); return; }
      if (parsed.missing) { reply(parsed.question, { warn: true }); return; }
      let items = parsed.items;
      if (parsed.weekly) items = weeklyTemplate();
      const conflicts = conflictsFor(items);
      plan = [...plan.filter((item) => !items.some((x) => x.id === item.id)), ...items].slice(-250);
      syncNative(items);
      save();
      render();
      const summary = items.slice(0, 4).map((item) => `${item.start} ${item.title}`).join(" • ");
      const message = conflicts.length
        ? `جهزت ${items.length} مواعيد. لكن كاين تعارض: ${conflicts[0]}. تحب نعدّل الوقت؟`
        : `جهزت ${items.length} مواعيد: ${summary}. رح يذكّرك التطبيق بالصوت في الوقت المناسب. تحب نزيد حاجة أخرى ولا نعدّل؟`;
      reply(message, { warn: conflicts.length > 0 });
      scheduleReminderCheck();
    } finally {
      busy = false;
      if (input) input.value = "";
    }
  }

  function showToday() {
    const today = dateKey();
    const items = plan.filter((item) => item.date === today).sort((a, b) => minutes(a.start) - minutes(b.start));
    if (!items.length) { reply("ما عندكش مواعيد مسجلة اليوم. اكتبلي خطة وأنا نجهزها.", { warn: true }); return; }
    reply(`برنامج اليوم: ${items.map((item) => `${item.start} ${item.title}`).join(" • ")}. ${items.filter((i) => i.done).length}/${items.length} مكتمل.`);
  }

  function showReport() {
    const weekly = $("#kh-time-weekly");
    if (!weekly) return;
    const start = addDays(new Date(), -6);
    const startKey = dateKey(start);
    const items = plan.filter((item) => item.date >= startKey && item.date <= dateKey());
    const done = items.filter((item) => item.done).length;
    const total = items.length;
    const missed = items.filter((item) => !item.done && item.date < dateKey()).length;
    const percent = total ? Math.round((done / total) * 100) : 0;
    const byDay = {};
    items.forEach((item) => { byDay[item.date] = byDay[item.date] || { done: 0, total: 0 }; byDay[item.date].total += 1; if (item.done) byDay[item.date].done += 1; });
    const best = Object.entries(byDay).sort((a, b) => (b[1].done / b[1].total) - (a[1].done / a[1].total))[0];
    const suggestion = profile.delays >= 2
      ? "لاحظت أنك تأخرت أكثر من مرة. جرّب تنوض 10 دقائق قبل، وحط المراجعة مباشرة بعد الصلاة."
      : "حافظ على نفس الوقت كل يوم؛ الانتظام أهم من الكمية.";
    weekly.hidden = false;
    weekly.innerHTML = `
      <div class="kh-time-weekly-head"><strong>تقرير آخر 7 أيام</strong><span>${percent}%</span></div>
      <div class="kh-time-bar"><i style="width:${percent}%"></i></div>
      <p>${done} مكتمل من ${total} • ${missed} فات • السلسلة ${profile.streak} يوم.</p>
      <p>${best ? `أحسن يوم: ${esc(best[0])} (${best[1].done}/${best[1].total}).` : "ما زال ما كملتش مواعيد هذا الأسبوع."}</p>
      <p class="kh-time-tip">${esc(suggestion)}</p>
    `;
    reply(`تقرير الأسبوع: ${done} من ${total} مكتمل، ${missed} فات، والسلسلة ${profile.streak} يوم. ${suggestion}`);
  }

  function render() {
    const list = $("#kh-time-list");
    if (!list) return;
    const today = dateKey();
    const items = plan.slice().sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    const upcoming = items.filter((item) => item.date >= today).slice(0, 30);
    if (!upcoming.length) {
      list.innerHTML = `<div class="kh-time-empty"><strong>ما زال ما عندكش خطة.</strong><span>اكتب جملة واحدة فوق، وأنا نبني لك الجدول والتذكير.</span></div>`;
    } else {
      list.innerHTML = upcoming.map((item) => {
        const meta = TYPE_META[item.type] || TYPE_META.custom;
        return `<article class="kh-time-item ${item.done ? "is-done" : ""}" style="--kh-time-color:${meta.color}">
          <div class="kh-time-item-time"><strong>${esc(item.start)}</strong><small>${esc(item.end)}</small></div>
          <div class="kh-time-item-body">
            <div class="kh-time-item-title"><span aria-hidden="true">${meta.icon}</span><strong>${esc(item.title)}</strong><span class="kh-time-pill">${meta.label}</span></div>
            <small>${esc(item.date)} • ${esc(item.note || "تذكير بالصوت")}</small>
            <div class="kh-time-item-actions">
              <button type="button" data-kh-time-done="${esc(item.id)}">${item.done ? "✅ تم" : "✓ كملت"}</button>
              <button type="button" data-kh-time-snooze="${esc(item.id)}">⏰ +5 دقائق</button>
              <button type="button" data-kh-time-speak="${esc(`${item.title} في ${item.start}`)}">🔊 اسمع</button>
              <button type="button" data-kh-time-remove="${esc(item.id)}" aria-label="حذف">🗑</button>
            </div>
          </div>
        </article>`;
      }).join("");
    }
    const streak = $("#kh-time-streak");
    if (streak) streak.textContent = `🔥 السلسلة: ${profile.streak || 0} يوم`;
    const conflicts = conflictsFor(plan.filter((item) => item.date === today));
    const box = $("#kh-time-conflicts");
    if (box) {
      box.textContent = conflicts.length ? `⚠️ تعارض: ${conflicts[0]}` : "";
      box.hidden = !conflicts.length;
    }
    const notify = $("#kh-time-notify");
    if (notify) notify.textContent = profile.notifications ? "🔔 الإشعارات مفعّلة" : "🔔 فعّل إشعارات PWA";
  }

  function markDone(id) {
    const item = plan.find((x) => x.id === id);
    if (!item) return;
    item.done = true;
    item.doneAt = new Date().toISOString();
    const today = dateKey();
    const todayItems = plan.filter((x) => x.date === today);
    if (todayItems.length && todayItems.every((x) => x.done) && profile.lastStreakDate !== today) {
      const yesterday = dateKey(addDays(new Date(), -1));
      profile.streak = profile.lastStreakDate === yesterday ? Number(profile.streak || 0) + 1 : 1;
      profile.lastStreakDate = today;
    }
    save();
    render();
    reply("برافو عليك، كملت المهمة. خطوة صغيرة كل يوم تصنع فرق كبير. تحب نكملو في اللي بعدها؟");
  }

  function snoozeItem(id) {
    const item = plan.find((x) => x.id === id);
    if (!item) return;
    const duration = Math.max(10, minutes(item.end) - minutes(item.start));
    item.start = clock(minutes(item.start) + 5);
    item.end = endClock(item.start, duration);
    item.snoozed = Number(item.snoozed || 0) + 1;
    item.notified = false;
    profile.delays = Number(profile.delays || 0) + 1;
    save();
    render();
    reply(`غفوة 5 دقائق. ${profile.delays >= 2 ? "لاحظت أنك تأخرت أكثر من مرة؛ جرّب غدوة تنوض 10 دقائق قبل." : "خذ نفساً وارجع للمهمة."}`);
    scheduleReminderCheck();
  }

  function removeItem(id) {
    plan = plan.filter((item) => item.id !== id);
    save();
    render();
    reply("حذفت هذا الموعد من خطتك.");
  }

  function startMic() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const button = $("#kh-time-mic");
    if (!Recognition) { reply("الميكروفون ما متوفرش في هذا المتصفح. اكتب الخطة في الخانة، وأنا نجهزها.", { warn: true }); return; }
    const recognition = new Recognition();
    recognition.lang = "ar-DZ";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    button?.classList.add("is-listening");
    recognition.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript || "";
      if (text) { $("#kh-time-input").value = text; createFromInput(); }
    };
    recognition.onerror = () => reply("ما سمعتش مليح. عاود قول الخطة أو اكتبها.", { warn: true });
    recognition.onend = () => button?.classList.remove("is-listening");
    try { recognition.start(); } catch (_error) { button?.classList.remove("is-listening"); reply("ما قدرتش نفتح الميكروفون. اكتب الخطة.", { warn: true }); }
  }

  async function enableNotifications() {
    if (!("Notification" in window)) { reply("هذا المتصفح ما يدعمش الإشعارات. التذكير الصوتي داخل التطبيق يخدم.", { warn: true }); return; }
    const permission = await Notification.requestPermission();
    profile.notifications = permission === "granted";
    save();
    render();
    if (permission !== "granted") { reply("ما عطيتش الإذن. تقدر تفعّلو من إعدادات المتصفح، والتذكير داخل التطبيق يبقى يخدم.", { warn: true }); return; }
    try {
      const reg = await navigator.serviceWorker.ready;
      if ("periodicSync" in reg) await reg.periodicSync.register("khadamati-time-check", { minInterval: 15 * 60 * 1000 });
      reg.showNotification("خدماتي · نظم وقتي", { body: "الإشعارات مفعّلة. رح نذكّرك بمواعيدك بالصوت.", icon: "/icon-192.png", badge: "/icon-192.png", tag: "khadamati-time-on" });
    } catch (_error) { /* optional */ }
    reply("الإشعارات مفعّلة. غادي يوصلك تنبيه في وقت المهمة، حتى إذا كان التطبيق في الخلفية على الأجهزة اللي تدعم PWA.");
    scheduleReminderCheck();
  }

  function notifyItem(item) {
    const body = `${item.title} · ${item.start}–${item.end}`;
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        navigator.serviceWorker?.ready.then((reg) => reg.showNotification("خدماتي · حان الوقت", {
          body,
          icon: "/icon-192.png",
          badge: "/icon-192.png",
          tag: item.id,
          data: { url: "/time-organizer" },
        })).catch(() => new Notification("خدماتي · حان الوقت", { body, icon: "/icon-192.png" }));
      }
    } catch (_error) { /* ignore */ }
    reply(`⏰ حان وقت: ${item.title} (${item.start}). ${item.type === "study" ? "ركز 25 دقيقة وبعدها راحة 5." : "خطوة صغيرة، وربي يعاونك."}`);
    speak(`حان وقت ${item.title}. ${item.type === "study" ? "ركز خمسة وعشرين دقيقة، وبعدها راحة قصيرة." : "خطوة صغيرة، وربي يعاونك."}`);
  }

  let reminderTimer = null;
  function scheduleReminderCheck() {
    if (reminderTimer) return;
    reminderTimer = window.setInterval(checkDue, 20000);
    checkDue();
  }
  function checkDue() {
    const now = new Date();
    const today = dateKey(now);
    const current = now.getHours() * 60 + now.getMinutes();
    let changed = false;
    for (const item of plan) {
      if (item.date !== today || item.done || item.notified) continue;
      if (current >= minutes(item.start) && current <= minutes(item.end) + 30) {
        item.notified = true;
        changed = true;
        notifyItem(item);
      }
    }
    if (changed) save();
  }

  function boot() {
    load();
    ensurePanel();
    if (!plan.length) {
      // Keep the native form as-is; the professional panel starts empty and ready.
    }
    scheduleReminderCheck();
    setInterval(() => {
      if (location.pathname === "/time-organizer") ensurePanel();
    }, 1500);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();

  window.__khTimePro = { parsePlan, plan: () => plan, render, createFromInput };
})();
