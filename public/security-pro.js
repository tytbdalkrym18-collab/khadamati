/* Khadamati professional security center: fake profiles, strange logins, scam messages, reports. */
(() => {
  "use strict";

  const REPORT_KEY = "khadamati.security.reports.v1";
  const LOGIN_KEY = "khadamati.security.logins.v1";
  const SCORE_KEY = "khadamati.security.score.v1";
  const LOCAL_PROFILES_KEY = "khadamati.security.profiles.v1";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const read = (key, fallback) => { try { const value = JSON.parse(localStorage.getItem(key) || "null"); return value == null ? fallback : value; } catch (_error) { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_error) { /* ignore */ } };
  const norm = (value) => String(value || "").toLowerCase().replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\u0600-\u06FFa-z0-9]+/g, " ").trim();
  const digits = (value) => String(value || "").replace(/\D/g, "");

  function speak(text) {
    const value = String(text || "").replace(/\s+/g, " ").trim();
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

  function reports() { const value = read(REPORT_KEY, []); return Array.isArray(value) ? value : []; }
  function saveReport(report) {
    const list = reports();
    list.unshift({ id: `rep-${Date.now()}`, createdAt: new Date().toISOString(), status: "pending", ...report });
    write(REPORT_KEY, list.slice(0, 200));
    try {
      fetch("/api/security/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(report),
        keepalive: true,
      }).catch(() => { /* local copy is kept */ });
    } catch (_error) { /* local copy is kept */ }
    window.dispatchEvent(new CustomEvent("khadamati:security-report", { detail: report }));
  }

  function similarity(a, b) {
    const x = norm(a), y = norm(b);
    if (!x || !y) return 0;
    if (x === y) return 1;
    const setA = new Set(x.split(" ").filter(Boolean));
    const setB = new Set(y.split(" ").filter(Boolean));
    let common = 0;
    setA.forEach((word) => { if (setB.has(word)) common += 1; });
    return (2 * common) / Math.max(1, setA.size + setB.size);
  }

  const KNOWN_WORKERS = [
    { id: 1, name: "كريم بن علي", whatsappPhone: "+213550112233", photoUrl: "/images/worker-plumber.jpg" },
    { id: 2, name: "أمين بوزيد", whatsappPhone: "+213661223344", photoUrl: "/images/worker-electrician.jpg" },
    { id: 3, name: "ياسين بوعبد الله", whatsappPhone: "+213770334455", photoUrl: "/images/worker-ac.jpg" },
  ];
  async function loadWorkers() {
    try {
      const response = await fetch("/api/workers?countryCode=DZ", { headers: { accept: "application/json" } });
      if (!response.ok) throw new Error("workers");
      const data = await response.json();
      const list = Array.isArray(data) ? data : (data.workers || []);
      return list.length ? list : KNOWN_WORKERS;
    } catch (_error) {
      return KNOWN_WORKERS;
    }
  }

  function fakeProfileResult(profile, workers) {
    const local = read(LOCAL_PROFILES_KEY, []);
    const pool = [...workers, ...(Array.isArray(local) ? local : [])];
    const name = norm(profile.name);
    const phone = digits(profile.phone);
    const photo = String(profile.photoUrl || "").trim();
    const reasons = [];
    let score = 0;
    for (const worker of pool) {
      const otherName = norm(worker.name);
      const otherPhone = digits(worker.whatsappPhone || worker.phone);
      const otherPhoto = String(worker.photoUrl || "").trim();
      if (name && otherName && name === otherName) { reasons.push(`نفس الاسم: ${worker.name}`); score += 45; }
      else if (name && otherName && similarity(name, otherName) >= 0.72) { reasons.push(`اسم مشابه بزاف: ${worker.name}`); score += 28; }
      if (phone && otherPhone && phone === otherPhone) { reasons.push(`نفس رقم الهاتف: ${String(worker.whatsappPhone || worker.phone).replace(/\d(?=\d{3})/g, "•")}`); score += 45; }
      if (photo && otherPhoto && photo === otherPhoto) { reasons.push(`نفس الصورة: ${worker.name}`); score += 35; }
    }
    if (!reasons.length) {
      reasons.push("ما لقيتش تطابق مباشر مع الحرفيين المسجلين. هذا ما يعنيش أن الحساب مضمون: تحقق من التقييم والهاتف قبل الدفع.");
      score = 8;
    }
    return { risk: Math.min(100, score), reasons, blocked: score >= 55 };
  }

  function scamResult(message) {
    const text = String(message || "");
    const reasons = [];
    let score = 0;
    const checks = [
      [/(رمز|كود|otp|code|verification|تحقق|كلمة\s*(?:ال)?(?:سر|مرور)|password|باسورد|pin|cvv)/i, 35, "تطلب رمز تحقق أو كلمة مرور — هذا خطر كبير."],
      [/(بريدي\s*موب|ccp|rib|iban|بطاقة|bank|virement|تحويل|ويسترن|western|paypal|binance|فليكس|baridimob)/i, 28, "تطلب معلومات دفع أو تحويل مالي."],
      [/(ادفع|دفع|خلص|أرسل|ابعث|حول|pay|send|transfer|deposit)/i, 20, "تطلب دفعاً أو تحويلاً."],
      [/(رابحت|ربحت|فزت|جائزة|prize|winner|مجاني|free money|ارباح|ربح سريع|استثمار مضمون)/i, 22, "وعود ربح سريع أو جائزة — أسلوب احتيال شائع."],
      [/(عاجل|urgent|آخر فرصة|فورا|now|24 ساعة|مدة محدودة)/i, 14, "تستعمل الاستعجال باش تمنعك من التفكير."],
      [/(https?:\/\/|bit\.ly|t\.me|wa\.me|رابط|link)/i, 12, "فيها رابط خارجي؛ تحقق من العنوان قبل ما تضغط."],
      [/(واتساب|whatsapp|تيليجرام|telegram|خارج التطبيق|off platform)/i, 12, "تحاول تخرجك من التطبيق باش تتفادى الحماية."],
      [/(بيانات|معلومات|اسمك|عنوانك|رقمك|هويتك|carte|identité|identity)/i, 10, "تطلب معلومات شخصية."],
    ];
    for (const [re, weight, reason] of checks) if (re.test(text)) { reasons.push(reason); score += weight; }
    if (!reasons.length) { reasons.push("ما لقيتش علامات احتيال واضحة، لكن ما تدفعش خارج التطبيق وما تشاركش رمزك."); score = 5; }
    const risk = score >= 60 ? "خطر عالي" : score >= 30 ? "خطر متوسط" : "خطر منخفض";
    return { risk, score: Math.min(100, score), reasons, warning: score >= 30 ? "ما تدفعش، ما تشاركش رمز التحقق ولا كلمة المرور، وبلّغ عن الرسالة." : "تحقق من المرسل، ولا تشارك أي رمز أو كلمة مرور." };
  }

  function loginResult(entry) {
    const list = read(LOGIN_KEY, []);
    const current = Array.isArray(list) ? list : [];
    const previous = current.find((item) => norm(item.email) === norm(entry.email));
    const changedCity = previous && norm(previous.city) !== norm(entry.city);
    const changedDevice = previous && norm(previous.device) !== norm(entry.device);
    const suspicious = Boolean(previous && (changedCity || changedDevice));
    const reasons = [];
    if (changedCity) reasons.push(`المدينة تبدّلت من ${previous.city || "غير معروفة"} إلى ${entry.city || "غير معروفة"}.`);
    if (changedDevice) reasons.push(`الجهاز تبدّل من ${previous.device || "غير معروف"} إلى ${entry.device || "غير معروف"}.`);
    if (!previous) reasons.push("أول دخول مسجل على هذا الجهاز. حفظنا المدينة والجهاز للمقارنة المرة الجاية.");
    if (!reasons.length) reasons.push("نفس المدينة ونفس الجهاز — الدخول عادي.");
    const next = current.filter((item) => norm(item.email) !== norm(entry.email));
    next.unshift({ ...entry, at: new Date().toISOString() });
    write(LOGIN_KEY, next.slice(0, 50));
    return { suspicious, reasons, verify: suspicious, city: entry.city, device: entry.device };
  }

  function scoreState() {
    return { strongPassword: false, neverShareCode: false, verifiedDevice: false, notifications: false, ...read(SCORE_KEY, {}) };
  }
  function securityScore() {
    const state = scoreState();
    let score = 35;
    if (state.strongPassword) score += 20;
    if (state.neverShareCode) score += 20;
    if (state.verifiedDevice) score += 15;
    if (state.notifications) score += 10;
    return Math.min(100, score);
  }

  function reportCard(report) {
    return `<article class="kh-sec-report">
      <div><strong>${esc(report.kind === "scam" ? "رسالة احتيال" : report.kind === "login" ? "دخول غريب" : "حساب مشبوه")}</strong><span class="kh-sec-pill ${report.status === "pending" ? "warn" : "ok"}">${report.status === "pending" ? "قيد المراجعة" : "تمت المعالجة"}</span></div>
      <p>${esc(report.summary || "")}</p>
      <small>${esc(report.createdAt || "")}</small>
    </article>`;
  }

  function ensurePanel() {
    if (location.pathname !== "/police-ai" || document.getElementById("kh-security-pro")) return;
    const main = document.querySelector("main");
    if (!main) return;
    const section = document.createElement("section");
    section.id = "kh-security-pro";
    section.className = "kh-sec-pro";
    section.innerHTML = `
      <div class="kh-sec-head">
        <div class="kh-sec-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6v6c0 4.4 3.4 8.2 8 9 4.6-.8 8-4.6 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></svg></div>
        <div><h2>مركز الحماية الاحترافي</h2><p>افحص حساباً مشبوهاً، دخولاً من مدينة جديدة، أو رسالة احتيال. القرار النهائي للمسؤول، وما نطلبش منك كلمة مرور ولا رمز.</p></div>
        <span class="kh-sec-score" id="kh-sec-score">${securityScore()}/100</span>
      </div>
      <div class="kh-sec-tabs" role="tablist">
        <button type="button" class="is-active" data-kh-sec-tab="profile">حساب مشبوه</button>
        <button type="button" data-kh-sec-tab="login">دخول غريب</button>
        <button type="button" data-kh-sec-tab="scam">رسالة احتيال</button>
        <button type="button" data-kh-sec-tab="reports">البلاغات</button>
      </div>
      <div class="kh-sec-pane is-active" data-kh-sec-pane="profile">
        <form id="kh-sec-profile-form" class="kh-sec-form">
          <label>الاسم الكامل<input id="kh-sec-name" type="text" placeholder="مثال: كريم بن علي" required /></label>
          <label>رقم الهاتف<input id="kh-sec-phone" type="tel" placeholder="+213..." required /></label>
          <label>رابط الصورة (اختياري)<input id="kh-sec-photo" type="url" placeholder="https://..." /></label>
          <button type="submit" class="kh-sec-btn primary">🔎 افحص الحساب</button>
        </form>
        <div id="kh-sec-profile-result" class="kh-sec-result" role="status"></div>
      </div>
      <div class="kh-sec-pane" data-kh-sec-pane="login">
        <form id="kh-sec-login-form" class="kh-sec-form">
          <label>البريد أو الحساب<input id="kh-sec-login-email" type="text" placeholder="name@example.com" required /></label>
          <label>المدينة الحالية<input id="kh-sec-login-city" type="text" placeholder="وهران" required /></label>
          <label>الجهاز<input id="kh-sec-login-device" type="text" placeholder="Samsung / Chrome" required /></label>
          <button type="submit" class="kh-sec-btn primary">🛡️ افحص الدخول</button>
        </form>
        <div id="kh-sec-login-result" class="kh-sec-result" role="status"></div>
      </div>
      <div class="kh-sec-pane" data-kh-sec-pane="scam">
        <form id="kh-sec-scam-form" class="kh-sec-form">
          <label>الصق الرسالة أو وصف المنتج<textarea id="kh-sec-scam-text" rows="4" placeholder="مثال: رابحت 50000 دج، ابعث رمز التحقق وادفع 2000 دج على بريدي موب..." required></textarea></label>
          <button type="submit" class="kh-sec-btn primary">🔎 افحص الرسالة</button>
        </form>
        <div id="kh-sec-scam-result" class="kh-sec-result" role="status"></div>
      </div>
      <div class="kh-sec-pane" data-kh-sec-pane="reports">
        <div class="kh-sec-tips">
          <strong>درجة أمان حسابك: <span id="kh-sec-score-2">${securityScore()}</span>/100</strong>
          <label><input type="checkbox" data-kh-sec-check="strongPassword" ${scoreState().strongPassword ? "checked" : ""}/> كلمة مرور قوية وما نعاودهاش</label>
          <label><input type="checkbox" data-kh-sec-check="neverShareCode" ${scoreState().neverShareCode ? "checked" : ""}/> ما نشاركش رمز التحقق ولا كلمة المرور</label>
          <label><input type="checkbox" data-kh-sec-check="verifiedDevice" ${scoreState().verifiedDevice ? "checked" : ""}/> وثّقت جهازي</label>
          <label><input type="checkbox" data-kh-sec-check="notifications" ${scoreState().notifications ? "checked" : ""}/> فعّلت إشعارات الحماية</label>
        </div>
        <div id="kh-sec-reports" class="kh-sec-reports"></div>
      </div>
    `;
    main.insertBefore(section, main.firstElementChild);
    bindPanel(section);
    renderReports();
  }

  function bindPanel(root) {
    root.addEventListener("click", (event) => {
      const tab = event.target.closest("[data-kh-sec-tab]");
      if (!tab) return;
      $$("[data-kh-sec-tab]", root).forEach((button) => button.classList.toggle("is-active", button === tab));
      $$("[data-kh-sec-pane]", root).forEach((pane) => pane.classList.toggle("is-active", pane.getAttribute("data-kh-sec-pane") === tab.getAttribute("data-kh-sec-tab")));
    });
    $("#kh-sec-profile-form", root).addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = event.submitter;
      if (button) button.disabled = true;
      const profile = { name: $("#kh-sec-name", root).value.trim(), phone: $("#kh-sec-phone", root).value.trim(), photoUrl: $("#kh-sec-photo", root).value.trim() };
      const workers = await loadWorkers();
      const result = fakeProfileResult(profile, workers);
      const box = $("#kh-sec-profile-result", root);
      box.innerHTML = `<div class="kh-sec-alert ${result.blocked ? "danger" : result.risk >= 25 ? "warn" : "ok"}">
        <strong>${result.blocked ? "⛔ حساب مشبوه — نقترح الحظر" : result.risk >= 25 ? "⚠️ يحتاج تحقق" : "✅ ما لقيناش تطابق مباشر"}</strong>
        <span>درجة الخطر: ${result.risk}/100</span>
        <ul>${result.reasons.map((reason) => `<li>${esc(reason)}</li>`).join("")}</ul>
        <div class="kh-sec-actions">
          ${result.blocked ? `<button type="button" class="kh-sec-btn danger" data-kh-sec-block>⛔ احظر وأبلغ الإدارة</button>` : ""}
          <button type="button" class="kh-sec-btn ghost" data-kh-sec-report-profile>🚩 أبلغ عن الحساب</button>
        </div>
      </div>`;
      const block = $("[data-kh-sec-block]", box);
      if (block) block.addEventListener("click", () => {
        saveReport({ kind: "profile", summary: `حساب مشبوه: ${profile.name} · ${profile.phone} · خطر ${result.risk}/100`, details: result.reasons.join(" | "), action: "block" });
        block.disabled = true;
        block.textContent = "✅ تم الحظر وإرسال البلاغ";
        renderReports();
      });
      const report = $("[data-kh-sec-report-profile]", box);
      if (report) report.addEventListener("click", () => openReportModal({ kind: "profile", summary: `حساب مشبوه: ${profile.name} · ${profile.phone}` }));
      if (button) button.disabled = false;
      speak(result.blocked ? "هذا الحساب مشبوه. نقترح الحظر والإبلاغ. ما تتعاملش معاه حتى نتأكدو." : "ما لقيناش تطابق مباشر، لكن تحقق من التقييم والهاتف قبل الدفع.");
    });
    $("#kh-sec-login-form", root).addEventListener("submit", (event) => {
      event.preventDefault();
      const entry = { email: $("#kh-sec-login-email", root).value.trim(), city: $("#kh-sec-login-city", root).value.trim(), device: $("#kh-sec-login-device", root).value.trim() };
      const result = loginResult(entry);
      const box = $("#kh-sec-login-result", root);
      box.innerHTML = `<div class="kh-sec-alert ${result.suspicious ? "danger" : "ok"}">
        <strong>${result.suspicious ? "⚠️ دخول من مكان أو جهاز غريب" : "✅ الدخول عادي"}</strong>
        <ul>${result.reasons.map((reason) => `<li>${esc(reason)}</li>`).join("")}</ul>
        ${result.verify ? `<p>تحقق: اضغط «هذا أنا» باش توثّق الجهاز، وإلا بدّل كلمة المرور وبلّغ الإدارة.</p><button type="button" class="kh-sec-btn primary" data-kh-sec-verify>✅ هذا أنا — وثّق الجهاز</button>` : ""}
      </div>`;
      const verify = $("[data-kh-sec-verify]", box);
      if (verify) verify.addEventListener("click", () => {
        saveReport({ kind: "login", summary: `دخول غريب: ${entry.email} · ${entry.city} · ${entry.device}`, details: result.reasons.join(" | "), action: "verify" });
        verify.disabled = true;
        verify.textContent = "✅ تم توثيق الجهاز وإرسال تنبيه للمسؤول";
        speak("وثقنا الجهاز. إذا ما كنتش أنت، بدّل كلمة المرور فوراً وبلّغ الإدارة.");
      });
      if (result.suspicious) saveReport({ kind: "login", summary: `تنبيه دخول: ${entry.email} · ${entry.city} · ${entry.device}`, details: result.reasons.join(" | "), action: "alert" });
      renderReports();
      speak(result.suspicious ? "كاين دخول من مكان أو جهاز غريب. تحقق قبل ما تكمل." : "الدخول عادي، نفس المدينة ونفس الجهاز.");
    });
    $("#kh-sec-scam-form", root).addEventListener("submit", (event) => {
      event.preventDefault();
      const message = $("#kh-sec-scam-text", root).value.trim();
      const result = scamResult(message);
      const box = $("#kh-sec-scam-result", root);
      box.innerHTML = `<div class="kh-sec-alert ${result.score >= 60 ? "danger" : result.score >= 30 ? "warn" : "ok"}">
        <strong>${result.risk} — ${result.score}/100</strong>
        <p>${esc(result.warning)}</p>
        <ul>${result.reasons.map((reason) => `<li>${esc(reason)}</li>`).join("")}</ul>
        <button type="button" class="kh-sec-btn danger" data-kh-sec-report-scam>🚩 أبلغ عن الرسالة</button>
      </div>`;
      $("[data-kh-sec-report-scam]", box).addEventListener("click", () => openReportModal({ kind: "scam", summary: `رسالة احتيال (${result.score}/100): ${message.slice(0, 160)}` }));
      speak(result.score >= 30 ? "هذي رسالة فيها علامات احتيال. ما تدفعش، ما تشاركش رمز التحقق ولا كلمة المرور، وبلّغ." : "ما لقيناش علامات واضحة، لكن ما تشاركش أي رمز.");
    });
    root.addEventListener("change", (event) => {
      const checkbox = event.target.closest("[data-kh-sec-check]");
      if (!checkbox) return;
      const state = scoreState();
      state[checkbox.getAttribute("data-kh-sec-check")] = checkbox.checked;
      write(SCORE_KEY, state);
      const score = securityScore();
      $("#kh-sec-score", root).textContent = `${score}/100`;
      $("#kh-sec-score-2", root).textContent = String(score);
    });
  }

  function renderReports() {
    const box = document.getElementById("kh-sec-reports");
    if (!box) return;
    const list = reports();
    box.innerHTML = list.length ? list.slice(0, 20).map(reportCard).join("") : `<div class="kh-sec-empty">ما زال ما عندكش بلاغات. أي بلاغ ترسلو يظهر هنا ويوصل للمسؤول.</div>`;
  }

  /* Report button on every page. */
  function ensureReportFab() {
    if (document.getElementById("kh-report-fab")) return;
    if (location.pathname.startsWith("/admin")) return;
    const row = document.querySelector("header.topbar .topbar-row, header .topbar-row");
    if (!row) return;
    const button = document.createElement("button");
    button.id = "kh-report-fab";
    button.className = "kh-report-header";
    button.type = "button";
    button.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 4.4 3.4 8.2 8 9 4.6-.8 8-4.6 8-9V6l-8-3Z"/><path d="M12 8v4"/><path d="M12 15.5h.01"/></svg>';
    button.setAttribute("aria-label", "إبلاغ عن حساب أو رسالة");
    button.setAttribute("title", "إبلاغ عن حساب أو رسالة");
    button.addEventListener("click", () => openReportModal({ kind: "profile", summary: "" }));
    const menu = row.querySelector('[data-testid="button-menu"]');
    const target = menu && menu.parentElement ? menu.parentElement : row;
    if (menu && menu.parentElement) target.insertBefore(button, menu);
    else target.appendChild(button);
  }

  function openReportModal(initial = {}) {
    let root = document.getElementById("kh-report-modal");
    if (root) root.remove();
    root = document.createElement("div");
    root.id = "kh-report-modal";
    root.className = "kh-report-modal";
    root.innerHTML = `<div class="kh-report-backdrop" data-kh-report-close></div>
      <section class="kh-report-sheet" role="dialog" aria-modal="true" aria-labelledby="kh-report-title">
        <header><h2 id="kh-report-title">بلاغ للحماية</h2><button type="button" data-kh-report-close aria-label="إغلاق">✕</button></header>
        <p>وصف المشكل بالتفصيل. ما تكتبش كلمة مرور ولا رمز تحقق.</p>
        <form id="kh-report-form">
          <label>النوع<select id="kh-report-kind"><option value="profile">حساب أو حرفي مشبوه</option><option value="scam">رسالة أو منتج احتيال</option><option value="login">دخول غريب</option><option value="other">حاجة أخرى</option></select></label>
          <label>التفاصيل<textarea id="kh-report-details" rows="4" placeholder="اسم الحساب، الرقم، واش صار..." required></textarea></label>
          <button type="submit" class="kh-sec-btn primary">🚩 أرسل البلاغ للمسؤول</button>
        </form>
      </section>`;
    document.body.appendChild(root);
    $("#kh-report-kind", root).value = initial.kind || "profile";
    if (initial.summary) $("#kh-report-details", root).value = initial.summary;
    root.addEventListener("click", (event) => { if (event.target.closest("[data-kh-report-close]")) root.remove(); });
    $("#kh-report-form", root).addEventListener("submit", (event) => {
      event.preventDefault();
      const kind = $("#kh-report-kind", root).value;
      const details = $("#kh-report-details", root).value.trim();
      if (!details) return;
      saveReport({ kind, summary: details.slice(0, 220), details });
      root.remove();
      renderReports();
      toast("تم إرسال البلاغ. المسؤول غادي يشوفو في لوحة الأمان.");
      speak("وصل البلاغ للمسؤول. شكراً على مساعدتك في حماية الناس.");
    });
  }

  function toast(text) {
    let node = document.getElementById("kh-sec-toast");
    if (!node) { node = document.createElement("div"); node.id = "kh-sec-toast"; node.className = "kh-sec-toast"; document.body.appendChild(node); }
    node.textContent = text;
    node.classList.add("is-show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => node.classList.remove("is-show"), 4200);
  }

  function boot() {
    ensurePanel();
    ensureReportFab();
    setInterval(() => {
      ensurePanel();
      ensureReportFab();
      if (location.pathname === "/police-ai") renderReports();
    }, 1600);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();

  window.__khSecurityPro = { fakeProfileResult, scamResult, loginResult, reports, securityScore };
})();
