/* Khadamati growth module: any profession, seller/customer entry, emergency
   directory, and pay-only-after-work-found flow. Kept separate from the core
   app so the original home/search/booking screens stay untouched. */
(function () {
  "use strict";

  const FOUND_MESSAGE = "لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو.";
  const REGISTERED_AI_MESSAGE = "راك سجلت وبان ملفك للزبائن، مرحبا بيك. أول ما يطلبك زبون نعلموك هنا.";
  function entryMessage() {
    return "التسجيل مجاني، وملفك يبان بعد الدفع إذا فعّل المسؤول مبلغ الدخول للزبائن. رقم هاتفك ما يبانش للناس، وتقدر تكمل ملفك من بعد. الزبائن مجانيون ١٠٠٪.";
  }
  const PRO_KEY = "khadamati.proWorker.v1";
  const PRO_EMAIL_KEY = "khadamati.proEmail.v1";
  const PROS = ["سباك", "كهربائي", "طبيب", "أستاذ", "سائق", "حلاق", "خياط", "مبرمج", "فلاح", "نجار", "ميكانيكي", "تكييف", "نقاش", "بناء", "طباخ", "مصور", "مترجم", "محاسب", "أخرى / مهنة أخرى"];
  const COUNTRY_AR = { DZ: "الجزائر", FR: "فرنسا", MA: "المغرب", TN: "تونس", EG: "مصر", SA: "السعودية", AE: "الإمارات", US: "الولايات المتحدة", GB: "المملكة المتحدة", DE: "ألمانيا", ES: "إسبانيا", IT: "إيطاليا", TR: "تركيا", CA: "كندا", BE: "بلجيكا", CH: "سويسرا", NL: "هولندا", SE: "السويد", QA: "قطر", KW: "الكويت", BH: "البحرين", OM: "عمان", JO: "الأردن", LB: "لبنان", IQ: "العراق", LY: "ليبيا", SD: "السودان", MR: "موريتانيا", SO: "الصومال", DJ: "جيبوتي", KM: "جزر القمر", PS: "فلسطين", SY: "سوريا", YE: "اليمن" };
  const EMERGENCY = {
    DZ: [
      { icon: "🚑", label: "الإسعاف SAMU", number: "115", note: "الحالات الطبية المستعجلة" },
      { icon: "🚒", label: "الحماية المدنية", number: "14", note: "الحرائق والإنقاذ" },
      { icon: "🚓", label: "الشرطة", number: "17", note: "الأمن والشرطة" },
      { icon: "🛡️", label: "الدرك الوطني", number: "1055", note: "خارج المدن والطرق" },
      { icon: "☠️", label: "مركز السموم", number: "021979898", note: "تسمم أو ابتلاع مادة خطرة" },
      { icon: "🏥", label: "أقرب مستشفى", number: "115", note: "اطلب الإسعاف أو استعمل الخريطة" },
      { icon: "💊", label: "صيدلية مناوبة", number: "14", note: "اسأل الحماية المدنية أو الخريطة" }
    ],
    FR: [
      { icon: "🚑", label: "SAMU", number: "15" }, { icon: "🚒", label: "Pompiers", number: "18" },
      { icon: "🚓", label: "Police", number: "17" }, { icon: "🆘", label: "Urgences européennes", number: "112" },
      { icon: "🏥", label: "Hôpital", number: "15" }, { icon: "💊", label: "Pharmacie de garde", number: "3237" }
    ],
    MA: [
      { icon: "🚑", label: "الإسعاف", number: "15" }, { icon: "🚒", label: "الوقاية المدنية", number: "15" },
      { icon: "🚓", label: "الشرطة", number: "19" }, { icon: "🛡️", label: "الدرك", number: "177" },
      { icon: "🏥", label: "المستشفى", number: "15" }, { icon: "💊", label: "صيدلية مناوبة", number: "15" }
    ],
    TN: [
      { icon: "🚑", label: "الإسعاف", number: "190" }, { icon: "🚒", label: "الحماية المدنية", number: "198" },
      { icon: "🚓", label: "الشرطة", number: "197" }, { icon: "🏥", label: "المستشفى", number: "190" },
      { icon: "💊", label: "صيدلية مناوبة", number: "190" }
    ],
    EG: [
      { icon: "🚑", label: "الإسعاف", number: "123" }, { icon: "🚓", label: "الشرطة", number: "122" },
      { icon: "🚒", label: "المطافئ", number: "180" }, { icon: "🏥", label: "المستشفى", number: "123" },
      { icon: "💊", label: "صيدلية مناوبة", number: "123" }
    ],
    SA: [
      { icon: "🚑", label: "الهلال الأحمر", number: "997" }, { icon: "🚓", label: "الشرطة", number: "999" },
      { icon: "🚒", label: "الدفاع المدني", number: "998" }, { icon: "🏥", label: "المستشفى", number: "997" },
      { icon: "💊", label: "صيدلية مناوبة", number: "997" }
    ],
    AE: [
      { icon: "🚑", label: "الإسعاف", number: "998" }, { icon: "🚓", label: "الشرطة", number: "999" },
      { icon: "🚒", label: "الدفاع المدني", number: "997" }, { icon: "🏥", label: "المستشفى", number: "998" },
      { icon: "💊", label: "صيدلية مناوبة", number: "998" }
    ],
    US: [{ icon: "🆘", label: "Emergency", number: "911" }, { icon: "🏥", label: "Hospital", number: "911" }, { icon: "💊", label: "Pharmacy", number: "911" }],
    GB: [{ icon: "🆘", label: "Emergency", number: "999" }, { icon: "🚑", label: "Ambulance", number: "999" }, { icon: "🚓", label: "Police", number: "999" }, { icon: "🏥", label: "Hospital", number: "999" }, { icon: "💊", label: "Pharmacy", number: "111" }],
    DE: [{ icon: "🚑", label: "Notarzt", number: "112" }, { icon: "🚓", label: "Polizei", number: "110" }, { icon: "🚒", label: "Feuerwehr", number: "112" }, { icon: "🏥", label: "Krankenhaus", number: "112" }, { icon: "💊", label: "Apotheke", number: "112" }],
    ES: [{ icon: "🆘", label: "Emergencias", number: "112" }, { icon: "🏥", label: "Hospital", number: "112" }, { icon: "💊", label: "Farmacia", number: "112" }],
    IT: [{ icon: "🆘", label: "Emergenze", number: "112" }, { icon: "🚑", label: "Ambulanza", number: "118" }, { icon: "🚓", label: "Polizia", number: "113" }, { icon: "🏥", label: "Ospedale", number: "112" }, { icon: "💊", label: "Farmacia", number: "112" }],
    TR: [{ icon: "🆘", label: "Acil", number: "112" }, { icon: "🚑", label: "Ambulans", number: "112" }, { icon: "🚓", label: "Polis", number: "112" }, { icon: "🏥", label: "Hastane", number: "112" }, { icon: "💊", label: "Eczane", number: "112" }],
    CA: [{ icon: "🆘", label: "Emergency", number: "911" }, { icon: "🏥", label: "Hospital", number: "911" }, { icon: "💊", label: "Pharmacy", number: "911" }],
    QA: [{ icon: "🚑", label: "الإسعاف", number: "999" }, { icon: "🚓", label: "الشرطة", number: "999" }, { icon: "🏥", label: "المستشفى", number: "999" }],
    KW: [{ icon: "🆘", label: "الطوارئ", number: "112" }, { icon: "🏥", label: "المستشفى", number: "112" }],
    BH: [{ icon: "🆘", label: "الطوارئ", number: "999" }, { icon: "🏥", label: "المستشفى", number: "999" }],
    OM: [{ icon: "🚑", label: "الإسعاف", number: "9999" }, { icon: "🚓", label: "الشرطة", number: "9999" }, { icon: "🏥", label: "المستشفى", number: "9999" }],
    JO: [{ icon: "🆘", label: "الطوارئ", number: "911" }, { icon: "🏥", label: "المستشفى", number: "911" }],
    LB: [{ icon: "🆘", label: "الطوارئ", number: "112" }, { icon: "🏥", label: "المستشفى", number: "112" }],
    IQ: [{ icon: "🆘", label: "الطوارئ", number: "104" }, { icon: "🏥", label: "المستشفى", number: "104" }],
    LY: [{ icon: "🆘", label: "الطوارئ", number: "1515" }, { icon: "🏥", label: "المستشفى", number: "1515" }],
    SD: [{ icon: "🆘", label: "الطوارئ", number: "999" }, { icon: "🏥", label: "المستشفى", number: "999" }],
    MR: [{ icon: "🆘", label: "الطوارئ", number: "117" }, { icon: "🏥", label: "المستشفى", number: "117" }],
    PS: [{ icon: "🆘", label: "الطوارئ", number: "101" }, { icon: "🏥", label: "المستشفى", number: "101" }],
    SY: [{ icon: "🆘", label: "الطوارئ", number: "112" }, { icon: "🏥", label: "المستشفى", number: "112" }],
    YE: [{ icon: "🆘", label: "الطوارئ", number: "191" }, { icon: "🏥", label: "المستشفى", number: "191" }],
    SO: [{ icon: "🆘", label: "الطوارئ", number: "999" }, { icon: "🏥", label: "المستشفى", number: "999" }],
    DJ: [{ icon: "🆘", label: "الطوارئ", number: "17" }, { icon: "🏥", label: "المستشفى", number: "17" }],
    KM: [{ icon: "🆘", label: "الطوارئ", number: "17" }, { icon: "🏥", label: "المستشفى", number: "17" }],
    BE: [{ icon: "🆘", label: "Urgences", number: "112" }, { icon: "🏥", label: "Hôpital", number: "112" }],
    CH: [{ icon: "🆘", label: "Urgences", number: "144" }, { icon: "🚓", label: "Police", number: "117" }, { icon: "🏥", label: "Hôpital", number: "144" }],
    NL: [{ icon: "🆘", label: "Spoed", number: "112" }, { icon: "🏥", label: "Ziekenhuis", number: "112" }],
    SE: [{ icon: "🆘", label: "Nödläge", number: "112" }, { icon: "🏥", label: "Sjukhus", number: "112" }]
  };
  const state = { overlay: null, countries: [], fee: null, worker: null, jobs: [], poll: 0, emergencyCountry: "", toast: 0 };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function lang() { return String((window.Khadamati && window.Khadamati.state && window.Khadamati.state.lang) || "ar").slice(0, 2); }
  function currentCountry() { return String((window.Khadamati && window.Khadamati.state && window.Khadamati.state.countryCode) || "DZ").toUpperCase(); }
  function toast(message) {
    clearTimeout(state.toast);
    let node = document.getElementById("kh-growth-toast");
    if (!node) { node = document.createElement("div"); node.id = "kh-growth-toast"; node.className = "toast"; document.body.appendChild(node); }
    node.textContent = message;
    state.toast = setTimeout(function () { node.remove(); }, 2800);
  }
  async function api(path, options) {
    const opts = options || {};
    const response = await fetch(path, {
      method: opts.method || "GET",
      headers: Object.assign({ "Content-Type": "application/json" }, opts.headers || {}),
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    let data = null;
    try { data = await response.json(); } catch (_error) { data = null; }
    if (!response.ok) throw new Error((data && (data.error || data.message)) || ("HTTP " + response.status));
    return data;
  }
  function readFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !file.size) { resolve(""); return; }
      if (file.size > 1200000) { reject(new Error("الصورة كبيرة بزاف. اختار صورة أصغر من 1.2 ميغا.")); return; }
      const reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || "")); };
      reader.onerror = function () { reject(new Error("ما قدرتش نقرا الصورة.")); };
      reader.readAsDataURL(file);
    });
  }
  function avatarFor(profession) {
    try {
      if (window.KhAvatar && typeof window.KhAvatar.professionAvatar === "function") return window.KhAvatar.professionAvatar(profession || "مهنة");
    } catch (_error) { /* fall through */ }
    return "/icon-192.png";
  }
  function bindPhotoChoice(form) {
    if (!form) return;
    const upload = form.querySelector("[data-kh-photo-upload]");
    const file = form.querySelector('input[name="photo"]');
    const preview = form.querySelector("[data-kh-photo-preview]");
    const profession = form.querySelector('select[name="profession"]');
    const other = form.querySelector('input[name="otherProfession"]');
    const mode = function () {
      const checked = form.querySelector('input[name="photoMode"]:checked');
      return checked ? checked.value : "hidden";
    };
    const currentProfession = function () {
      const value = String((profession && profession.value) || "").trim();
      if (value === "أخرى / مهنة أخرى") return String((other && other.value) || "مهنة").trim() || "مهنة";
      return value || "مهنة";
    };
    const showAvatar = function () {
      if (preview) preview.src = avatarFor(currentProfession());
    };
    const sync = function () {
      if (upload) upload.hidden = mode() !== "upload";
      if (mode() === "hidden") {
        if (file) file.value = "";
        showAvatar();
      }
    };
    form.querySelectorAll('input[name="photoMode"]').forEach(function (radio) { radio.addEventListener("change", sync); });
    if (profession) profession.addEventListener("change", showAvatar);
    if (other) other.addEventListener("input", showAvatar);
    if (file) file.addEventListener("change", function () {
      const chosen = file.files && file.files[0];
      if (!chosen || !preview) return;
      try {
        const reader = new FileReader();
        reader.onload = function () { preview.src = String(reader.result || preview.src); };
        reader.readAsDataURL(chosen);
      } catch (_error) { showAvatar(); }
    });
    sync();
  }
  async function ensureMeta() {
    if (!state.countries.length) {
      try {
        const data = await api("/api/countries");
        state.countries = Array.isArray(data && data.countries) ? data.countries : [];
      } catch (_error) { state.countries = []; }
    }
    if (!state.fee) {
      try { state.fee = await api("/api/growth/fee"); } catch (_error) { state.fee = { registrationFree: true, paymentOnlyWhenWorkFound: true, smallFeeDzd: 100, paymentMethod: "BaridiMob / CCP", smallFeeEnabled: true }; }
    }
  }
  function countryLabel(code) {
    const item = state.countries.find(function (c) { return c.code === String(code || "").toUpperCase(); });
    return COUNTRY_AR[code] || (item && item.name) || code || "الدولة";
  }
  function countryOptions(selected) {
    const list = state.countries.slice().sort(function (a, b) {
      if (a.code === "DZ") return -1;
      if (b.code === "DZ") return 1;
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
    if (!list.length) list.push({ code: "DZ", name: "Algeria", flag: "🇩🇿" });
    return list.map(function (c) {
      return '<option value="' + esc(c.code) + '"' + (String(c.code) === String(selected) ? " selected" : "") + '>' + esc((c.flag ? c.flag + " " : "") + countryLabel(c.code)) + '</option>';
    }).join("");
  }
  function professionOptions(selected) {
    return PROS.map(function (p) { return '<option value="' + esc(p) + '"' + (p === selected ? " selected" : "") + '>' + esc(p) + '</option>'; }).join("");
  }
  function shell(title, subtitle, body, wide) {
    close();
    const overlay = document.createElement("div");
    overlay.className = "kh-growth-overlay";
    overlay.innerHTML = '<section class="kh-growth-card" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"' + (wide ? ' style="max-width:920px"' : "") + '>' +
      '<header class="kh-growth-head"><div><h2>' + esc(title) + '</h2><p>' + esc(subtitle || "") + '</p></div><button type="button" class="kh-growth-close" data-kh-close aria-label="إغلاق">×</button></header>' +
      '<div class="kh-growth-body">' + body + '</div></section>';
    document.body.appendChild(overlay);
    state.overlay = overlay;
    document.body.classList.add("modal-open");
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay || event.target.closest("[data-kh-close]")) close();
    });
    return overlay;
  }
  function close() {
    if (state.poll) { clearInterval(state.poll); state.poll = 0; }
    if (state.overlay) { state.overlay.remove(); state.overlay = null; }
    document.body.classList.remove("modal-open");
  }
  function showError(form, message) {
    let node = form.querySelector("[data-kh-error]");
    if (!node) { node = document.createElement("p"); node.className = "kh-growth-error"; node.setAttribute("data-kh-error", ""); form.appendChild(node); }
    node.textContent = message;
  }
  function clearError(form) { const node = form.querySelector("[data-kh-error]"); if (node) node.remove(); }

  const WILAYAS = ["أدرار","الشلف","الأغواط","أم البواقي","باتنة","بجاية","بسكرة","بشار","البليدة","البويرة","تمنراست","تبسة","تلمسان","تيارت","تيزي وزو","الجزائر","الجلفة","جيجل","سطيف","سعيدة","سكيكدة","سيدي بلعباس","عنابة","قالمة","قسنطينة","المدية","مستغانم","المسيلة","معسكر","ورقلة","وهران","البيض","إليزي","برج بوعريريج","بومرداس","الطارف","تندوف","تيسمسيلت","الوادي","خنشلة","سوق أهراس","تيبازة","ميلة","عين الدفلى","النعامة","عين تموشنت","غرداية","غليزان","تيميمون","برج باجي مختار","أولاد جلال","بني عباس","عين صالح","عين قزام","تقرت","جانت","المغير","المنيعة"];
  const SHOP_TYPES = ["مواد غذائية","ملابس","أحذية","هواتف وإكسسوارات","إلكترونيات","أدوات منزلية","أثاث","مطبخ","سيارات","جمال وعناية","حلويات","خضر وفواكه","أخرى"];
  const WIZARD = { kind: "pro", step: 1, draft: {}, photo: "", photoHidden: true, busy: false };

  function openPro() {
    ensureMeta().then(function () {
      const saved = readSavedWorker();
      if (saved) {
        state.worker = saved;
        showProDashboard(saved, false);
        return;
      }
      openRegisterWizard("pro");
    }).catch(function (error) { toast(error.message || "تعذّر فتح التسجيل."); });
  }
  function openSeller() { openRegisterWizard("seller"); }
  function openCustomer() { openRegisterWizard("customer"); }

  function openRegisterWizard(kind) {
    WIZARD.kind = kind || "pro";
    WIZARD.step = 1;
    WIZARD.draft = {};
    WIZARD.photo = "";
    WIZARD.photoHidden = true;
    WIZARD.busy = false;
    renderWizard();
  }
  function wizardCopy() {
    return {
      pro: { title: "تسجيل كمهني", step1: "اسمك، مهنتك، ولايتك، ورقمك", step2: "صورة اختيارية", name: "الاسم", namePh: "مثال: محمد", trade: "المهنة", tradePh: "اكتب مهنتك، أي مهنة", success: "راك سجلت وبان ملفك 🎉" },
      seller: { title: "تسجيل حانوت", step1: "اسم الحانوت، نوعه، ولايتك، ورقمك", step2: "صورة اختيارية", name: "اسم الحانوت", namePh: "مثال: حانوت النور", trade: "نوع الحانوت", tradePh: "اكتب نوع الحانوت", success: "راك سجلت وبان حانوتك 🎉" },
      customer: { title: "أنا زبون", step1: "اسمك، رقمك، وولايتك", step2: "صورة اختيارية", name: "الاسم", namePh: "مثال: أمين", trade: "واش تحوس؟", tradePh: "اختياري: سباك، حانوت، خدمة...", success: "راك سجلت 🎉" }
    }[WIZARD.kind] || {};
  }
  function wizardProgress(step) {
    return '<div class="kh-wiz-progress"><div class="kh-wiz-progress-top"><span>خطوة ' + step + ' من 2</span><b>' + (step === 1 ? 'المعلومات الأساسية' : 'الصورة') + '</b></div><div class="kh-wiz-bar"><i style="width:' + (step === 1 ? 50 : 100) + '%"></i></div></div>';
  }
  function wilayaControl(value) {
    const country = currentCountry();
    if (country === "DZ") {
      return '<select name="city" autocomplete="address-level1"><option value="">اختار الولاية</option>' + WILAYAS.map(function (w) { return '<option value="' + esc(w) + '"' + (w === value ? ' selected' : '') + '>' + esc(w) + '</option>'; }).join('') + '</select>';
    }
    return '<input name="city" autocomplete="address-level1" value="' + esc(value || '') + '" placeholder="المدينة / المنطقة">';
  }
  function wizardStep1() {
    const copy = wizardCopy();
    const country = currentCountry();
    const tradeLabel = WIZARD.kind === "seller" ? copy.trade : WIZARD.kind === "customer" ? copy.trade : "المهنة";
    const tradeHint = WIZARD.kind === "pro" ? "أي مهنة مسموحة. إذا ما لقيتها في اللائحة، اكتبها بيدك." : WIZARD.kind === "seller" ? "أي نوع حانوت مسموح. اكتبه بيدك إذا ما لقيتوش." : "اختياري، تقدر تخليه فارغ.";
    return wizardProgress(1) +
      '<form id="kh-wiz-form" class="kh-wiz-form" novalidate>' +
      '<label class="kh-wiz-field"><span>' + esc(copy.name) + ' <b>*</b></span><input name="name" autocomplete="name" placeholder="' + esc(copy.namePh) + '"></label>' +
      (WIZARD.kind === "customer" ? '' : '<label class="kh-wiz-field"><span>' + esc(tradeLabel) + ' <b>*</b></span><input name="trade" list="kh-wiz-trade-list" placeholder="' + esc(copy.tradePh) + '"><small class="kh-wiz-hint">' + esc(tradeHint) + '</small><datalist id="kh-wiz-trade-list">' + (WIZARD.kind === "seller" ? SHOP_TYPES : PROS).filter(function (x) { return x.indexOf("أخرى") !== 0; }).map(function (x) { return '<option value="' + esc(x) + '"></option>'; }).join('') + '</datalist></label>') +
      '<label class="kh-wiz-field"><span>' + (country === "DZ" ? "الولاية" : "المدينة / المنطقة") + ' <b>*</b></span>' + wilayaControl("") + '</label>' +
      '<label class="kh-wiz-field"><span>رقم الهاتف <b>*</b></span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="05xxxxxxxx"><small class="kh-wiz-privacy">🔒 رقمك ما يبانش للناس.</small></label>' +
      (WIZARD.kind === "customer" ? '<label class="kh-wiz-field"><span>البريد الإلكتروني <small>(اختياري)</small></span><input name="email" type="email" inputmode="email" autocomplete="email" placeholder="name@example.com"></label>' : '') +
      '<div data-kh-wizard-error class="kh-wiz-general" hidden></div>' +
      '<button type="button" class="kh-wiz-primary" id="kh-wiz-next">التالي ←</button>' +
      '<button type="button" class="kh-wiz-link" data-kh-close>إلغاء</button>' +
      '</form>';
  }
  function wizardStep2() {
    const copy = wizardCopy();
    const profession = WIZARD.draft.trade || (WIZARD.kind === "seller" ? "حانوت" : WIZARD.kind === "customer" ? "زبون" : "مهنة");
    const preview = WIZARD.photo || avatarFor(profession);
    return wizardProgress(2) +
      '<form id="kh-wiz-form" class="kh-wiz-form" novalidate>' +
      '<div class="kh-wiz-photo"><img id="kh-wiz-photo-preview" src="' + esc(preview) + '" alt=""><div><b>اختار صورة ولا خليها مخفية</b><small>صورة اختيارية. إذا خبيتها، نعرضو أيقونة جميلة خاصة بمهنتك.</small></div></div>' +
      '<input type="file" id="kh-wiz-photo-input" accept="image/*" hidden>' +
      '<button type="button" class="kh-wiz-soft" id="kh-wiz-photo-btn">📷 اختار صورة من الهاتف</button>' +
      '<div data-kh-wizard-error class="kh-wiz-general" hidden></div>' +
      '<button type="submit" class="kh-wiz-primary" id="kh-wiz-submit">سجلني ✅</button>' +
      '<button type="button" class="kh-wiz-skip" id="kh-wiz-skip">تخطى الصورة</button>' +
      '<button type="button" class="kh-wiz-link" id="kh-wiz-back">→ رجوع</button>' +
      '<p class="kh-wiz-privacy-line">🔒 رقمك ما يبانش للناس. تقدر تكمل الوصف والسعر من بعد.</p>' +
      '</form>';
  }
  function renderWizard() {
    const copy = wizardCopy();
    shell(copy.title, WIZARD.step === 1 ? copy.step1 : copy.step2, WIZARD.step === 1 ? wizardStep1() : wizardStep2());
    const form = document.getElementById("kh-wiz-form");
    if (!form) return;
    if (WIZARD.step === 1) {
      const next = document.getElementById("kh-wiz-next");
      if (next) next.addEventListener("click", validateWizardStep1);
      const trade = form.querySelector('input[name="trade"]');
      if (trade) trade.addEventListener("input", function () {
        const preview = document.getElementById("kh-wiz-photo-preview");
        if (preview && WIZARD.kind !== "customer") preview.src = avatarFor(trade.value || "مهنة");
      });
      const first = form.querySelector('input[name="name"]');
      if (first) setTimeout(function () { try { first.focus({ preventScroll: true }); } catch (_e) {} }, 80);
      return;
    }
    const back = document.getElementById("kh-wiz-back");
    if (back) back.addEventListener("click", function () { WIZARD.step = 1; renderWizard(); });
    const photoBtn = document.getElementById("kh-wiz-photo-btn");
    const photoInput = document.getElementById("kh-wiz-photo-input");
    if (photoBtn && photoInput) photoBtn.addEventListener("click", function () { photoInput.click(); });
    if (photoInput) photoInput.addEventListener("change", function () {
      const file = photoInput.files && photoInput.files[0];
      if (!file) return;
      readFile(file).then(function (dataUrl) {
        WIZARD.photo = dataUrl;
        WIZARD.photoHidden = false;
        const preview = document.getElementById("kh-wiz-photo-preview");
        if (preview) preview.src = dataUrl;
        toast("الصورة واجدة. اضغط سجلني.");
      }).catch(function (error) { toast(error.message || "ما قدرناش نقراو الصورة."); });
    });
    const skip = document.getElementById("kh-wiz-skip");
    if (skip) skip.addEventListener("click", function () { submitWizard(true); });
    form.addEventListener("submit", function (event) { event.preventDefault(); submitWizard(false); });
  }
  function clearWizardErrors(form) {
    if (!form) return;
    form.querySelectorAll(".kh-wiz-error").forEach(function (node) { node.remove(); });
    form.querySelectorAll('[aria-invalid="true"]').forEach(function (node) { node.removeAttribute("aria-invalid"); });
    const general = form.querySelector("[data-kh-wizard-error]");
    if (general) { general.hidden = true; general.textContent = ""; }
  }
  function fieldError(input, message) {
    if (!input) return;
    const field = input.closest(".kh-wiz-field") || input.parentElement;
    let node = field && field.querySelector(".kh-wiz-error");
    if (!node) {
      node = document.createElement("small");
      node.className = "kh-wiz-error";
      field.appendChild(node);
    }
    node.textContent = message;
    input.setAttribute("aria-invalid", "true");
    try { input.focus({ preventScroll: false }); } catch (_e) { input.focus(); }
  }
  function wizardGeneralError(form, message) {
    const node = form && form.querySelector("[data-kh-wizard-error]");
    if (!node) { toast(message); return; }
    node.hidden = false;
    node.textContent = message;
  }
  function validateWizardStep1() {
    const form = document.getElementById("kh-wiz-form");
    if (!form) return;
    clearWizardErrors(form);
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const trade = String(data.get("trade") || "").trim();
    const city = String(data.get("city") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const email = String(data.get("email") || "").trim();
    const country = currentCountry();
    if (name.length < 2) return fieldError(form.querySelector('input[name="name"]'), "اكتب اسمك هنا، حرفين على الأقل.");
    if (WIZARD.kind !== "customer" && trade.length < 2) return fieldError(form.querySelector('input[name="trade"]'), WIZARD.kind === "seller" ? "اكتب نوع الحانوت، أي نوع تقدر." : "اكتب مهنتك، أي مهنة تقدر.");
    if (!city) return fieldError(form.querySelector('[name="city"]'), country === "DZ" ? "اختار ولايتك من اللائحة." : "اكتب مدينتك أو منطقتك.");
    if (country !== "DZ" && city === "أدرار") return fieldError(form.querySelector('[name="city"]'), "أدرار تظهر فقط داخل الجزائر.");
    if (String(phone).replace(/\D/g, "").length < 8) return fieldError(form.querySelector('input[name="phone"]'), "اكتب رقم هاتف صحيح، 8 أرقام على الأقل.");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fieldError(form.querySelector('input[name="email"]'), "اكتب بريد إلكتروني صحيح، ولا خليه فارغ.");
    WIZARD.draft = { name: name, trade: trade, city: city, phone: phone, email: email, countryCode: country };
    WIZARD.step = 2;
    renderWizard();
  }
  async function submitWizard(skipPhoto) {
    if (WIZARD.busy) return;
    const form = document.getElementById("kh-wiz-form");
    const button = document.getElementById("kh-wiz-submit");
    const draft = WIZARD.draft || {};
    const photoHidden = skipPhoto || !WIZARD.photo;
    const photo = photoHidden ? avatarFor(draft.trade || "مهنة") : WIZARD.photo;
    WIZARD.busy = true;
    if (button) { button.disabled = true; button.textContent = "جاري التسجيل..."; }
    try {
      if (WIZARD.kind === "pro") {
        const email = (window.Khadamati && window.Khadamati.state && window.Khadamati.state.user && window.Khadamati.state.user.email) || savedEmail() || ("pro-" + Date.now() + "@khadamati.local");
        const result = await api("/api/growth/register", {
          method: "POST",
          body: {
            email: email, name: draft.name, phone: draft.phone, city: draft.city, countryCode: draft.countryCode,
            profession: draft.trade, category: draft.trade, priceDzd: 0, description: "",
            photoUrl: photo, photoHidden: photoHidden
          }
        });
        if (result.blocked) { showProBlocked(result); return; }
        localStorage.setItem(PRO_EMAIL_KEY, email);
        localStorage.setItem(PRO_KEY, JSON.stringify(result.worker));
        state.worker = result.worker;
        state.jobs = [];
        if (window.Khadamati && window.Khadamati.setCountry) await window.Khadamati.setCountry(draft.countryCode);
        persistReactWorker(result.worker, draft.countryCode, draft.trade, email);
        if (window.Khadamati && window.Khadamati.refreshWorkers) await window.Khadamati.refreshWorkers();
        try { window.dispatchEvent(new CustomEvent("khadamati:workers-updated", { detail: { worker: result.worker } })); } catch (_e) {}
        if (result.feeRequired) { showWizardFee(result.worker, email, result); return; }
        showRegistrationSuccess("pro", result.worker);
        return;
      }
      if (WIZARD.kind === "seller") {
        const token = newShopToken();
        const result = await api("/api/shops", {
          method: "POST",
          body: {
            sellerToken: token, name: draft.name, category: draft.trade, wilaya: draft.city,
            commune: "", phone: draft.phone, whatsapp: draft.phone, description: "",
            photo: photoHidden ? "" : photo, logo: photoHidden ? "" : photo, openNow: true
          }
        });
        const shop = Object.assign({}, result.shop || {}, {
          name: draft.name, category: draft.trade, wilaya: draft.city, phone: draft.phone,
          whatsapp: draft.phone, photo: photoHidden ? "" : photo, logo: photoHidden ? "" : photo,
          ownerTokenHash: shopHash(token), createdAt: new Date().toISOString()
        });
        saveShopLocally(shop, token);
        try { window.dispatchEvent(new CustomEvent("khadamati:shops-updated", { detail: { shop: shop } })); } catch (_e) {}
        showRegistrationSuccess("seller", shop);
        return;
      }
      const user = {
        role: "customer", fullName: draft.name, name: draft.name, phone: draft.phone,
        city: draft.city, countryCode: draft.countryCode, email: draft.email || "",
        photoUrl: photo, photoHidden: photoHidden
      };
      if (window.Khadamati && window.Khadamati.setUser) window.Khadamati.setUser(user);
      try { localStorage.setItem("khadamati.user", JSON.stringify(user)); } catch (_e) {}
      showRegistrationSuccess("customer", user);
    } catch (error) {
      WIZARD.busy = false;
      if (button) { button.disabled = false; button.textContent = "سجلني ✅"; }
      wizardGeneralError(form, error.message || "تعذّر التسجيل. عاود المحاولة.");
    }
  }
  function showWizardFee(worker, email, result) {
    const amount = Number(result.smallFeeDzd || 0);
    const method = String(result.paymentMethod || "BaridiMob / CCP");
    shell("ملفك محفوظ", "خطوة صغيرة باش يبان ملفك", '' +
      '<div class="kh-wiz-fee">' +
      '<div class="kh-wiz-fee-icon">🔒</div>' +
      '<b>ملفك مخفي حتى تدفع المبلغ الصغير مرة واحدة فقط عند أول دخول.</b>' +
      '<p>المبلغ: <strong>' + esc(String(amount)) + ' دج</strong> · طريقة الدفع: ' + esc(method) + '</p>' +
      '<p>بعد الدفع يبان ملفك للزبائن ويشتغل الذكاء الاصطناعي معاك. ما يتكررش.</p>' +
      '<button type="button" class="kh-wiz-primary" id="kh-wiz-pay">خلّصت، فعّل ملفي</button>' +
      '<button type="button" class="kh-wiz-soft" data-kh-close>ندفع من بعد</button>' +
      '</div>');
    const pay = document.getElementById("kh-wiz-pay");
    if (!pay) return;
    pay.addEventListener("click", function () {
      pay.disabled = true; pay.textContent = "جاري التأكيد...";
      api("/api/craftsman/pay", { method: "POST", body: { email: email } }).then(function () {
        const updated = Object.assign({}, worker, { feePaid: true });
        try { localStorage.setItem(PRO_KEY, JSON.stringify(updated)); } catch (_e) {}
        state.worker = updated;
        try { window.dispatchEvent(new CustomEvent("khadamati:workers-updated", { detail: { worker: updated } })); } catch (_e) {}
        showRegistrationSuccess("pro", updated);
      }).catch(function (error) {
        pay.disabled = false; pay.textContent = "خلّصت، فعّل ملفي";
        toast(error.message || "ما قدرناش نأكدو الدفع. عاود المحاولة.");
      });
    });
  }
  function newShopToken() {
    try {
      const bytes = new Uint8Array(24);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    } catch (_e) { return "shop-" + Date.now() + "-" + Math.random().toString(36).slice(2); }
  }
  function shopHash(token) {
    let h = 2166136261;
    for (let i = 0; i < token.length; i += 1) { h ^= token.charCodeAt(i); h = Math.imul(h, 16777619); }
    return "h" + (h >>> 0).toString(16);
  }
  function saveShopLocally(shop, token) {
    try {
      const key = "khadamati.shops.v1";
      const current = JSON.parse(localStorage.getItem(key) || "[]");
      const list = Array.isArray(current) ? current.filter(function (item) { return String(item.id) !== String(shop.id); }) : [];
      localStorage.setItem(key, JSON.stringify([shop].concat(list)));
      localStorage.setItem("khadamati.shop-session.v1", JSON.stringify({ shopId: shop.id, token: token }));
    } catch (_e) { /* storage may be full */ }
  }
  function publicCardMarkup(kind, item) {
    const name = String(item.name || item.fullName || "").trim();
    const meta = kind === "seller"
      ? [item.category, item.wilaya].filter(Boolean).join(" · ")
      : [item.profession || item.category, item.city, item.countryCode].filter(Boolean).join(" · ");
    const photo = kind === "seller"
      ? (item.photo || item.logo || "/backgrounds/shops.jpg")
      : (item.photoUrl || avatarFor(item.profession || item.category || "مهنة"));
    const link = kind === "pro" ? "/worker/" + encodeURIComponent(item.id) : kind === "seller" ? "/shops/" + encodeURIComponent(item.id) : "/services";
    return '<article class="kh-live-card kh-wiz-public-card"><img class="kh-live-avatar" src="' + esc(photo) + '" alt=""><div class="kh-live-copy"><strong dir="auto">' + esc(name || "ملف") + '</strong><small dir="auto">' + esc(meta || "") + '</small></div><a class="kh-live-link" href="' + link + '">عرض الملف</a></article>';
  }
  function showRegistrationSuccess(kind, item) {
    const isPro = kind === "pro";
    const isSeller = kind === "seller";
    const title = isPro ? "راك سجلت وبان ملفك 🎉" : isSeller ? "راك سجلت وبان حانوتك 🎉" : "راك سجلت 🎉";
    const link = isPro ? "/worker/" + encodeURIComponent(item.id) : isSeller ? "/shops/" + encodeURIComponent(item.id) : "/services";
    shell(title, isPro ? "هكذا يبان ملفك للزوار في الرئيسية" : isSeller ? "هكذا يبان حانوتك للزوار" : "حسابك جاهز، مرحبا بيك", '' +
      '<div class="kh-wiz-success">' +
      '<div class="kh-wiz-success-head"><span>🎉</span><div><b>' + esc(item.name || item.fullName || "") + '</b><small>' + (isPro ? "ملفك ظاهر للزوار. رقمك ما يبانش." : isSeller ? "حانوتك ظاهر للزوار. رقمك ما يبانش." : "تقدر تتصفح وتطلب من درك.") + '</small></div></div>' +
      '<p class="kh-wiz-success-label">' + (isPro ? "هكذا يبان ملفك تحت في الرئيسية:" : isSeller ? "هكذا يبان حانوتك:" : "حسابك:") + '</p>' +
      publicCardMarkup(kind, item) +
      '<div class="kh-wiz-success-actions">' +
      '<a class="kh-wiz-primary" href="' + link + '" data-kh-success-view>' + (isPro ? "شوف ملفي" : isSeller ? "شوف حانوتي" : "تصفح الحرفيين") + '</a>' +
      '<button type="button" class="kh-wiz-soft" data-kh-success-share>شارك رابطي</button>' +
      (isPro ? '<button type="button" class="kh-wiz-link" data-kh-success-later>كمل ملفي من بعد</button>' : isSeller ? '<a class="kh-wiz-link" href="/my-shop">كمل ملفي من بعد</a>' : '<a class="kh-wiz-link" href="/shops">تصفح الحوانيت</a>') +
      '</div>' +
      '<p class="kh-wiz-privacy-line">🔒 رقمك ما يبانش للناس. تقدر تكمل ملفك من بعد.</p>' +
      '</div>');
    const share = document.querySelector("[data-kh-success-share]");
    if (share) share.addEventListener("click", function () {
      const url = location.origin + link;
      if (navigator.share) {
        navigator.share({ title: item.name || "خدماتي", text: "شوف ملفي في خدماتي", url: url }).catch(function () {});
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { toast("تنسخ رابطك. شاركوه مع الناس."); }).catch(function () { toast(url); });
      } else { toast(url); }
    });
    const laterBtn = document.querySelector("[data-kh-success-later]");
    if (laterBtn) laterBtn.addEventListener("click", function () {
      close();
      toast("تقدر تكمل ملفك من «حسابي» وقت ما تحب.");
    });
  }
  function profileCompletion(worker) {
    let score = 20;
    if (!worker.photoHidden) score += 20;
    if (String(worker.description || "").trim()) score += 20;
    if (Number(worker.priceDzd || 0) > 0) score += 20;
    if (String(worker.hoursNote || "").trim() || worker.openFrom || worker.openTo) score += 10;
    if (String(worker.whatsappPhone || worker.phone || "").trim()) score += 10;
    return Math.max(0, Math.min(100, score));
  }
  function readSavedWorker() {
    try { return JSON.parse(localStorage.getItem(PRO_KEY) || "null"); } catch (_error) { return null; }
  }
  function savedEmail() {
    try { return localStorage.getItem(PRO_EMAIL_KEY) || ""; } catch (_error) { return ""; }
  }
  function savedOwnerKey() {
    const saved = readSavedWorker();
    return String((saved && saved.ownerKey) || (state.worker && state.worker.ownerKey) || "");
  }
  function showProBlocked(result) {
    shell("تحقق أمني", "الملف موقوف مؤقتاً", '' +
      '<div class="kh-growth-warn">' + esc(result.message || "هذا الملف مشابه لملف آخر. ما نقدرش ننشره حتى يتحقق المسؤول.") + '</div>' +
      '<p style="margin-top:10px">إذا كنت صاحب الملف، تواصل مع مسؤول خدماتي من صفحة «حسابي» ولا من «نظام الحماية». ما تشاركش كلمة المرور مع أي شخص.</p>' +
      '<button type="button" class="kh-growth-btn soft block" data-kh-close>حسناً</button>');
  }
  function showProDashboard(worker, justRegistered) {
    const title = justRegistered ? "راك سجلت بنجاح ✅" : "ملفي المهني";
    const photo = String(worker.photoUrl || "").trim();
    const usablePhoto = /^data:image\//i.test(photo) || /^https?:\/\//i.test(photo) || photo.startsWith("/");
    const photoSrc = usablePhoto ? photo : avatarFor(worker.profession || worker.category || "مهنة");
    const avatar = '<img src="' + esc(photoSrc) + '" alt="' + esc(worker.name || "مهني") + '" style="width:58px;height:58px;border-radius:16px;object-fit:cover;flex:0 0 58px;border:2px solid #fff;box-shadow:0 4px 12px rgba(15,23,42,.14)">';
    const completion = profileCompletion(worker);
    const body = '' +
      (justRegistered ? '<div class="kh-growth-success" style="display:flex;gap:12px;align-items:flex-start"><span>✅</span><div><strong>ملفك جاهز وبان مباشرة</strong><p style="margin-top:4px">' + esc(REGISTERED_AI_MESSAGE) + '</p></div></div>' : '') +
      (justRegistered ? '' : '<div class="kh-growth-note" style="margin-top:10px">' + esc(entryMessage()) + '</div>') +
      (justRegistered ? '' : '<div class="kh-wiz-completion"><div><b>ملفك كامل بنسبة ' + completion + '%</b><small>زيد صورة، وصف، وسعر وقت ما تحب. هاد الشي ما يمنعكش تخدم.</small></div><div class="kh-wiz-completion-bar"><i style="width:' + completion + '%"></i></div><a href="/profile">كمل ملفي</a></div>') +
      '<div class="kh-growth-profile" style="margin-top:10px;display:flex;gap:12px;align-items:center;text-align:start">' + avatar + '<div style="min-width:0;display:flex;flex-direction:column;gap:3px"><b>' + esc(worker.name || "مهني") + '</b><small>' + esc(worker.profession || worker.category || "مهنة") + ' · ' + esc(worker.city || "") + ' · ' + esc(countryLabel(worker.countryCode)) + '</small><small>هاتف: ' + esc(worker.whatsappPhone || worker.phone || "") + ' · السعر: ' + esc(worker.priceDzd || 0) + ' دج</small><small>' + esc(worker.description || "ما كاينش وصف إضافي.") + '</small></div></div>' +
      '<div class="kh-growth-photo-edit">' +
      '<input type="file" accept="image/*" data-kh-new-photo hidden>' +
      '<button type="button" class="kh-growth-btn soft" data-kh-photo-change>تغيير الصورة</button>' +
      '<button type="button" class="kh-growth-btn soft" data-kh-photo-hide>إخفاء الصورة واستعمال أيقونة مهنتي</button>' +
      '<small>الصورة اختيارية. إذا خبيتها، نعرضو أيقونة مهنتك للزوار.</small>' +
      '</div>' +
      '<div class="kh-growth-actions"><button type="button" class="kh-growth-btn green" data-kh-view-profile="' + esc(worker.id) + '">عرض ملفي في البحث</button><a class="kh-growth-btn soft" href="/services">تصفح الحرفيين</a><button type="button" class="kh-growth-btn soft" data-kh-refresh-jobs>تحديث الطلبات</button></div>' +
      '<h3 style="margin:16px 0 4px">طلبات الزبائن</h3><p style="margin:0 0 8px">ملفك ظاهر للزبائن. أول ما يطلبك زبون، تبان هنا خدمة حقيقية ونعلموك.</p>' +
      '<div class="kh-growth-jobs" id="kh-growth-jobs"><div class="kh-growth-loading">جاري تحميل الطلبات...</div></div>';
    shell(title, "ملفك ظاهر للزبائن، وأول ما يطلبك زبون نعلموك هنا", body);
    bindDashboard(worker);
    loadJobs(worker);
    if (state.poll) clearInterval(state.poll);
    state.poll = setInterval(function () { if (state.overlay) loadJobs(worker, true); }, 9000);
  }
  function bindDashboard(worker) {
    const overlay = state.overlay;
    if (!overlay) return;
    const view = overlay.querySelector("[data-kh-view-profile]");
    if (view) view.addEventListener("click", function () {
      close();
      if (window.Khadamati && window.Khadamati.state) {
        window.Khadamati.state.countryCode = String(worker.countryCode || "DZ").toUpperCase();
        try { localStorage.setItem("khadamati.country", window.Khadamati.state.countryCode); } catch (_error) {}
      }
      try { localStorage.setItem("khadamati.openWorkerName", worker.name || ""); } catch (_error) {}
      location.href = "/services";
    });
    const refresh = overlay.querySelector("[data-kh-refresh-jobs]");
    if (refresh) refresh.addEventListener("click", function () { loadJobs(worker); });
    const photoInput = overlay.querySelector("[data-kh-new-photo]");
    const photoChange = overlay.querySelector("[data-kh-photo-change]");
    if (photoChange && photoInput) {
      photoChange.addEventListener("click", function () { photoInput.click(); });
      photoInput.addEventListener("change", function () {
        const file = photoInput.files && photoInput.files[0];
        if (!file) return;
        readFile(file).then(function (dataUrl) {
          return updateWorkerPhoto(worker, dataUrl, false, photoChange);
        }).catch(function (error) {
          toast(error.message || "ما قدرناش نقراو الصورة.");
        });
      });
    }
    const photoHide = overlay.querySelector("[data-kh-photo-hide]");
    if (photoHide) photoHide.addEventListener("click", function () {
      updateWorkerPhoto(worker, avatarFor(worker.profession || worker.category || "مهنة"), true, photoHide);
    });
    overlay.addEventListener("click", function (event) {
      const pay = event.target.closest("[data-kh-pay-job]");
      if (pay) {
        const jobId = pay.getAttribute("data-kh-pay-job");
        const input = overlay.querySelector('[data-kh-proof="' + jobId + '"]');
        if (!input || !input.files || !input.files[0]) { toast("اختار صورة إثبات الدفع الأول."); return; }
        pay.disabled = true; pay.textContent = "جاري الإرسال...";
        readFile(input.files[0]).then(function (proof) {
          return api("/api/growth/jobs/" + encodeURIComponent(jobId) + "/proof", { method: "POST", body: { email: savedEmail(), ownerKey: savedOwnerKey(), proof: proof, paymentMethod: (state.fee && state.fee.paymentMethod) || "BaridiMob / CCP" } });
        }).then(function () {
          toast("وصل إثبات الدفع. راح يأكد المسؤول قريباً.");
          loadJobs(worker);
        }).catch(function (error) {
          pay.disabled = false; pay.textContent = "أرسل إثبات الدفع";
          toast(error.message || "تعذّر إرسال الإثبات.");
        });
      }
      const contact = event.target.closest("[data-kh-call]");
      if (contact) return;
    });
  }
  async function updateWorkerPhoto(worker, photoUrl, photoHidden, button) {
    if (button) { button.disabled = true; }
    try {
      const result = await api("/api/workers/photo", {
        method: "POST",
        body: {
          email: savedEmail(),
          ownerKey: savedOwnerKey(),
          workerId: worker.id,
          photoUrl: photoUrl,
          photoHidden: photoHidden
        }
      });
      const updated = Object.assign({}, worker, result.worker || {}, {
        photoUrl: (result.worker && result.worker.photoUrl) || photoUrl,
        photoHidden: Boolean(photoHidden)
      });
      try { localStorage.setItem(PRO_KEY, JSON.stringify(updated)); } catch (_error) { /* storage full */ }
      state.worker = updated;
      try { window.dispatchEvent(new CustomEvent("khadamati:workers-updated", { detail: { worker: updated } })); } catch (_error) { /* older browsers */ }
      toast(photoHidden ? "تم إخفاء الصورة. أيقونة مهنتك تبان للزوار." : "تم تحديث صورتك.");
      showProDashboard(updated, false);
    } catch (error) {
      if (button) { button.disabled = false; }
      toast(error.message || "ما قدرناش نحدّثو الصورة. عاود المحاولة.");
    }
  }
  async function loadJobs(worker, silent) {
    const box = document.getElementById("kh-growth-jobs");
    if (!box) return;
    if (!silent) box.innerHTML = '<div class="kh-growth-loading">جاري تحميل الطلبات...</div>';
    try {
      const email = savedEmail();
      const ownerKey = savedOwnerKey();
      if (!email && !ownerKey) { box.innerHTML = '<div class="kh-growth-warn">ما لقيناش بريد الملف. عاود سجّل ملفك.</div>'; return; }
      const data = await api("/api/growth/jobs?email=" + encodeURIComponent(email) + "&ownerKey=" + encodeURIComponent(ownerKey));
      state.jobs = Array.isArray(data && data.jobs) ? data.jobs : [];
      box.innerHTML = renderJobs(state.jobs);
    } catch (error) {
      if (!silent) box.innerHTML = '<div class="kh-growth-warn">ما قدرناش نجيبو الطلبات درك. عاود المحاولة.</div>';
    }
  }
  function renderJobs(jobs) {
    if (!jobs.length) {
      return '<div class="kh-growth-warn">ما كاينش طلب زبون مطابق درك. ملفك جاهز، وأول ما يطلبك زبون يبان هنا مع اسمه ورقمه.</div>';
    }
    return jobs.map(function (job) {
      const visible = Boolean(job.customerVisible);
      const status = String(job.paymentStatus || "unpaid");
      const pill = status === "paid" || status === "not_required" ? "paid" : status === "pending" ? "pending" : "unpaid";
      const label = pill === "paid" ? "مدفوع ومؤكد" : pill === "pending" ? "بانتظار تأكيد المسؤول" : "بانتظار الدفع";
      let body = '<strong>' + esc(job.profession || "خدمة") + ' · ' + esc(job.city || "") + ' <span class="kh-growth-pill ' + pill + '">' + label + '</span></strong>';
      if (!visible) {
        body += '<small>خدمة حقيقية مطابقة لملفك. اسم الزبون ورقمه وعنوانه مخفيين حتى تأكيد الدفع.</small>';
        if (status === "pending") {
          body += '<div class="kh-growth-warn" style="margin-top:8px">وصل إثبات الدفع، وبانتظار تأكيد المسؤول. ما تنبعثش معلومات الزبون قبل التأكيد.</div>';
        } else {
          body += '<div class="kh-growth-warn" style="margin-top:8px">' + esc(FOUND_MESSAGE) + '</div>' +
            '<div class="kh-growth-grid" style="margin-top:8px"><label class="kh-growth-field"><span>المبلغ</span><input value="' + esc(job.feeDzd || (state.fee && state.fee.smallFeeDzd) || 100) + ' دج" readonly></label><label class="kh-growth-field"><span>طريقة الدفع</span><input value="' + esc(job.paymentMethod || (state.fee && state.fee.paymentMethod) || "BaridiMob / CCP") + '" readonly></label></div>' +
            '<label class="kh-growth-field" style="margin-top:8px"><span>صورة إثبات الدفع *</span><input type="file" accept="image/*" data-kh-proof="' + esc(job.id) + '"></label>' +
            '<button type="button" class="kh-growth-btn green" data-kh-pay-job="' + esc(job.id) + '">أرسل إثبات الدفع</button>';
        }
      } else {
        body += '<small>الزبون: <b>' + esc(job.customerName || "زبون") + '</b> · 📞 <b>' + esc(job.phone || "") + '</b></small><small>📍 ' + esc(job.address || "") + '</small>' +
          '<div class="kh-growth-actions"><a class="kh-growth-btn green" href="tel:' + esc(String(job.phone || "").replace(/[^\d+]/g, "")) + '">اتصل بالزبون</a><a class="kh-growth-btn soft" href="https://wa.me/' + esc(String(job.phone || "").replace(/\D/g, "")) + '" target="_blank" rel="noopener">واتساب</a></div>';
      }
      return '<article class="kh-growth-job">' + body + '</article>';
    }).join("");
  }

  function openEmergency() {
    ensureMeta().then(function () {
      state.emergencyCountry = state.emergencyCountry || currentCountry();
      shell("الإسعاف والطوارئ", "أرقام رسمية حسب الدولة — اضغط للاتصال مباشرة", '' +
        '<div class="kh-growth-warn">اختار دولتك. الأرقام الرسمية تختلف من دولة لدولة. إذا رقم غير متوفر، استعمل 112.</div>' +
        '<label class="kh-growth-field" style="margin-top:10px"><span>الدولة</span><select id="kh-emergency-country">' + countryOptions(state.emergencyCountry) + '</select></label>' +
        '<div class="kh-growth-emergency-grid" id="kh-emergency-grid" style="margin-top:10px"></div>' +
        '<p style="margin-top:12px">هذا دليل خدمات إيجابية: إسعاف، حماية مدنية، شرطة، مستشفى، صيدلية مناوبة. ما ندعموش أي طلب مؤذٍ أو غير قانوني.</p>');
      renderEmergency(state.emergencyCountry);
      const select = document.getElementById("kh-emergency-country");
      if (select) select.addEventListener("change", function () { state.emergencyCountry = select.value; renderEmergency(select.value); });
    });
  }
  function renderEmergency(code) {
    const box = document.getElementById("kh-emergency-grid");
    if (!box) return;
    const list = EMERGENCY[code] || [
      { icon: "🆘", label: "الطوارئ", number: "112", note: "رقم الطوارئ العام" },
      { icon: "🏥", label: "مستشفى", number: "112", note: "اطلب الطوارئ" },
      { icon: "💊", label: "صيدلية مناوبة", number: "112", note: "اطلب الطوارئ" }
    ];
    box.innerHTML = list.map(function (item) {
      const tel = String(item.number || "").replace(/[^\d+]/g, "");
      const maps = "https://www.google.com/maps/search/" + encodeURIComponent((item.label || "hospital") + " " + (countryLabel(code) || ""));
      const isPlace = /مستشفى|صيدلية|hospital|pharmacy|Hôpital|Farmacia|Apotheke|Hastane/i.test(item.label);
      return '<article class="kh-growth-emergency"><span>' + esc(item.icon || "🆘") + '</span><b>' + esc(item.label) + '</b><small>' + esc(item.note || "اتصال مباشر") + '</small><a href="tel:' + esc(tel) + '">📞 اتصل ' + esc(item.number) + '</a>' + (isPlace ? '<a href="' + maps + '" target="_blank" rel="noopener" style="background:#0f172a">📍 خريطة</a>' : '') + '</article>';
    }).join("");
  }

  function openPayment(options) {
    const opts = options || {};
    const amount = opts.amount || (state.fee && state.fee.smallFeeDzd) || 100;
    const method = opts.paymentMethod || (state.fee && state.fee.paymentMethod) || "BaridiMob / CCP";
    shell("تفعيل الحساب", "مبلغ صغير واحد فقط عند أول دخول", '' +
      '<div class="kh-growth-warn">' + esc(FOUND_MESSAGE) + '</div>' +
      '<div class="kh-growth-grid" style="margin-top:10px"><label class="kh-growth-field"><span>المبلغ</span><input value="' + esc(amount) + ' دج" readonly></label><label class="kh-growth-field"><span>طريقة الدفع</span><input value="' + esc(method) + '" readonly></label></div>' +
      '<label class="kh-growth-field" style="margin-top:8px"><span>صورة إثبات الدفع *</span><input id="kh-shop-proof" type="file" accept="image/*"></label>' +
      '<button type="button" class="kh-growth-btn green block" id="kh-shop-pay">أرسل إثبات الدفع</button>' +
      '<p style="margin-top:8px">هذا الدفع مرة واحدة فقط عند أول دخول، وما كاينش دفع آخر.</p>');
    const button = document.getElementById("kh-shop-pay");
    if (!button) return;
    button.addEventListener("click", function () {
      const input = document.getElementById("kh-shop-proof");
      if (!input || !input.files || !input.files[0]) { toast("اختار صورة إثبات الدفع."); return; }
      button.disabled = true; button.textContent = "جاري الإرسال...";
      readFile(input.files[0]).then(function (proof) {
        return api("/api/shops/" + encodeURIComponent(opts.shopId) + "/orders/" + encodeURIComponent(opts.orderId) + "/proof", { method: "POST", headers: { "X-Shop-Token": opts.token || "" }, body: { proof: proof, paymentMethod: method } });
      }).then(function () {
        toast("وصل الإثبات. بانتظار تأكيد المسؤول.");
        shell("بانتظار التأكيد", "إثبات الدفع وصل", '<div class="kh-growth-warn">إثبات الدفع وصل. ما تنبعثش معلومات الزبون حتى يأكد المسؤول. تقدر تغلق وتشوف الطلب من «حانوتي».</div><div class="kh-growth-actions"><button type="button" class="kh-growth-btn green" data-kh-close>حسناً</button></div>');
      }).catch(function (error) {
        button.disabled = false; button.textContent = "أرسل إثبات الدفع";
        toast(error.message || "تعذّر إرسال الإثبات.");
      });
    });
  }

  function persistReactWorker(worker, countryCode, profession, email) {
    const stored = Object.assign({}, worker, {
      category: profession || worker.category,
      profession: profession || worker.profession,
      countryCode: String(countryCode || "DZ").toUpperCase(),
      ownerEmail: email,
      feePaid: worker.feePaid !== false
    });
    try {
      const key = "khadamati.standalone.workers.v1";
      const current = JSON.parse(localStorage.getItem(key) || "[]");
      const list = Array.isArray(current) ? current.filter(function (item) { return String(item.id) !== String(stored.id); }) : [];
      localStorage.setItem(key, JSON.stringify([stored].concat(list)));
    } catch (_error) { /* storage may be full because of a photo */ }
    try {
      const settings = JSON.parse(localStorage.getItem("khadamati.region-settings") || "{}");
      settings.countryCode = String(countryCode || "DZ").toUpperCase();
      settings.languageCode = settings.languageCode || "ara";
      settings.currencyCode = settings.currencyCode || (settings.countryCode === "DZ" ? "DZD" : "EUR");
      localStorage.setItem("khadamati.region-settings", JSON.stringify(settings));
      localStorage.setItem("khadamati.country", settings.countryCode);
    } catch (_error) { /* ignore */ }
  }

  function stripCopy() {
    const code = String(document.documentElement.lang || "ar").slice(0, 2);
    return {
      ar: { pro: "تسجيل كمهني", seller: "تسجيل حانوت", customer: "أنا زبون", emergency: "الإسعاف والطوارئ", note: "أقل من دقيقة • رقمك ما يبانش للناس • كمل ملفك من بعد", proSub: "أي مهنة", sellerSub: "أي نوع حانوت", customerSub: "تصفح واطلب", emergencySub: "اتصال مباشر" },
      fr: { pro: "Inscription pro", seller: "Inscription boutique", customer: "Je suis client", emergency: "Urgences", note: "Inscription en moins d’une minute • votre numéro reste privé", proSub: "Tout métier", sellerSub: "Toute boutique", customerSub: "Parcourir", emergencySub: "Appel direct" },
      en: { pro: "Register as a pro", seller: "Register a shop", customer: "I am a customer", emergency: "Emergency", note: "Register in under a minute • your phone stays private", proSub: "Any profession", sellerSub: "Any shop", customerSub: "Browse & order", emergencySub: "Tap to call" }
    }[code] || { pro: "تسجيل كمهني", seller: "تسجيل حانوت", customer: "أنا زبون", emergency: "الإسعاف والطوارئ", note: "سجّل في أقل من دقيقة • رقمك ما يبانش للناس", proSub: "أي مهنة", sellerSub: "أي نوع حانوت", customerSub: "تصفح واطلب", emergencySub: "اتصال مباشر" };
  }
  function injectProfileProCta() {
    if (location.pathname !== "/profile") return;
    const panel = document.querySelector('[data-testid="panel-register-sign-in"]');
    if (!panel || panel.querySelector('[data-kh-growth="pro"]')) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn-primary";
    button.setAttribute("data-kh-growth", "pro");
    button.textContent = "سجّل كمهني الآن";
    const help = document.createElement("p");
    help.className = "mt-2 text-xs text-[#64748B]";
    help.textContent = "اكتب اسمك ومهنتك وولايتك ورقمك. التسجيل مجاني، وملفك يبان بعد الدفع إذا فعّل المسؤول مبلغ الدخول. رقمك ما يبانش للناس.";
    const actions = panel.querySelector(".mt-4");
    panel.insertBefore(help, actions || null);
    panel.insertBefore(button, help);
  }

  function injectRegistrationStrip() {
    const home = location.pathname === "/" || location.pathname === "/services" || location.pathname === "/local-services";
    const old = document.getElementById("kh-growth-reg-strip");
    if (!home) { if (old) old.remove(); return; }
    const main = document.querySelector("main");
    if (!main) return;
    const ask = document.getElementById("khadamati-ask");
    const host = ask && ask.parentElement === main ? ask : main;
    const code = String(document.documentElement.lang || "ar").slice(0, 2);
    if (old && old.dataset.lang === code) {
      if (old.parentElement !== host) host.prepend(old);
      else if (host.firstElementChild !== old) host.prepend(old);
      return;
    }
    if (old) old.remove();
    const copy = stripCopy();
    const section = document.createElement("section");
    section.id = "kh-growth-reg-strip";
    section.dataset.lang = code;
    section.className = "kh-reg-strip";
    section.setAttribute("aria-label", copy.pro);
    section.innerHTML = '<div class="kh-reg-strip-head"><strong>سجّل في أقل من دقيقة</strong><span>' + esc(copy.note) + '</span></div>' +
      '<div class="kh-reg-actions">' +
      '<button type="button" class="kh-reg-btn pro" data-kh-growth="pro"><span aria-hidden="true">🛠️</span><b>' + esc(copy.pro) + '</b><small>' + esc(copy.proSub) + '</small></button>' +
      '<button type="button" class="kh-reg-btn seller" data-kh-growth="seller"><span aria-hidden="true">🏪</span><b>' + esc(copy.seller) + '</b><small>' + esc(copy.sellerSub) + '</small></button>' +
      '<button type="button" class="kh-reg-btn customer" data-kh-growth="customer"><span aria-hidden="true">🛒</span><b>' + esc(copy.customer) + '</b><small>' + esc(copy.customerSub) + '</small></button>' +
      '</div>' +
      '<button type="button" class="kh-reg-emergency" data-kh-growth="emergency"><span aria-hidden="true">🚨</span> ' + esc(copy.emergency) + '</button>';
    host.prepend(section);
  }

  function openSavedWorkerCard() {
    if (!/^\/(services|local-services)\/?$/.test(location.pathname)) return;
    let name = "";
    try { name = localStorage.getItem("khadamati.openWorkerName") || ""; } catch (_error) { return; }
    if (!name) return;
    const cards = Array.from(document.querySelectorAll("article.worker-card, .worker-card"));
    const card = cards.find(function (node) { return (node.innerText || "").includes(name); });
    if (!card) return;
    try { localStorage.removeItem("khadamati.openWorkerName"); } catch (_error) {}
    card.click();
  }

  function bindBookingHook() {
    document.addEventListener("click", function (event) {
      if (!event.target.closest('[data-testid="button-submit-booking"]')) return;
      setTimeout(function () {
        const saved = readSavedWorker();
        if (!saved || !savedEmail()) return;
        const title = (document.querySelector('[data-testid="booking-title"]') || {}).textContent || "";
        if (title && !title.includes(saved.name)) return;
        const value = function (testid) {
          const node = document.querySelector('[data-testid="' + testid + '"]');
          return node && "value" in node ? String(node.value || "") : "";
        };
        const customerName = value("input-customer-name");
        const phone = value("input-booking-phone");
        if (!phone) return;
        api("/api/growth/lead", {
          method: "POST",
          body: {
            workerId: saved.id, workerName: saved.name, workerEmail: savedEmail(),
            workerOwnerKey: saved.ownerKey || "", profession: saved.profession || saved.category,
            city: saved.city, countryCode: saved.countryCode,
            customerName: customerName, phone: phone, address: value("input-booking-address"),
            notes: value("input-booking-notes")
          }
        }).then(function (result) {
          if (result && result.contactReleased === false) toast("وصل طلب الزبون. راح نعلم الحرفي في أقرب وقت.");
        }).catch(function () { /* booking itself already succeeded in the app */ });
      }, 1000);
    }, true);
  }

  // The hero CTA used to open the generic account screen, which never created
  // a public worker profile. Send it to the real professional registration.
  document.addEventListener("click", function (event) {
    const join = event.target.closest('[data-testid="link-join-workers"]');
    if (!join) return;
    event.preventDefault();
    event.stopPropagation();
    const saved = readSavedWorker();
    if (saved) showProDashboard(saved, false);
    else openPro();
  }, true);

  document.addEventListener("click", function (event) {
    const trigger = event.target.closest("[data-kh-growth]");
    if (trigger) {
      const kind = trigger.getAttribute("data-kh-growth");
      if (kind === "pro") openPro();
      else if (kind === "customer") openCustomer();
      else if (kind === "seller") openSeller();
      else if (kind === "emergency") openEmergency();
    }
  });

  bindBookingHook();
  injectRegistrationStrip();
  setInterval(injectRegistrationStrip, 1400);
  injectProfileProCta();
  setInterval(injectProfileProCta, 1400);
  setInterval(openSavedWorkerCard, 1200);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", injectRegistrationStrip);

  window.KhGrowth = { open: function (kind) { if (kind === "pro") openPro(); else if (kind === "customer") openCustomer(); else if (kind === "seller") openSeller(); else if (kind === "emergency") openEmergency(); }, openPayment: openPayment, close: close, refreshFee: function () { state.fee = null; return ensureMeta(); } };
})();
