/* Khadamati professional time organizer: natural language week, loud alarms, weekly report. */
(() => {
  "use strict";

  const PLAN_KEY = "khadamati.pro.timePlan.v1";
  const PROFILE_KEY = "khadamati.pro.timeProfile.v1";
  const NATIVE_KEY = "khadamati.timeOrganizer.v1";
  const SOUND_KEY = "khadamati.pro.timeSound.v1";
  const CUSTOM_SOUND_KEY = "khadamati.pro.timeCustomSound.v1";
  const DAY_MS = 86400000;
  const DAY_NAMES = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const DAY_SHORT = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
  const TYPE_META = {
    prayer: { label: "صلاة", icon: "🕌", color: "#0E7490" },
    study: { label: "دراسة", icon: "📚", color: "#7C3AED" },
    work: { label: "عمل", icon: "🛠️", color: "#C2410C" },
    rest: { label: "راحة", icon: "☕", color: "#15803D" },
    family: { label: "عائلة", icon: "🏠", color: "#BE123C" },
    custom: { label: "مهمة", icon: "✅", color: "#334155" },
  };
  const SOUND_LIBRARY = [
    { id: "fajr", name: "نشيد الفجر", icon: "🌅", notes: [392, 523, 659, 523, 587, 523, 392] },
    { id: "sabah", name: "نشيد الصباح", icon: "🌤️", notes: [523, 659, 784, 659, 587, 659, 523] },
    { id: "himma", name: "نشيد الهمة", icon: "🔥", notes: [440, 554, 659, 554, 494, 554, 440] },
    { id: "adhan", name: "أذان مبارك", icon: "🕌", notes: [330, 392, 440, 392, 349, 392, 294] },
    { id: "oud", name: "عود جزائري", icon: "🎵", notes: [392, 466, 523, 466, 440, 466, 392] },
    { id: "bell", name: "جرس واضح", icon: "🔔", notes: [880, 660, 880, 660, 990, 660] },
    { id: "siren", name: "إنذار قوي", icon: "🚨", notes: [740, 990, 740, 990, 740, 990] },
  ];
  const TIME_SKY = [
    { id: "sunrise", image: "/backgrounds/desert.webp", tone: "sunrise" },
    { id: "morning", image: "/backgrounds/city.webp", tone: "morning" },
    { id: "work", image: "/backgrounds/craftsmen.webp", tone: "work" },
    { id: "study", image: "/backgrounds/study.webp", tone: "study" },
    { id: "sunset", image: "/backgrounds/sea.webp", tone: "sunset" },
    { id: "night", image: "/backgrounds/night.webp", tone: "night" },
    { id: "nature", image: "/backgrounds/mountains.webp", tone: "nature" },
    { id: "world", image: "/backgrounds/world.webp", tone: "world" },
  ];

  let plan = [];
  let profile = { streak: 0, lastStreakDate: "", delays: 0, notifications: false, soundId: "fajr" };
  let busy = false;
  let selectedDay = new Date().getDay();
  let editingId = "";
  let activeAlarm = null;
  let alarmSpeechTimer = null;
  let alarmSoundTimer = null;
  let audioContext = null;
  let activeAudioNodes = [];
  let activeAudioElement = null;
  let skyTimer = null;
  let skyIndex = 0;
  let skyLayers = [];

  function $(selector, root = document) { return root.querySelector(selector); }
  function esc(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function dateKey(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function parseDate(key) { const [y, m, d] = String(key).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); }
  function addDays(d, n) { const copy = new Date(d.getTime()); copy.setDate(copy.getDate() + n); return copy; }
  function minutes(hhmm) { const [h, m] = String(hhmm || "00:00").split(":").map(Number); return (h || 0) * 60 + (m || 0); }
  function clock(total) { const v = ((Math.round(total) % 1440) + 1440) % 1440; return `${pad(Math.floor(v / 60))}:${pad(v % 60)}`; }
  function endClock(start, duration) { return clock(minutes(start) + Math.max(10, Number(duration) || 30)); }
  function uid() { return `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; }
  function dayLabel(date) { return `${DAY_NAMES[date.getDay()]} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`; }

  function load() {
    try { plan = JSON.parse(localStorage.getItem(PLAN_KEY) || "[]"); } catch (_error) { plan = []; }
    if (!Array.isArray(plan)) plan = [];
    try { profile = { ...profile, ...JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}") }; } catch (_error) { /* ignore */ }
    try { const savedSound = localStorage.getItem(SOUND_KEY); if (savedSound) profile.soundId = savedSound; } catch (_error) { /* ignore */ }
  }
  function save() {
    try { localStorage.setItem(PLAN_KEY, JSON.stringify(plan.slice(-400))); } catch (_error) { /* ignore */ }
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (_error) { /* ignore */ }
    try { localStorage.setItem(SOUND_KEY, profile.soundId || "fajr"); } catch (_error) { /* ignore */ }
    writeIndexedDB(plan);
  }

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

  function readIndexedDB() {
    return new Promise((resolve) => {
      try {
        const request = indexedDB.open("khadamati-time", 1);
        request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains("plan")) request.result.createObjectStore("plan"); };
        request.onerror = () => resolve([]);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction("plan", "readonly");
          const get = tx.objectStore("plan").get("current");
          get.onsuccess = () => resolve(Array.isArray(get.result) ? get.result : []);
          get.onerror = () => resolve([]);
          tx.oncomplete = () => db.close();
        };
      } catch (_error) { resolve([]); }
    });
  }

  function mergeIndexedDB() {
    readIndexedDB().then((stored) => {
      if (!Array.isArray(stored) || !stored.length) return;
      let changed = false;
      if (!plan.length) { plan = stored; changed = true; }
      else {
        for (const saved of stored) {
          const item = plan.find((entry) => entry.id === saved.id);
          if (!item) { plan.push(saved); changed = true; continue; }
          if (saved.done && !item.done) { item.done = true; changed = true; }
          if (Number(saved.snoozed || 0) > Number(item.snoozed || 0)) {
            item.start = saved.start;
            item.snoozed = saved.snoozed;
            item.notified = false;
            changed = true;
          }
        }
      }
      if (changed) { save(); render(); }
    });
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

  /* ------------------------------------------------------------- language */
  function normalize(value) {
    return String(value || "")
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
      .replace(/[إأآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/[ًٌٍَُِّْـ]/g, "")
      .replace(/[’']/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  const NUMBER_WORDS = [
    ["واحد|وحده|one|un|une|uno|eins|bir", 1],
    ["اثنين|اثنان|جوج|two|deux|dos|zwei|due|iki", 2],
    ["ثلاثه|تلاته|three|trois|tres|drei|tre|uc", 3],
    ["اربعه|ربعه|four|quatre|cuatro|vier|quattro|dort", 4],
    ["خمسه|five|cinq|cinco|funf|cinque|bes", 5],
    ["سته|six|seis|sechs|sei|alti", 6],
    ["سبعه|سابعه|seven|sept|siete|sieben|sette|yedi", 7],
    ["ثمانيه|تمنيه|ثمنيه|ثامنه|eight|huit|ocho|acht|otto|sekiz", 8],
    ["تسعه|تاسعه|nine|neuf|nueve|neun|nove|dokuz", 9],
    ["عشره|عاشره|ten|dix|diez|zehn|dieci|on", 10],
    ["احداش|حداش|eleven|onze|once|elf|undici|onbir", 11],
    ["طناش|اثناش|twelve|douze|doce|zwolf|dodici|oniki", 12],
    ["عشرين|twenty|vingt|veinte|zwanzig|venti|yirmi", 20],
  ];

  function wordsToDigits(value) {
    let text = normalize(value);
    for (const [words, number] of NUMBER_WORDS) {
      const regex = new RegExp(`(^|[\\s،,.;:!?])(?:ال)?(?:${words})(?=$|[\\s،,.;:!?]|ونص|و\\s*نص|والربع|و\\s*ربع|وثلث|و\\s*ثلث|الا\\s*ربع)`, "g");
      text = text.replace(regex, (match, prefix) => `${prefix}${number}`);
    }
    return text;
  }

  function parseClock(raw) {
    const text = wordsToDigits(raw);
    const now = new Date();
    const relative = text.match(/(?:بعد|after|dans|in)\s*(نص\s*ساعه|نصف\s*ساعه|ساعه|(\d{1,2})\s*(?:دقيقه|دقايق|دقيقة|min|minutes?))/i);
    if (relative) {
      let add = 60;
      if (/نص\s*ساعه|نصف\s*ساعه/.test(relative[1])) add = 30;
      else if (relative[2]) add = Number(relative[2]) || 0;
      return { time: clock(now.getHours() * 60 + now.getMinutes() + add), relative: true };
    }

    let match = text.match(/(\d{1,2})\s*[:hH٫.]\s*(\d{2})/);
    if (!match) match = text.match(/(\d{1,2})\s*(?:h|سا|ساعه|ساعة|ساعت|hour|heures?|o'?clock)/i);
    if (!match) match = text.match(/(?:علي|على|في|ف|a|à|at|on)\s*(\d{1,2})(?:\s*(?:و|and)?\s*(\d{1,2}))?/i);
    if (!match) match = text.match(/\b(\d{1,2})\b/);
    if (!match) return { time: "", relative: false };

    let hour = Number(match[1]);
    let minute = Number(match[2] || 0);
    if (!Number.isFinite(hour) || hour > 23 || minute > 59) return { time: "", relative: false };
    const tail = text.slice(match.index || 0, (match.index || 0) + match[0].length + 22);
    if (/(?:الا|إلا)\s*ربع/.test(tail)) minute = 45;
    else if (/ونص|والنص|نصف|thirty|half|et demie|y media|halb/i.test(tail)) minute = 30;
    else if (/وربع|والربع|fifteen|quarter|et quart|cuarto/i.test(tail)) minute = 15;
    else if (/وثلث|والثلث|twenty|vingt/i.test(tail)) minute = 20;
    else if (/forty[-\s]?five|quarante[-\s]?cinq|cuarenta[-\s]?cinco/i.test(tail)) minute = 45;

    if (/(عشيه|عشية|مسا|مساء|ليل|evening|night|pm|soir|nuit)/i.test(text) && hour < 12) hour += 12;
    else if (/(فجر|صباح|صبح|morning|matin|am)/i.test(text) && hour === 12) hour = 0;
    return { time: clock(hour * 60 + minute), relative: false };
  }

  function dateFromText(text) {
    const q = normalize(text);
    const today = new Date();
    if (/(غدوه|غدا|غداً|بكره|tomorrow|demain|mañana|morgen|domani|yarın)/i.test(q)) return { date: dateKey(addDays(today, 1)), explicit: true };
    if (/(بعد غد|after tomorrow|après-demain)/i.test(q)) return { date: dateKey(addDays(today, 2)), explicit: true };
    if (/(اليوم|today|aujourd|hoy|heute|oggi|bugün)/i.test(q)) return { date: dateKey(today), explicit: true };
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
      return { date: dateKey(addDays(today, diff)), explicit: true };
    }
    return { date: dateKey(today), explicit: false };
  }

  function repeatFromText(text) {
    const q = normalize(text);
    if (/(كل يوم|كل الايام|كل الأيام|every day|daily|chaque jour|tous les jours|todos los dias|jeden tag)/i.test(q)) return "daily";
    if (/(كل اسبوع|كل أسبوع|weekly|chaque semaine|semanal|cada semana)/i.test(q)) return "weekly";
    return "once";
  }

  function activityFromText(text) {
    const q = normalize(text);
    if (/(فجر|fajr)/i.test(q)) return { title: "صلاة الفجر", type: "prayer", note: "نوض مبكر، توضأ، وصلّ الفجر" };
    if (/(نوض|نفيق|نستيقظ|استيقظ|wake|réveil|reveil|despierta|aufwachen|svegliami|uyandır)/i.test(q)) return { title: "النهوض", type: "custom", note: "نوض بكري وابدأ نهارك بنشاط" };
    if (/(راجع|مراجعه|مراجعة|دروس|درس|study|révis|revis|repasar|lernen|ripassare|çalış)/i.test(q)) return { title: "مراجعة الدروس", type: "study", note: "مراجعة مركزة بلا هاتف" };
    if (/(خدم|عمل|work|travail|trabajo|arbeit|lavoro|iş)/i.test(q)) return { title: "الخدمة", type: "work", note: "عمل بتركيز مع راحة قصيرة" };
    if (/(نرقد|ننام|نوم|sleep|dormir|schlafen|dormire|uyu)/i.test(q)) return { title: "النوم", type: "rest", note: "نوم كافٍ باش تنوض نشيط" };
    if (/(ارتاح|راحه|راحة|rest|repos|descanso|pause|pausa|dinlen)/i.test(q)) return { title: "راحة قصيرة", type: "rest", note: "تنفس، ماء، وابعد على الشاشة" };
    if (/(عائله|عائلة|الدار|family|famille|familia|familie|famiglia|aile)/i.test(q)) return { title: "وقت العائلة", type: "family", note: "وقت بلا هاتف مع العائلة" };
    if (/(فطور|غدا|عشا|ماكله|اكل|eat|manger|comer|essen|mangiare|yemek)/i.test(q)) return { title: "الماكلة", type: "custom", note: "وجبة هادئة بلا شاشة" };
    if (/(صلي|صلاة|pray|prière|priere|rezar|beten|pregare|namaz)/i.test(q)) return { title: "الصلاة", type: "prayer", note: "صلاتك في وقتها" };
    return null;
  }

  function durationFor(activity, text) {
    const q = normalize(text);
    const range = q.match(/من\s*(\d{1,2})(?::(\d{2}))?\s*(?:حتي|حتى|إلى|الى|ل|to|until|jusqu|hasta|bis|fino|-)\s*(\d{1,2})(?::(\d{2}))?/i);
    if (range && activity.type === "work") {
      const a = Number(range[1]) * 60 + Number(range[2] || 0);
      let b = Number(range[3]) * 60 + Number(range[4] || 0);
      if (b <= a) b += 12 * 60;
      return Math.max(30, b - a);
    }
    if (/(نص ساعه|نصف ساعه|30\s*(?:دقيقه|min)|half an hour|demi-heure)/i.test(q)) return 30;
    if (/(ساعتين|2\s*(?:ساعات|hours|heures))/i.test(q)) return 120;
    if (/(8\s*(?:ساعات|hours|heures)|يوم كامل|full day)/i.test(q)) return 480;
    if (activity.type === "work") return 240;
    if (activity.type === "rest" && activity.title === "النوم") return 420;
    if (activity.type === "study") return 60;
    return 30;
  }

  function buildItems(request) {
    const base = parseDate(request.date);
    const count = request.repeat === "daily" ? 7 : 1;
    const items = [];
    for (let index = 0; index < count; index += 1) {
      const date = dateKey(addDays(base, index));
      items.push({
        id: uid(),
        title: request.activity.title,
        type: request.activity.type,
        date,
        start: request.time,
        end: endClock(request.time, request.duration),
        note: request.activity.note,
        repeat: request.repeat,
        done: false,
        notified: false,
        snoozed: 0,
        createdAt: new Date().toISOString(),
      });
    }
    return items;
  }

  function parseRequest(raw) {
    const text = String(raw || "").trim();
    if (!text) return { missing: true, question: "اكتبلي خطتك: مثلاً «نوضني على السبعة ونص كل يوم»." };
    const parsedTime = parseClock(text);
    const activity = activityFromText(text);
    if (!parsedTime.time && !activity) return { missing: true, question: "ما فهمتش الوقت ولا النشاط. قول مثلاً: «نوضني على السبعة ونص» ولا «راجع الدروس على 18:00»." };
    if (!parsedTime.time) return { missing: true, question: `فهمت «${activity.title}». عطيني الوقت: 7، 07:00، السبعة، السبعة ونص، ولا 8h.` };
    if (!activity) return { missing: true, question: `فهمت الوقت ${parsedTime.time}. واش النشاط اللي ننبهك عليه؟ مثلاً: نوض، راجع، خدم، صلي، ارتاح.` };
    const dateInfo = dateFromText(text);
    const repeat = repeatFromText(text);
    let date = dateInfo.date;
    if (!dateInfo.explicit && repeat === "daily") {
      date = dateKey(weekStart());
    } else if (!dateInfo.explicit && parsedTime.relative && minutes(parsedTime.time) < new Date().getHours() * 60 + new Date().getMinutes()) {
      date = dateKey(addDays(new Date(), 1));
    } else if (!dateInfo.explicit && !parsedTime.relative && minutes(parsedTime.time) <= new Date().getHours() * 60 + new Date().getMinutes()) {
      date = dateKey(addDays(new Date(), 1));
    }
    const request = {
      text,
      time: parsedTime.time,
      relative: parsedTime.relative,
      date,
      repeat,
      activity,
      duration: durationFor(activity, text),
    };
    return { ...request, items: buildItems(request) };
  }

  function wantsWeekly(text) { return /(اسبوع|أسبوع|weekly|semaine|semana|woche|settimana|hafta)/i.test(normalize(text)); }
  function wantsReport(text) { return /(تقرير|حصيله|حصيلة|report|bilan|informe|bericht|rapporto|rapor)/i.test(normalize(text)); }
  function wantsToday(text) { return /(واش عندي|شنو عندي|برنامج اليوم|today|aujourd|hoy|heute|oggi|bugün)/i.test(normalize(text)); }

  function parsePlan(raw) {
    const text = normalize(raw);
    if (!text) return { missing: true, question: "اكتبلي الخطة: مثلاً «نوضني غدوة على 5 للفجر وبعدها راجع دروسي ساعة»." };
    if (wantsReport(text)) return { report: true };
    if (wantsWeekly(text) && !parseClock(text).time && !activityFromText(text)) return { weekly: true };
    if (wantsToday(text) && !parseClock(text).time && !activityFromText(text)) return { today: true };
    return parseRequest(raw);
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
        items.push({ id: uid(), title, type, date, start, end: endClock(start, dur), note: "خطة أسبوعية متوازنة", repeat: "once", done: false, notified: false, snoozed: 0, createdAt: new Date().toISOString() });
      }
    }
    return items;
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

  /* ---------------------------------------------------------------- voice */
  function speak(text) {
    const value = String(text || "").replace(/[*_`#]/g, "").replace(/\s+/g, " ").trim();
    if (!value) return;
    try {
      if (typeof window.__khSpeakMale === "function") { window.__khSpeakMale(value, "ar"); return; }
      const utterance = new SpeechSynthesisUtterance(value);
      utterance.lang = "ar-DZ";
      utterance.pitch = 0.58;
      utterance.rate = 0.9;
      utterance.volume = 1;
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    } catch (_error) { /* ignore */ }
  }
  function stopVoice() { try { window.__khStopEdge?.(); } catch (_error) { /* ignore */ } try { speechSynthesis.cancel(); } catch (_error) { /* ignore */ } }

  /* ---------------------------------------------------------------- sounds */
  function getCustomSound() { try { return localStorage.getItem(CUSTOM_SOUND_KEY) || ""; } catch (_error) { return ""; } }
  function soundName(id) {
    if (id === "custom") return "نشيدي الخاص";
    return (SOUND_LIBRARY.find((s) => s.id === id) || SOUND_LIBRARY[0]).name;
  }
  function ensureAudio() {
    if (!audioContext) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioContext = new Ctx();
    }
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
    return audioContext;
  }
  function stopSound() {
    activeAudioNodes.forEach((node) => { try { node.stop(); } catch (_error) { /* ignore */ } });
    activeAudioNodes = [];
    if (activeAudioElement) {
      try { activeAudioElement.pause(); activeAudioElement.currentTime = 0; } catch (_error) { /* ignore */ }
      activeAudioElement = null;
    }
  }
  function playMelody(notes, duration = 4) {
    const ctx = ensureAudio();
    if (!ctx) return false;
    const start = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    const step = duration / Math.max(notes.length, 1);
    notes.forEach((freq, index) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.value = freq;
      const at = start + index * step;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.75, at + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + step * 0.95);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(at);
      oscillator.stop(at + step);
      activeAudioNodes.push(oscillator);
    });
    return true;
  }
  function playSelectedSound(duration = 4.2) {
    stopSound();
    const id = profile.soundId || "fajr";
    if (id === "custom") {
      const data = getCustomSound();
      if (data) {
        try {
          activeAudioElement = new Audio(data);
          activeAudioElement.volume = 1;
          activeAudioElement.play().catch(() => {});
          window.setTimeout(() => stopSound(), Math.max(duration, 8) * 1000);
          return true;
        } catch (_error) { /* fallback */ }
      }
    }
    const sound = SOUND_LIBRARY.find((s) => s.id === id) || SOUND_LIBRARY[0];
    const loop = [];
    while (loop.length < 16) loop.push(...sound.notes);
    return playMelody(loop.slice(0, 16), Math.max(4, duration));
  }

  /* -------------------------------------------------------------------- UI */
  function weekStart() {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - date.getDay());
    return date;
  }
  function dayDate(offset) { return addDays(weekStart(), offset); }

  function ensurePanel() {
    if (location.pathname !== "/time-organizer") {
      document.getElementById("kh-time-pro")?.remove();
      return;
    }
    if (document.getElementById("kh-time-pro")) {
      const main = document.querySelector("main");
      const existing = document.getElementById("kh-time-pro");
      existing.classList.remove("kh-uc-legacy");
      if (main && existing.parentElement === main && main.firstElementChild !== existing) main.prepend(existing);
      return;
    }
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
          <p>اكتب أو قول بالدارجة، بالعربية، بالفرنسية ولا الإنجليزية. نفهم الوقت والنشاط، ننظمو أسبوعك، وننبهوك بصوت قوي.</p>
        </div>
        <span class="kh-time-badge">ذكي</span>
      </div>
      <div class="kh-time-composer">
        <label for="kh-time-input" class="sr-only">خطتك</label>
        <textarea id="kh-time-input" rows="2" placeholder="مثال: نوضني على السبعة ونص كل يوم"></textarea>
        <div class="kh-time-actions">
          <button type="button" class="kh-time-btn ghost" id="kh-time-mic" aria-label="قول خطتك بالصوت">🎙️ قول</button>
          <button type="button" class="kh-time-btn primary" id="kh-time-plan">✨ رتّب لي</button>
          <button type="button" class="kh-time-btn ghost" id="kh-time-report">📊 تقرير الأسبوع</button>
          <button type="button" class="kh-time-btn ghost" id="kh-time-stop" aria-label="أوقف الصوت">⏹ أوقف الصوت</button>
        </div>
      </div>
      <div id="kh-time-reply" class="kh-time-reply" role="status" aria-live="polite"></div>
      <div class="kh-time-chips" id="kh-time-chips">
        <button type="button" data-kh-time-fill="نوضني على السبعة ونص كل يوم">نوضني 7:30 كل يوم</button>
        <button type="button" data-kh-time-fill="نوضني غدوة على 5 للفجر وبعدها راجع دروسي ساعة">فجر + مراجعة</button>
        <button type="button" data-kh-time-fill="واش عندي اليوم؟">واش عندي اليوم؟</button>
        <button type="button" data-kh-time-fill="تقرير الأسبوع">تقرير الأسبوع</button>
      </div>
      <div class="kh-time-week" id="kh-time-week">
        <div class="kh-time-week-head">
          <div><h3>أسبوعك</h3><p>نظّم كل يوم وحدو، ولا انسخ يوم كامل بضغطة.</p></div>
          <span id="kh-time-week-range"></span>
        </div>
        <div class="kh-time-day-tabs" id="kh-time-day-tabs" role="tablist" aria-label="أيام الأسبوع"></div>
        <div id="kh-time-day-panel" class="kh-time-day-panel"></div>
        <div class="kh-time-week-actions">
          <button type="button" id="kh-time-copy-all">دير نفس الوقت في كل الأيام</button>
          <button type="button" id="kh-time-important">أهم الأيام برك</button>
        </div>
        <div id="kh-time-important-box" class="kh-time-important" hidden></div>
      </div>
      <div class="kh-time-sound" id="kh-time-sound">
        <div class="kh-time-sound-head">
          <div><strong>🔊 صوت المنبه</strong><p id="kh-time-perm-status">فعّل الإشعارات باش يوصلك التنبيه حتى برا التطبيق.</p></div>
          <button type="button" id="kh-time-notify">🔔 فعّل الإشعارات</button>
        </div>
        <div class="kh-time-sound-row">
          <select id="kh-time-sound-select" aria-label="اختار نشيد المنبه"></select>
          <button type="button" id="kh-time-test-sound">🔊 جرب الصوت</button>
        </div>
        <label class="kh-time-upload">🎵 ارفع نشيدك أو صوتك
          <input type="file" id="kh-time-sound-upload" accept="audio/*">
        </label>
        <p class="kh-time-note" id="kh-time-sound-note"></p>
        <button type="button" class="kh-time-test-notify" id="kh-time-test-notify">🔔 جرب الإشعار</button>
        <p class="kh-time-limit">داخل التطبيق: صوت قوي + صوت رجل يكرر. برا التطبيق: إشعار PWA بصوت النظام؛ الصوت المخصص كيتشغل فاش تحل الإشعار، حسب حدود الهاتف.</p>
      </div>
      <div class="kh-time-meta">
        <span id="kh-time-streak">🔥 السلسلة: 0 يوم</span>
        <button type="button" id="kh-time-notify-mini">🔔 حالة الإشعارات</button>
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
    $("#kh-time-stop", root).addEventListener("click", () => { stopVoice(); stopSound(); });
    $("#kh-time-mic", root).addEventListener("click", startMic);
    $("#kh-time-notify", root).addEventListener("click", enableNotifications);
    $("#kh-time-notify-mini", root).addEventListener("click", enableNotifications);
    $("#kh-time-test-sound", root).addEventListener("click", testSound);
    $("#kh-time-test-notify", root).addEventListener("click", testNotification);
    $("#kh-time-sound-select", root).addEventListener("change", (event) => {
      profile.soundId = event.target.value || "fajr";
      save();
      renderSound();
      reply(`اخترت ${soundName(profile.soundId)}. جربو قبل ما تنعس.`);
    });
    $("#kh-time-sound-upload", root).addEventListener("change", uploadSound);
    $("#kh-time-copy-all", root).addEventListener("click", () => copySundayTo([0, 1, 2, 3, 4, 5, 6]));
    $("#kh-time-important", root).addEventListener("click", toggleImportant);
    $("#kh-time-chips", root).addEventListener("click", (event) => {
      const button = event.target.closest("[data-kh-time-fill]");
      if (!button) return;
      $("#kh-time-input", root).value = button.getAttribute("data-kh-time-fill") || "";
      createFromInput();
    });
    root.addEventListener("click", (event) => {
      const day = event.target.closest("[data-kh-day]");
      if (day) { selectedDay = Number(day.getAttribute("data-kh-day")) || 0; editingId = ""; renderWeek(); return; }
      const edit = event.target.closest("[data-kh-day-edit]");
      if (edit) { editingId = edit.getAttribute("data-kh-day-edit"); renderWeek(); return; }
      const remove = event.target.closest("[data-kh-day-remove]");
      if (remove) { removeItem(remove.getAttribute("data-kh-day-remove")); return; }
      const saveButton = event.target.closest("[data-kh-day-save]");
      if (saveButton) { saveDayActivity(); return; }
      const cancel = event.target.closest("[data-kh-day-cancel]");
      if (cancel) { editingId = ""; renderWeek(); return; }
      const importantApply = event.target.closest("[data-kh-important-apply]");
      if (importantApply) {
        const offsets = [...root.querySelectorAll("[data-kh-important-day]:checked")].map((x) => Number(x.value));
        copySundayTo(offsets);
        return;
      }
      const done = event.target.closest("[data-kh-time-done]");
      const snooze = event.target.closest("[data-kh-time-snooze]");
      const speakButton = event.target.closest("[data-kh-time-speak]");
      if (done) markDone(done.getAttribute("data-kh-time-done"));
      if (snooze) snoozeItem(snooze.getAttribute("data-kh-time-snooze"));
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
    if (!text) { reply("اكتبلي خطتك الأولى، مثلاً: نوضني على السبعة ونص كل يوم.", { warn: true }); return; }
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
      plan = [...plan.filter((item) => !items.some((x) => x.id === item.id)), ...items].slice(-400);
      syncNative(items);
      save();
      render();
      const summary = items.slice(0, 4).map((item) => `${item.start} ${item.title}`).join(" • ");
      const repeatText = parsed.repeat === "daily" ? " كل يوم" : parsed.repeat === "weekly" ? " كل أسبوع" : "";
      const message = conflicts.length
        ? `جهزت ${items.length} مواعيد${repeatText}. لكن كاين تعارض: ${conflicts[0]}. تحب نعدّل الوقت؟`
        : `جهزت ${items.length} مواعيد${repeatText}: ${summary}. رح يذكّرك التطبيق بالصوت في الوقت المناسب. تحب نزيد حاجة أخرى ولا نعدّل؟`;
      reply(message, { warn: conflicts.length > 0 });
      scheduleReminderCheck();
    } finally {
      busy = false;
      if (input) input.value = "";
    }
  }

  function renderWeek() {
    const tabs = $("#kh-time-day-tabs");
    const panel = $("#kh-time-day-panel");
    if (!tabs || !panel) return;
    const start = weekStart();
    const range = $("#kh-time-week-range");
    if (range) range.textContent = `${pad(start.getDate())}/${pad(start.getMonth() + 1)} — ${pad(dayDate(6).getDate())}/${pad(dayDate(6).getMonth() + 1)}`;
    const compactDays = window.innerWidth <= 360;
    tabs.innerHTML = DAY_NAMES.map((name, index) => {
      const date = dayDate(index);
      const label = compactDays ? DAY_SHORT[index] : name;
      return `<button type="button" role="tab" class="kh-time-day-tab ${index === selectedDay ? "is-active" : ""}" data-kh-day="${index}" aria-selected="${index === selectedDay}" aria-label="${name} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}" title="${name}"><strong>${label}</strong><small>${pad(date.getDate())}/${pad(date.getMonth() + 1)}</small></button>`;
    }).join("");

    const date = dayDate(selectedDay);
    const items = plan.filter((item) => item.date === dateKey(date)).sort((a, b) => minutes(a.start) - minutes(b.start));
    const editing = editingId ? plan.find((item) => item.id === editingId) : null;
    panel.innerHTML = `
      <div class="kh-time-day-head"><strong>${DAY_NAMES[selectedDay]}</strong><span>${pad(date.getDate())}/${pad(date.getMonth() + 1)}</span></div>
      <div class="kh-time-day-list">
        ${items.length ? items.map((item) => {
          const meta = TYPE_META[item.type] || TYPE_META.custom;
          return `<article class="kh-time-day-item ${item.done ? "is-done" : ""}" style="--kh-time-color:${meta.color}">
            <div class="kh-time-day-time"><strong>${esc(item.start)}</strong><small>${esc(item.end)}</small></div>
            <div class="kh-time-day-body"><strong>${meta.icon} ${esc(item.title)}</strong><small>${item.repeat === "daily" ? "كل يوم" : item.repeat === "weekly" ? "كل أسبوع" : "مرة واحدة"}${item.done ? " · تم" : ""}</small></div>
            <div class="kh-time-day-actions"><button type="button" data-kh-day-edit="${esc(item.id)}" aria-label="تعديل">تعديل</button><button type="button" data-kh-day-remove="${esc(item.id)}" aria-label="حذف">حذف</button></div>
          </article>`;
        }).join("") : `<p class="kh-time-day-empty">ما زال ما عندكش نشاط في هذا اليوم. زيد واحد من تحت.</p>`}
      </div>
      <div class="kh-time-day-form">
        <input type="text" id="kh-time-day-title" maxlength="80" placeholder="اسم النشاط" value="${esc(editing ? editing.title : "")}" aria-label="اسم النشاط">
        <input type="time" id="kh-time-day-time" value="${esc(editing ? editing.start : "07:00")}" aria-label="الوقت">
        <select id="kh-time-day-repeat" aria-label="التكرار">
          <option value="once" ${editing?.repeat === "once" || !editing ? "selected" : ""}>مرة واحدة</option>
          <option value="daily" ${editing?.repeat === "daily" ? "selected" : ""}>كل يوم</option>
          <option value="weekly" ${editing?.repeat === "weekly" ? "selected" : ""}>كل أسبوع</option>
        </select>
        <button type="button" class="kh-time-btn primary" data-kh-day-save>${editing ? "حفظ التعديل" : "+ زيد"}</button>
        ${editing ? `<button type="button" class="kh-time-btn ghost" data-kh-day-cancel>إلغاء</button>` : ""}
      </div>
      <p class="kh-time-day-hint">كل تعديل ولا حذف كيخص غير هذا اليوم. النسخ كيتم غير فاش تضغط زر النسخ.</p>
    `;
    if (editing) {
      const title = $("#kh-time-day-title", panel);
      if (title) title.focus();
    }
  }

  function saveDayActivity() {
    const titleInput = $("#kh-time-day-title");
    const timeInput = $("#kh-time-day-time");
    const repeatInput = $("#kh-time-day-repeat");
    const title = String(titleInput?.value || "").trim();
    const start = String(timeInput?.value || "").trim();
    const repeat = repeatInput?.value || "once";
    if (!title) { reply("اكتب اسم النشاط الأول.", { warn: true }); return; }
    if (!/^\d{2}:\d{2}$/.test(start)) { reply("اختار الوقت بصيغة 07:30.", { warn: true }); return; }
    const date = dateKey(dayDate(selectedDay));
    if (editingId) {
      const item = plan.find((x) => x.id === editingId);
      if (item) {
        item.title = title;
        item.start = start;
        item.end = endClock(start, minutes(item.end) - minutes(item.start) || 30);
        item.repeat = repeat;
        item.notified = false;
      }
      editingId = "";
      save();
      render();
      reply("تعدلت خطة هذا اليوم. باقي الأيام ما تبدلوش.");
      return;
    }
    const newItems = [];
    const dates = repeat === "daily" ? [0, 1, 2, 3, 4, 5, 6].map((index) => dateKey(dayDate(index))) : [date];
    for (const itemDate of dates) {
      newItems.push({
        id: uid(), title, type: "custom", date: itemDate, start,
        end: endClock(start, 30), note: "تذكير بالصوت", repeat,
        done: false, notified: false, snoozed: 0, createdAt: new Date().toISOString(),
      });
    }
    plan = [...plan, ...newItems].slice(-400);
    syncNative(newItems);
    save();
    render();
    reply(repeat === "daily" ? `زدت «${title}» في كل أيام الأسبوع على ${start}.` : `زدت «${title}» في ${DAY_NAMES[selectedDay]} على ${start}.`);
    scheduleReminderCheck();
  }

  function copySundayTo(offsets) {
    const sourceDate = dateKey(dayDate(0));
    const source = plan.filter((item) => item.date === sourceDate);
    if (!source.length) { reply("الأحد ما زال فارغ. عمّر الأحد الأول، وبعدها انسخو لكل الأيام.", { warn: true }); return; }
    const targets = [...new Set(offsets.map(Number).filter((n) => n >= 0 && n <= 6 && n !== 0))];
    if (!targets.length) { reply("اختار يوم واحد على الأقل غير الأحد.", { warn: true }); return; }
    for (const offset of targets) {
      const target = dateKey(dayDate(offset));
      plan = plan.filter((item) => item.date !== target);
      for (const item of source) {
        plan.push({ ...item, id: uid(), date: target, done: false, notified: false, snoozed: 0, createdAt: new Date().toISOString() });
      }
    }
    save();
    render();
    reply(`نسخت خطة الأحد إلى ${targets.length} ${targets.length === 1 ? "يوم" : "أيام"}: ${targets.map((n) => DAY_NAMES[n]).join("، ")}.`);
    scheduleReminderCheck();
  }

  function toggleImportant() {
    const box = $("#kh-time-important-box");
    if (!box) return;
    if (!box.hidden) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = `<p>اختار الأيام المهمة فقط، وننسخ لهم نفس وقت الأحد:</p><div class="kh-time-important-grid">${DAY_NAMES.map((name, index) => index === 0 ? "" : `<label><input type="checkbox" value="${index}" data-kh-important-day ${index <= 5 ? "checked" : ""}> ${name}</label>`).join("")}</div><button type="button" class="kh-time-btn primary" data-kh-important-apply>طبّق على الأيام المختارة</button>`;
  }

  function renderSound() {
    const select = $("#kh-time-sound-select");
    if (!select) return;
    const custom = getCustomSound();
    select.innerHTML = `${SOUND_LIBRARY.map((sound) => `<option value="${sound.id}" ${profile.soundId === sound.id ? "selected" : ""}>${sound.icon} ${sound.name}</option>`).join("")}${custom ? `<option value="custom" ${profile.soundId === "custom" ? "selected" : ""}>🎵 نشيدي الخاص</option>` : ""}`;
    const status = $("#kh-time-perm-status");
    if (status) status.textContent = profile.notifications ? "الإشعارات مفعّلة. جرب الصوت والإشعار." : "فعّل الإشعارات باش يوصلك التنبيه حتى برا التطبيق.";
    const note = $("#kh-time-sound-note");
    if (note) note.textContent = `الصوت المختار: ${soundName(profile.soundId)}${profile.soundId === "custom" && !custom ? " (ما رفعتش ملف بعد)" : ""}`;
    const notify = $("#kh-time-notify");
    if (notify) notify.textContent = profile.notifications ? "🔔 الإشعارات مفعّلة" : "🔔 فعّل الإشعارات";
  }

  function testSound() {
    ensureAudio();
    playSelectedSound(4.5);
    speak("هذا صوت المنبه. وصل الوقت، دير المهمة.");
    reply("جربت الصوت. إذا كان خافت، زيد صوت الهاتف. برا التطبيق الصوت كيتبع إعدادات الإشعارات.");
  }

  async function testNotification() {
    if (!("Notification" in window)) { reply("هذا المتصفح ما يدعمش الإشعارات. جرب الصوت داخل التطبيق.", { warn: true }); return; }
    if (Notification.permission !== "granted") {
      const permission = await Notification.requestPermission();
      profile.notifications = permission === "granted";
      save();
      renderSound();
      if (permission !== "granted") { reply("الإشعارات ممنوعة. فعّلها من إعدادات المتصفح.", { warn: true }); return; }
    }
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification("خدماتي · تجربة الإشعار", {
        body: "وصل الوقت، دير مراجعة الدروس. هكذا غادي يوصلك التنبيه برا التطبيق.",
        icon: "/icon-192.png", badge: "/icon-192.png", tag: "khadamati-time-test",
        silent: false, vibrate: [500, 200, 500, 200, 500],
        actions: [{ action: "done", title: "رني فقت" }, { action: "snooze", title: "زيد 5 دقائق" }],
        data: { url: "/time-organizer" },
      });
      reply("صيفطت إشعار تجريبي. إذا ما بانش، سمح للإشعارات من إعدادات الهاتف.");
    } catch (_error) { reply("ما قدرتش نعرض الإشعار. جرب الصوت داخل التطبيق.", { warn: true }); }
  }

  async function enableNotifications() {
    if (!("Notification" in window)) { reply("هذا المتصفح ما يدعمش الإشعارات. التذكير الصوتي داخل التطبيق يخدم.", { warn: true }); return; }
    const permission = await Notification.requestPermission();
    profile.notifications = permission === "granted";
    save();
    renderSound();
    if (permission !== "granted") { reply("ما عطيتش الإذن. تقدر تفعّلو من إعدادات المتصفح، والتذكير داخل التطبيق يبقى يخدم.", { warn: true }); return; }
    try {
      const reg = await navigator.serviceWorker.ready;
      if ("periodicSync" in reg) await reg.periodicSync.register("khadamati-time-check", { minInterval: 15 * 60 * 1000 }).catch(() => {});
      if ("sync" in reg) await reg.sync.register("khadamati-time-check").catch(() => {});
      reg.showNotification("خدماتي · نظم وقتي", {
        body: "الإشعارات مفعّلة. رح نذكّرك بمواعيدك بالصوت.",
        icon: "/icon-192.png", badge: "/icon-192.png", tag: "khadamati-time-on",
        silent: false, vibrate: [500, 200, 500],
        actions: [{ action: "done", title: "رني فقت" }, { action: "snooze", title: "زيد 5 دقائق" }],
        data: { url: "/time-organizer" },
      });
    } catch (_error) { /* optional */ }
    reply("الإشعارات مفعّلة. غادي يوصلك تنبيه في وقت المهمة، حتى إذا كان التطبيق في الخلفية على الأجهزة اللي تدعم PWA.");
    scheduleReminderCheck();
  }

  async function uploadSound(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!/^audio\//.test(file.type) && !/\.(mp3|wav|ogg|m4a|aac)$/i.test(file.name)) { reply("اختار ملف صوتي MP3 أو WAV أو OGG.", { warn: true }); return; }
    if (file.size > 3 * 1024 * 1024) { reply("الملف كبير. اختار ملف أقل من 3 ميغا.", { warn: true }); return; }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        localStorage.setItem(CUSTOM_SOUND_KEY, String(reader.result));
        profile.soundId = "custom";
        save();
        renderSound();
        reply("رفعت النشيد الخاص. اختار «نشيدي الخاص» وجربو.");
      } catch (_error) { reply("ما قدرتش نخزن الملف. جرب ملف أصغر.", { warn: true }); }
    };
    reader.onerror = () => reply("ما قدرتش نقرا الملف. عاود جرب.", { warn: true });
    reader.readAsDataURL(file);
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
    const upcoming = items.filter((item) => item.date >= today).slice(0, 40);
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
              <button type="button" data-kh-time-remove="${esc(item.id)}" aria-label="حذف">حذف</button>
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
    renderWeek();
    renderSound();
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
    if (activeAlarm?.id === id) stopAlarm();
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
    if (activeAlarm?.id === id) stopAlarm();
    save();
    render();
    reply(`غفوة 5 دقائق. ${profile.delays >= 2 ? "لاحظت أنك تأخرت أكثر من مرة؛ جرّب غدوة تنوض 10 دقائق قبل." : "خذ نفساً وارجع للمهمة."}`);
    scheduleReminderCheck();
  }

  function removeItem(id) {
    if (activeAlarm?.id === id) stopAlarm();
    plan = plan.filter((item) => item.id !== id);
    if (editingId === id) editingId = "";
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

  /* --------------------------------------------------------------- alarms */
  function alarmNode() { return $("#kh-time-alarm"); }
  function showAlarm(item) {
    const box = alarmNode();
    if (!box) return;
    box.hidden = false;
    const title = $("#kh-time-alarm-title", box);
    const time = $("#kh-time-alarm-time", box);
    if (title) title.textContent = item.title;
    if (time) time.textContent = `${item.start}–${item.end}`;
  }
  function stopAlarm() {
    if (alarmSpeechTimer) { clearInterval(alarmSpeechTimer); alarmSpeechTimer = null; }
    if (alarmSoundTimer) { clearInterval(alarmSoundTimer); alarmSoundTimer = null; }
    activeAlarm = null;
    stopVoice();
    stopSound();
    const box = alarmNode();
    if (box) box.hidden = true;
  }
  function speakAlarm() {
    if (!activeAlarm) return;
    speak(`وصل الوقت، دير ${activeAlarm.title}`);
  }
  function startAlarm(item) {
    if (!item) return;
    stopAlarm();
    activeAlarm = item;
    showAlarm(item);
    playSelectedSound(4.5);
    speakAlarm();
    alarmSpeechTimer = setInterval(speakAlarm, 7500);
    alarmSoundTimer = setInterval(() => { if (activeAlarm) playSelectedSound(4.5); }, 12000);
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
          silent: false,
          vibrate: [600, 200, 600, 200, 600],
          actions: [{ action: "done", title: "رني فقت" }, { action: "snooze", title: "زيد 5 دقائق" }],
          data: { url: `/time-organizer?alarm=${encodeURIComponent(item.id)}`, itemId: item.id },
        })).catch(() => new Notification("خدماتي · حان الوقت", { body, icon: "/icon-192.png" }));
      }
    } catch (_error) { /* ignore */ }
    startAlarm(item);
  }

  let reminderTimer = null;
  function scheduleReminderCheck() {
    if (reminderTimer) return;
    reminderTimer = window.setInterval(checkDue, 15000);
    checkDue();
  }
  function checkDue() {
    const now = new Date();
    const today = dateKey(now);
    const current = now.getHours() * 60 + now.getMinutes();
    let changed = false;
    for (const item of plan) {
      if (item.date !== today || item.done || item.notified) continue;
      const startAt = minutes(item.start);
      const endAt = minutes(item.end);
      const inWindow = endAt >= startAt
        ? current >= startAt && current <= endAt + 30
        : current >= startAt || current <= (endAt + 30) % 1440;
      if (inWindow) {
        item.notified = true;
        changed = true;
        notifyItem(item);
        break;
      }
    }
    if (changed) save();
  }

  /* ------------------------------------------------------------- sky scenes */
  function ensureTimeSky() {
    if (location.pathname !== "/time-organizer") {
      document.body.classList.remove("kh-time-page");
      if (skyTimer) { clearInterval(skyTimer); skyTimer = null; }
      document.getElementById("kh-time-sky")?.remove();
      skyLayers = [];
      return;
    }
    document.body.classList.add("kh-time-page");
    let sky = document.getElementById("kh-time-sky");
    if (!sky) {
      sky = document.createElement("div");
      sky.id = "kh-time-sky";
      sky.setAttribute("aria-hidden", "true");
      sky.innerHTML = `<div class="kh-time-sky-layer" data-sky="a"></div><div class="kh-time-sky-layer" data-sky="b"></div>`;
      document.body.prepend(sky);
      skyLayers = [...sky.querySelectorAll(".kh-time-sky-layer")];
      skyLayers[0].style.backgroundImage = `url("${TIME_SKY[0].image}")`;
      skyLayers[0].dataset.tone = TIME_SKY[0].tone;
      skyLayers[0].style.opacity = "1";
    }
    if (skyTimer) return;
    skyIndex = 0;
    skyTimer = setInterval(() => {
      if (location.pathname !== "/time-organizer") return;
      skyIndex = (skyIndex + 1) % TIME_SKY.length;
      const next = skyLayers[skyIndex % 2];
      const previous = skyLayers[(skyIndex + 1) % 2];
      const scene = TIME_SKY[skyIndex];
      next.style.backgroundImage = `url("${scene.image}")`;
      next.dataset.tone = scene.tone;
      next.style.opacity = "1";
      previous.style.opacity = "0";
    }, 5000);
  }

  /* ------------------------------------------------------------------ boot */
  function boot() {
    load();
    mergeIndexedDB();
    ensurePanel();
    ensureTimeSky();
    ensureAlarmBox();
    scheduleReminderCheck();
    keepTimeFirst();
    openAlarmFromUrl();
    const main = document.querySelector("main");
    if (main && !main.__khTimeFirstObserver) {
      main.__khTimeFirstObserver = new MutationObserver(() => keepTimeFirst());
      main.__khTimeFirstObserver.observe(main, { childList: true });
    }
    setInterval(() => {
      if (location.pathname === "/time-organizer") { ensurePanel(); ensureTimeSky(); ensureAlarmBox(); keepTimeFirst(); }
    }, 1500);
  }

  function openAlarmFromUrl() {
    try {
      const params = new URLSearchParams(location.search);
      const id = params.get("alarm");
      if (!id) return;
      history.replaceState(null, "", location.pathname);
      const item = plan.find((entry) => entry.id === id);
      if (item && !item.done) {
        item.notified = true;
        save();
        window.setTimeout(() => startAlarm(item), 500);
      }
    } catch (_error) { /* ignore */ }
  }

  function keepTimeFirst() {
    if (location.pathname !== "/time-organizer") return;
    const main = document.querySelector("main");
    const panel = document.getElementById("kh-time-pro");
    if (!main || !panel) return;
    panel.classList.remove("kh-uc-legacy");
    if (main.firstElementChild !== panel) main.prepend(panel);
  }

  function ensureAlarmBox() {
    if (document.getElementById("kh-time-alarm")) return;
    const box = document.createElement("div");
    box.id = "kh-time-alarm";
    box.className = "kh-time-alarm";
    box.hidden = true;
    box.innerHTML = `<div class="kh-time-alarm-inner"><span class="kh-time-alarm-icon">⏰</span><div><small>وصل الوقت</small><strong id="kh-time-alarm-title">المهمة</strong><p id="kh-time-alarm-time"></p></div><div class="kh-time-alarm-actions"><button type="button" id="kh-time-alarm-done">رني درتها</button><button type="button" id="kh-time-alarm-snooze">زيد 5 دقائق</button></div></div>`;
    document.body.appendChild(box);
    $("#kh-time-alarm-done", box).addEventListener("click", () => { if (activeAlarm) markDone(activeAlarm.id); });
    $("#kh-time-alarm-snooze", box).addEventListener("click", () => { if (activeAlarm) snoozeItem(activeAlarm.id); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();

  window.__khTimePro = { parsePlan, parseRequest, plan: () => plan, render, createFromInput, copySundayTo };
})();
