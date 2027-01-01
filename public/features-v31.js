/* Khadamati features v31: voice order, open-now, before/after and real reviews. */
(function () {
  "use strict";

  var WILAYAS = ["أدرار","الشلف","الأغواط","أم البواقي","باتنة","بجاية","بسكرة","بشار","البليدة","البويرة","تمنراست","تبسة","تلمسان","تيارت","تيزي وزو","الجزائر","الجلفة","جيجل","سطيف","سعيدة","سكيكدة","سيدي بلعباس","عنابة","قالمة","قسنطينة","المدية","مستغانم","المسيلة","معسكر","ورقلة","وهران","البيض","إليزي","برج بوعريريج","بومرداس","الطارف","تندوف","تيسمسيلت","الوادي","خنشلة","سوق أهراس","تيبازة","ميلة","عين الدفلى","النعامة","عين تموشنت","غرداية","غليزان","تيميمون","برج باجي مختار","أولاد جلال","بني عباس","عين صالح","عين قزام","تقرت","جانت","المغير","المنيعة"];
  var PROFESSIONS = ["سباك","كهربائي","ميكانيكي","حلاق","نجار","نقاش","تكييف","توصيل","طباخ","خياط","مبرمج","طبيب","صيدلية","قفل","أستاذ","سائق","فلاح","غسيل السيارات"];
  var EMERGENCY = ["سباك","كهربائي","ميكانيكي","قفل","صيدلية","طبيب","تكييف"];
  var REQUEST_KEY = "khadamati.feature.requests.v1";
  var LAST_KEY = "khadamati.feature.lastLocation.v1";
  var state = {
    voice: { text: "", language: "ar", parsed: null, missing: [], matches: [], photo: "", customerName: "", phone: "", answer: "", request: null, listening: false, busy: false },
    near: { lat: null, lng: null, source: "", wilaya: "", commune: "", data: null, error: "", loading: false, emergency: false, token: 0 },
    owner: { worker: null, requests: [], reviews: { average: 0, count: 0, reviews: [] }, before: [], after: [], busy: false, ownerKey: "" },
    directory: null, directoryAt: 0, lastSpoken: ""
  };
  function lang() {
    var code = String(document.documentElement.lang || "").toLowerCase();
    if (code.indexOf("fr") === 0) return "fr";
    if (code.indexOf("en") === 0) return "en";
    try {
      var region = JSON.parse(localStorage.getItem("khadamati.region-settings") || "{}");
      if (region.languageCode && /fra/i.test(region.languageCode)) return "fr";
      if (region.languageCode && /eng/i.test(region.languageCode)) return "en";
    } catch (_error) { /* ignore */ }
    return "ar";
  }
  function copy(ar, fr, en) { var l = lang(); return l === "fr" ? (fr || ar) : l === "en" ? (en || ar) : ar; }
  function esc(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]; }); }
  function read(key, fallback) { try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (_error) { return fallback; } }
  function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (_error) { return false; } }
  function api(path, options) {
    var opts = options || {};
    return fetch(path, { method: opts.method || "GET", headers: Object.assign({ "content-type": "application/json" }, opts.headers || {}), body: opts.body ? JSON.stringify(opts.body) : undefined, cache: "no-store" })
      .then(function (res) { return res.json().then(function (data) { if (!res.ok) throw new Error((data && data.error) || ("http_" + res.status)); return data; }); });
  }
  function icon(name) {
    var paths = {
      mic: '<path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M5 10v1a7 7 0 0 0 14 0v-1"/><path d="M12 18v4M8 22h8"/>',
      pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
      camera: '<path d="M14.5 4h-5L8 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-4Z"/><circle cx="12" cy="13" r="3.5"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
    };
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || "") + '</svg>';
  }
  function wilayaOptions(selected) {
    return '<option value="">' + copy("اختار الولاية", "Choisir la wilaya", "Choose wilaya") + '</option>' + WILAYAS.map(function (item) { return '<option value="' + esc(item) + '"' + (item === selected ? " selected" : "") + '>' + esc(item) + '</option>'; }).join("");
  }
  function professionOptions(selected) {
    return '<option value="">' + copy("اختار المهنة", "Choisir le métier", "Choose a trade") + '</option>' + PROFESSIONS.map(function (item) { return '<option value="' + esc(item) + '"' + (item === selected ? " selected" : "") + '>' + esc(item) + '</option>'; }).join("");
  }
  function isOpenNow(item) {
    if (!item || item.openNow === false) return false;
    var now = new Date();
    var days = Array.isArray(item.openDays) && item.openDays.length ? item.openDays.map(Number) : [0,1,2,3,4,5,6];
    if (days.indexOf(now.getDay()) < 0) return false;
    function mins(value) { var m = String(value || "").match(/^(\d{1,2}):(\d{2})$/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }
    var from = mins(item.openFrom), to = mins(item.openTo), current = now.getHours() * 60 + now.getMinutes();
    if (from == null || to == null) return true;
    return to >= from ? current >= from && current <= to : current >= from || current <= to;
  }
  function isTrusted(item) {
    if (!item) return false;
    var photos = (Array.isArray(item.beforePhotos) ? item.beforePhotos.length : 0) + (Array.isArray(item.afterPhotos) ? item.afterPhotos.length : 0);
    var hasPhoto = Boolean(String(item.photoUrl || item.photo || item.logo || "").trim() || photos);
    return Boolean(hasPhoto && String(item.description || "").trim().length >= 12 && item.openFrom && item.openTo && Number(item.rating || 0) >= 4.5 && Number(item.reviewCount || 0) >= 3);
  }
  function distanceKm(aLat, aLng, bLat, bLng) {
    if ([aLat, aLng, bLat, bLng].some(function (value) { return value == null || !Number.isFinite(Number(value)); })) return null;
    var rad = Math.PI / 180, dLat = (Number(bLat) - Number(aLat)) * rad, dLng = (Number(bLng) - Number(aLng)) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(Number(aLat) * rad) * Math.cos(Number(bLat) * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 10) / 10;
  }
  function speak(text, language) {
    if (!text || !("speechSynthesis" in window)) return;
    if (state.lastSpoken === text) return;
    state.lastSpoken = text;
    try {
      window.speechSynthesis.cancel();
      var utterance = new SpeechSynthesisUtterance(text);
      var langCode = language === "fr" ? "fr-FR" : language === "en" ? "en-US" : "ar-DZ";
      utterance.lang = langCode; utterance.rate = 0.95; utterance.pitch = 0.82; utterance.volume = 1;
      var voices = window.speechSynthesis.getVoices() || [];
      var male = voices.find(function (voice) { return new RegExp(langCode.split("-")[0], "i").test(voice.lang) && /(male|man|homme|رجل|ذكر|majed|naayf|hamza)/i.test(voice.name); })
        || voices.find(function (voice) { return new RegExp(langCode.split("-")[0], "i").test(voice.lang) && !/(female|woman|femme|أنثى|hoda|salma|zariyah)/i.test(voice.name); })
        || voices.find(function (voice) { return new RegExp(langCode.split("-")[0], "i").test(voice.lang); });
      if (male) utterance.voice = male;
      window.speechSynthesis.speak(utterance);
    } catch (_error) { /* speech unavailable */ }
  }
  function stopSpeech() { try { window.speechSynthesis.cancel(); } catch (_error) { /* ignore */ } state.lastSpoken = ""; }
  function closeOverlay() {
    var node = document.getElementById("kh-feature-overlay");
    if (node) node.remove();
    document.body.classList.remove("kh-f-open");
    stopSpeech();
  }
  function openOverlay(title, subtitle, body, cls) {
    closeOverlay();
    var overlay = document.createElement("div");
    overlay.id = "kh-feature-overlay"; overlay.className = "kh-f-overlay";
    overlay.innerHTML = '<section class="kh-f-card ' + (cls || "") + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="kh-f-head"><div><h2>' + esc(title) + '</h2><p>' + esc(subtitle || "") + '</p></div><button type="button" class="kh-f-close" data-khf-action="close" aria-label="إغلاق">×</button></div><div class="kh-f-body" id="kh-feature-body">' + body + '</div></section>';
    document.body.appendChild(overlay); document.body.classList.add("kh-f-open");
    overlay.addEventListener("click", function (event) { if (event.target === overlay || event.target.closest("[data-khf-action=close]")) closeOverlay(); });
    return overlay;
  }
  function toast(message, kind) {
    var old = document.getElementById("kh-feature-toast"); if (old) old.remove();
    var node = document.createElement("div"); node.id = "kh-feature-toast"; node.textContent = message;
    node.style.cssText = "position:fixed;z-index:220;inset-inline:16px;bottom:calc(92px + env(safe-area-inset-bottom));max-width:460px;margin:auto;border-radius:14px;padding:11px 14px;color:#fff;font:700 13px/1.5 inherit;text-align:center;box-shadow:0 12px 30px rgba(15,23,42,.25);background:" + (kind === "error" ? "#b91c1c" : "#0f8a5f");
    document.body.appendChild(node); setTimeout(function () { node.remove(); }, 3300);
  }
  function photoFromFile(file) {
    return new Promise(function (resolve) {
      if (!file) return resolve("");
      var reader = new FileReader();
      reader.onload = function () {
        var image = new Image();
        image.onload = function () {
          var max = 1100, scale = Math.min(1, max / Math.max(image.width, image.height));
          var canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(image.width * scale)); canvas.height = Math.max(1, Math.round(image.height * scale));
          canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height); resolve(canvas.toDataURL("image/jpeg", 0.75));
        };
        image.onerror = function () { resolve(""); }; image.src = String(reader.result || "");
      };
      reader.onerror = function () { resolve(""); }; reader.readAsDataURL(file);
    });
  }
  function launchMarkup() {
    return '<section class="kh-f-launch" id="kh-feature-launch" aria-label="' + copy("طلبات خدماتي السريعة", "Demandes rapides Khadamati", "Khadamati quick requests") + '">' +
      '<button type="button" class="kh-f-cta kh-f-cta-voice" data-khf-action="voice"><span class="kh-f-cta-icon">' + icon("mic") + '</span><strong>' + copy("اطلب بصوتك", "Commandez à la voix", "Order by voice") + '</strong><small>' + copy("قول واش تحتاج، ونفهمو المهنة والولاية والمشكل.", "Parlez : métier, wilaya et problème.", "Speak: trade, wilaya and problem.") + '</small><span class="kh-f-cta-arrow">' + icon("arrow") + '</span></button>' +
      '<button type="button" class="kh-f-cta kh-f-cta-near" data-khf-action="near"><span class="kh-f-cta-icon">' + icon("pin") + '</span><strong>' + copy("نحوس على واحد درك", "Près de moi maintenant", "Near me now") + '</strong><small>' + copy("حرفيين وحوانيت مفتوحة درك، الأقرب أولاً.", "Pros et boutiques ouverts, les plus proches.", "Open pros and shops, nearest first.") + '</small><span class="kh-f-cta-arrow">' + icon("arrow") + '</span></button>' +
      '</section>';
  }
  function positionHomeLauncher(section) {
    var main = document.querySelector("main");
    if (!section || !main) return;
    var search = document.querySelector('main input[type="search"], input[type="search"], main input[placeholder*="بحث"]');
    var anchor = search ? (search.closest("form") || search.parentElement || search) : document.querySelector("header");
    var top = Math.max(124, Math.round((anchor ? anchor.getBoundingClientRect().bottom : 116) + 8));
    section.style.top = top + "px";
    var sectionBottom = section.getBoundingClientRect().bottom;
    document.documentElement.style.setProperty("--kh-f-home-pad", Math.max(148, Math.round(sectionBottom - main.getBoundingClientRect().top + 20)) + "px");
  }

  function injectHome() {
    if (location.pathname !== "/") {
      var old = document.getElementById("kh-feature-launch");
      if (old) old.remove();
      document.body.classList.remove("kh-f-home");
      var staleMain = document.querySelector("main");
      if (staleMain) staleMain.style.paddingTop = "";
      document.documentElement.style.removeProperty("--kh-f-home-pad");
      return;
    }
    if (!document.querySelector("main")) return;
    document.body.classList.add("kh-f-home");
    var section = document.getElementById("kh-feature-launch");
    if (!section) {
      var holder = document.createElement("div"); holder.innerHTML = launchMarkup();
      section = holder.firstElementChild;
      document.body.appendChild(section);
    }
    positionHomeLauncher(section);
  }


  function voiceMarkup() {
    var v = state.voice;
    var body = '<div class="kh-f-panel"><div class="kh-f-mic-wrap"><button type="button" class="kh-f-mic' + (v.listening ? " is-listening" : "") + '" data-khf-action="mic" aria-label="' + copy("ابدأ الكلام", "Parler", "Start speaking") + '">' + icon("mic") + '</button><div class="kh-f-voice-copy"><strong>' + (v.listening ? copy("راني نسمع فيك...", "Je vous écoute...", "Listening...") : copy("اضغط وتكلم بحرية", "Appuyez et parlez", "Tap and speak")) + '</strong><small>' + copy("دارجة، عربية، فرنسية أو إنجليزية. تقدر تكتب وتزيد صورة للمشكل.", "Darija, arabe, français ou anglais. Vous pouvez écrire et ajouter une photo.", "Darija, Arabic, French or English. You can type and add a photo.") + '</small></div></div>' +
      '<div class="kh-f-chips"><button type="button" class="kh-f-chip' + (v.language === "ar" ? " is-active" : "") + '" data-khf-action="voice-lang" data-lang="ar">العربية/الدارجة</button><button type="button" class="kh-f-chip' + (v.language === "fr" ? " is-active" : "") + '" data-khf-action="voice-lang" data-lang="fr">Français</button><button type="button" class="kh-f-chip' + (v.language === "en" ? " is-active" : "") + '" data-khf-action="voice-lang" data-lang="en">English</button></div>' +
      '<div class="kh-f-chips"><button type="button" class="kh-f-chip" data-khf-action="voice-example" data-text="راني نحوس على سباك في سطيف، الماء راه يسيل">سباك في سطيف والماء يسيل</button><button type="button" class="kh-f-chip" data-khf-action="voice-example" data-text="نحتاج كهربائي في وهران، الضو قطع في الدار">كهربائي في وهران والضو قطع</button></div>' +
      '<label class="kh-f-field"><span>' + copy("واش تحتاج؟", "Que cherchez-vous ?", "What do you need?") + '</span><textarea data-khf-input="voice-text" placeholder="' + copy("مثال: راني نحوس على سباك في سطيف، الماء راه يسيل...", "Exemple : je cherche un plombier à Sétif, il y a une fuite...", "Example: I need a plumber in Setif, water is leaking...") + '">' + esc(v.text) + '</textarea></label>' +
      '<div class="kh-f-photo-box"><div class="kh-f-photo-preview" data-khf-photo-preview>' + (v.photo ? '<img src="' + esc(v.photo) + '" alt="">' : icon("camera")) + '</div><div><label class="kh-f-btn kh-f-btn-ghost kh-f-photo-btn" for="khf-voice-photo">' + copy("صورة المشكل (اختياري)", "Photo du problème (optionnel)", "Problem photo (optional)") + '</label><input class="kh-f-file" id="khf-voice-photo" type="file" accept="image/*" data-khf-file="voice-photo">' + (v.photo ? '<button type="button" class="kh-f-btn kh-f-btn-soft" data-khf-action="remove-photo" style="min-height:32px;margin-inline-start:6px;font-size:10px">حذف</button>' : '') + '</div></div>' +
      '<div class="kh-f-row" style="margin-top:10px"><button type="button" class="kh-f-btn kh-f-btn-primary kh-f-grow" data-khf-action="voice-parse"' + (v.busy ? " disabled" : "") + '>' + copy("فهم طلبي", "Comprendre ma demande", "Understand my request") + '</button><button type="button" class="kh-f-btn kh-f-btn-ghost" data-khf-action="voice-clear">مسح</button></div></div>';
    if (v.answer) body += '<div class="kh-f-answer" role="status">' + esc(v.answer) + '</div>';
    if (v.missing.length) {
      body += '<div class="kh-f-panel"><h3>ناقص غير هذي المعلومة</h3><p>عمّرها وكمّل، وما نطلبوش منك حاجة أخرى.</p>' +
        (v.missing.indexOf("profession") >= 0 ? '<label class="kh-f-field"><span>المهنة</span><select data-khf-input="missing-profession">' + professionOptions(v.parsed && v.parsed.profession) + '</select></label>' : '') +
        (v.missing.indexOf("wilaya") >= 0 ? '<label class="kh-f-field"><span>الولاية</span><select data-khf-input="missing-wilaya">' + wilayaOptions(v.parsed && v.parsed.wilaya) + '</select></label><label class="kh-f-field"><span>البلدية (اختياري)</span><input data-khf-input="missing-commune" placeholder="مثال: سطيف" value="' + esc(v.parsed && v.parsed.commune || "") + '"></label>' : '') +
        '<button type="button" class="kh-f-btn kh-f-btn-primary kh-f-btn-block" data-khf-action="voice-fill" style="margin-top:9px">كمّل الطلب</button></div>';
    }
    if (v.matches && v.matches.length) {
      body += '<div class="kh-f-panel"><h3>حرفيين مناسبين · راجع قبل الإرسال</h3><div class="kh-f-match-list">' + v.matches.map(matchMarkup).join("") + '</div><div class="kh-f-two"><label class="kh-f-field"><span>اسمك</span><input data-khf-input="voice-name" value="' + esc(v.customerName) + '" placeholder="اسمك الكامل" autocomplete="name"></label><label class="kh-f-field"><span>الهاتف للتواصل</span><input data-khf-input="voice-phone" value="' + esc(v.phone) + '" placeholder="05xxxxxxxx" inputmode="tel" autocomplete="tel"></label></div><div class="kh-f-note">' + copy("الطلب يوصل للمهني المناسب. تواصل مباشر بعد التأكيد.", "Votre demande part vers le pro adapté. Contact direct après confirmation.", "Your request goes to the right pro. Direct contact after confirmation.") + '</div><button type="button" class="kh-f-btn kh-f-btn-dark kh-f-btn-block" data-khf-action="voice-confirm" style="margin-top:9px"' + (v.busy ? " disabled" : "") + '>' + copy("أرسل الطلب بعد التأكيد", "Envoyer après confirmation", "Send after confirmation") + '</button></div>';
    }
    if (v.request) {
      body += '<div class="kh-f-success"><strong>وصل طلبك ✓</strong><p>' + copy("رقم الطلب: ", "Demande : ", "Request: ") + '<b dir="ltr">' + esc(v.request.id) + '</b><br>' + copy("المهني راح يتواصل معاك لتأكيد التفاصيل. تقدر تتبع الطلب وتقيّم الخدمة من حسابي بعد ما تكتمل.", "Le pro vous contactera. Suivez et évaluez depuis Mon compte après la fin.", "The pro will contact you. Track and review from My account after completion.") + '</p><button type="button" class="kh-f-btn kh-f-btn-ghost" data-khf-action="close">إغلاق</button></div>';
    }
    return body;
  }
  function matchMarkup(item) {
    var open = isOpenNow(item), trusted = isTrusted(item);
    var photos = [].concat(item.beforePhotos || [], item.afterPhotos || []).slice(0, 4);
    return '<article class="kh-f-match"><img src="' + esc(item.photoUrl || item.photo || "/backgrounds/craftsmen.webp") + '" alt="' + esc(item.name || "") + '" loading="lazy"><div><h4>' + esc(item.name || "مهني") + '</h4><p>' + esc(item.category || item.profession || "خدمة") + ' · ' + esc(item.city || item.wilaya || "") + (item.priceDzd ? " · " + Number(item.priceDzd) + " دج" : "") + '</p><div class="kh-f-badges"><span class="kh-f-badge ' + (open ? "open" : "closed") + '">' + (open ? "مفتوح الآن" : "مغلق الآن") + '</span>' + (trusted ? '<span class="kh-f-badge trusted">موثوق ✓</span>' : '') + '<span class="kh-f-badge stars">★ ' + Number(item.rating || 0).toFixed(1) + ' (' + Number(item.reviewCount || 0) + ')</span></div>' + (photos.length ? '<div class="kh-f-thumbs">' + photos.map(function (photo) { return '<img src="' + esc(photo) + '" alt="">'; }).join("") + '</div>' : '') + '<a class="kh-f-btn kh-f-btn-soft" style="min-height:29px;padding:3px 9px;font-size:10px;margin-top:6px" href="/services?q=' + encodeURIComponent(item.name || "") + '">شوف الملف</a></div></article>';
  }
  function openVoice() {
    var v = state.voice;
    openOverlay(copy("اطلب بصوتك", "Commander à la voix", "Order by voice"), copy("مساعد خدماتي يسمعك ويفهم المهنة والولاية والمشكل", "L’assistant comprend métier, wilaya et problème", "The assistant understands trade, wilaya and problem"), voiceMarkup(), "kh-f-voice-card");
    var body = document.getElementById("kh-feature-body"); if (!body) return;
    body.addEventListener("input", function (event) {
      var name = event.target.getAttribute("data-khf-input"); if (!name) return;
      if (name === "voice-text") v.text = event.target.value;
      if (name === "voice-name") v.customerName = event.target.value;
      if (name === "voice-phone") v.phone = event.target.value;
    });
    body.addEventListener("change", function (event) {
      if (event.target.matches("[data-khf-file=voice-photo]")) photoFromFile(event.target.files && event.target.files[0]).then(function (data) { v.photo = data; renderVoice(); });
    });
    body.addEventListener("click", function (event) {
      var action = event.target.closest("[data-khf-action]"); if (!action) return;
      var name = action.getAttribute("data-khf-action");
      if (name === "voice-example") { v.text = action.getAttribute("data-text") || ""; v.answer = ""; v.missing = []; v.matches = []; v.request = null; renderVoice(); }
      if (name === "voice-lang") { v.language = action.getAttribute("data-lang") || "ar"; v.answer = ""; renderVoice(); }
      if (name === "voice-clear") { v.text = ""; v.photo = ""; v.answer = ""; v.missing = []; v.matches = []; v.request = null; v.parsed = null; renderVoice(); }
      if (name === "remove-photo") { v.photo = ""; renderVoice(); }
      if (name === "mic") toggleMic();
      if (name === "voice-parse") parseVoice();
      if (name === "voice-fill") fillVoice();
      if (name === "voice-confirm") confirmVoice();
    });
    if (!("SpeechRecognition" in window) && !("webkitSpeechRecognition" in window)) { var hint = document.createElement("p"); hint.className = "kh-f-status"; hint.textContent = "الميكروفون غير متوفر في هذا المتصفح. اكتب طلبك هنا."; body.appendChild(hint); }
  }
  function renderVoice() { var body = document.getElementById("kh-feature-body"); if (body) body.innerHTML = voiceMarkup(); }
  function toggleMic() {
    var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { toast("الميكروفون غير متوفر، اكتب طلبك.", "error"); return; }
    if (state.voice.listening) { state.voice.recognition && state.voice.recognition.stop(); return; }
    try {
      var recognition = new Recognition(); state.voice.recognition = recognition;
      recognition.lang = state.voice.language === "fr" ? "fr-FR" : state.voice.language === "en" ? "en-US" : "ar-DZ";
      recognition.interimResults = true; recognition.continuous = false;
      recognition.onstart = function () { state.voice.listening = true; renderVoice(); };
      recognition.onresult = function (event) { var transcript = ""; for (var i = event.resultIndex; i < event.results.length; i += 1) transcript += event.results[i][0].transcript; state.voice.text = (state.voice.text + " " + transcript).trim().slice(0, 1600); var text = document.querySelector('[data-khf-input="voice-text"]'); if (text) text.value = state.voice.text; };
      recognition.onerror = function () { state.voice.listening = false; renderVoice(); toast("ما سمعتش مليح. عاود ولا اكتب طلبك.", "error"); };
      recognition.onend = function () { state.voice.listening = false; renderVoice(); };
      recognition.start();
    } catch (_error) { state.voice.listening = false; renderVoice(); toast("ما قدرناش نفتحو الميكروفون. اكتب طلبك.", "error"); }
  }
  function parseVoice() {
    var v = state.voice; v.text = (document.querySelector('[data-khf-input="voice-text"]') || {}).value || v.text;
    if (!v.text.trim()) { toast("اكتب طلبك أو تكلم أولاً.", "error"); return; }
    v.busy = true; renderVoice();
    api("/api/voice-order", { method: "POST", body: { text: v.text, language: v.language, photo: v.photo, wilaya: v.parsed && v.parsed.wilaya || "", commune: v.parsed && v.parsed.commune || "" } })
      .then(function (data) { v.busy = false; v.parsed = data.parsed || null; v.missing = data.missing || []; v.matches = data.matches || []; v.answer = data.answer || ""; v.request = null; renderVoice(); speak(v.answer, v.language); })
      .catch(function () { v.busy = false; renderVoice(); toast("تعذر فهم الطلب. عاود بعد لحظة.", "error"); });
  }
  function fillVoice() {
    var v = state.voice;
    var profession = document.querySelector('[data-khf-input="missing-profession"]');
    var wilaya = document.querySelector('[data-khf-input="missing-wilaya"]');
    var text = v.text;
    if (profession && profession.value) text += " " + profession.value;
    if (wilaya && wilaya.value) text += " في " + wilaya.value;
    v.text = text.trim(); parseVoice();
  }
  function confirmVoice() {
    var v = state.voice; if (!v.matches.length) return;
    v.customerName = (document.querySelector('[data-khf-input="voice-name"]') || {}).value || v.customerName;
    v.phone = (document.querySelector('[data-khf-input="voice-phone"]') || {}).value || v.phone;
    if (!v.customerName.trim()) { toast("اكتب اسمك باش المهني يعرفك.", "error"); return; }
    v.busy = true; renderVoice();
    api("/api/voice-order", { method: "POST", body: { text: v.text, language: v.language, photo: v.photo, confirm: true, customerName: v.customerName, phone: v.phone, wilaya: v.parsed && v.parsed.wilaya || "", commune: v.parsed && v.parsed.commune || "", profession: v.parsed && v.parsed.profession || "" } })
      .then(function (data) {
        v.busy = false; v.request = data.request || null; v.answer = data.answer || v.answer; renderVoice(); speak(v.answer, v.language);
        if (v.request) { var list = read(REQUEST_KEY, []); if (!Array.isArray(list)) list = []; list = [Object.assign({}, v.request, { token: data.customerToken || "", savedAt: Date.now() }), ...list.filter(function (item) { return item.id !== v.request.id; })].slice(0, 20); write(REQUEST_KEY, list); refreshMyRequests(); }
      }).catch(function () { v.busy = false; renderVoice(); toast("تعذر إرسال الطلب. عاود بعد لحظة.", "error"); });
  }

  function nearMarkup() {
    var n = state.near;
    var data = n.data;
    var body = '<div class="kh-f-panel"><h3>' + copy("وين راك؟", "Où êtes-vous ?", "Where are you?") + '</h3><p>' + copy("نستعملو موقعك غير إذا سمحت. وإذا رفضت، اختار الولاية بيدك، وما نمنعوكش.", "Nous utilisons votre position seulement avec accord. Sinon choisissez la wilaya, rien ne vous bloque.", "We use location only with permission. Otherwise choose your wilaya; you are never blocked.") + '</p>' +
      '<div class="kh-f-row" style="margin-top:8px"><button type="button" class="kh-f-btn kh-f-btn-dark" data-khf-action="near-locate">' + icon("pin") + ' ' + copy("استعمل موقعي", "Utiliser ma position", "Use my location") + '</button><button type="button" class="kh-f-btn kh-f-btn-soft" data-khf-action="near-manual">' + copy("نختار الولاية بيدي", "Choisir la wilaya", "Choose wilaya manually") + '</button></div>' +
      '<div class="kh-f-two"><label class="kh-f-field"><span>الولاية</span><select data-khf-input="near-wilaya">' + wilayaOptions(n.wilaya) + '</select></label><label class="kh-f-field"><span>البلدية</span><input data-khf-input="near-commune" value="' + esc(n.commune) + '" placeholder="اختياري"></label></div>' +
      '<div class="kh-f-chips"><button type="button" class="kh-f-chip' + (n.emergency ? " is-active" : "") + '" data-khf-action="near-emergency">الإسعاف والطوارئ أولاً</button><button type="button" class="kh-f-chip" data-khf-action="near-open">مفتوح الآن فقط</button></div>' +
      '<button type="button" class="kh-f-btn kh-f-btn-primary kh-f-btn-block" data-khf-action="near-search" style="margin-top:9px">' + copy("ابحث على واحد درك", "Chercher maintenant", "Find one now") + '</button>' +
      (n.source === "gps" ? '<p class="kh-f-status">📍 ' + copy("استعملنا موقعك الحالي.", "Position actuelle utilisée.", "Using your current location.") + '</p>' : '') +
      (n.error ? '<p class="kh-f-error">' + esc(n.error) + '</p>' : '') + '</div>';
    if (n.loading) body += '<div class="kh-f-empty">' + copy("راني نقلب على المفتوح والقريب...", "Recherche des pros ouverts...", "Finding open pros...") + '</div>';
    if (data) {
      var workers = (data.workers || []).slice();
      var openWorkers = workers.filter(isOpenNow);
      var emergency = openWorkers.filter(function (item) { return EMERGENCY.some(function (key) { return String(item.category || item.profession || "").indexOf(key) >= 0; }); });
      if (n.emergency && emergency.length) {
        body += '<div class="kh-f-panel"><h3>طوارئ مفتوحة درك</h3>' + emergency.map(nearItem).join("") + '</div>';
      }
      body += '<div class="kh-f-panel"><h3>' + copy("مفتوح وقريب منك", "Ouverts et proches", "Open and near") + '</h3>';
      if (!openWorkers.length && !(data.shops || []).length) {
        body += '<div class="kh-f-empty">' + copy("ما لقيناش مفتوح درك في هذي المنطقة. جرّب ولاية أخرى أو وسّع البحث.", "Aucun professionnel ouvert ici. Essayez une autre wilaya.", "No open professional here. Try another wilaya.") + '</div>';
      } else {
        body += workers.map(nearItem).join("");
      }
      body += '</div>';
      if ((data.shops || []).length) {
        body += '<div class="kh-f-panel"><h3>حوانيت مفتوحة</h3>' + data.shops.map(shopNearItem).join("") + '</div>';
      }
    }
    return body;
  }
  function nearItem(item) {
    var open = isOpenNow(item);
    var trusted = isTrusted(item);
    var photos = [].concat(item.beforePhotos || [], item.afterPhotos || []).slice(0, 3);
    var distance = distanceKm(state.near.lat, state.near.lng, item.lat, item.lng);
    return '<article class="kh-f-near-item"><div class="kh-f-row" style="justify-content:space-between;align-items:flex-start"><div style="min-width:0"><h4>' + esc(item.name || "مهني") + '</h4><p>' + esc(item.category || item.profession || "خدمة") + ' · ' + esc(item.city || item.wilaya || "") + (distance != null ? " · " + distance + " كم" : "") + '</p><div class="kh-f-badges"><span class="kh-f-badge ' + (open ? "open" : "closed") + '">' + (open ? "مفتوح الآن" : "مغلق الآن") + '</span>' + (trusted ? '<span class="kh-f-badge trusted">موثوق ✓</span>' : '') + '<span class="kh-f-badge stars">★ ' + Number(item.rating || 0).toFixed(1) + ' (' + Number(item.reviewCount || 0) + ')</span></div>' + (photos.length ? '<div class="kh-f-thumbs">' + photos.map(function (photo) { return '<img src="' + esc(photo) + '" alt="">'; }).join("") + '</div>' : '') + (item.hoursNote || item.openFrom ? '<div class="kh-f-hours">🕐 ' + esc(item.openFrom || "08:00") + ' — ' + esc(item.openTo || "20:00") + (item.hoursNote ? " · " + esc(item.hoursNote) : "") + '</div>' : '') + '</div><a class="kh-f-btn kh-f-btn-soft" style="min-height:34px;padding:5px 9px;font-size:10.5px" href="/services?q=' + encodeURIComponent(item.name || "") + '">شوف</a></div></article>';
  }
  function shopNearItem(shop) {
    var open = isOpenNow(shop);
    var photos = [].concat(shop.beforePhotos || [], shop.afterPhotos || []).slice(0, 3);
    return '<article class="kh-f-near-item"><div class="kh-f-row" style="justify-content:space-between;align-items:flex-start"><div style="min-width:0"><h4>' + esc(shop.name || "حانوت") + '</h4><p>' + esc(shop.category || "حانوت") + ' · ' + esc(shop.wilaya || "") + (shop.commune ? " · " + esc(shop.commune) : "") + '</p><div class="kh-f-badges"><span class="kh-f-badge ' + (open ? "open" : "closed") + '">' + (open ? "مفتوح الآن" : "مغلق الآن") + '</span>' + (isTrusted(shop) ? '<span class="kh-f-badge trusted">موثوق ✓</span>' : '') + '<span class="kh-f-badge stars">★ ' + Number(shop.rating || 0).toFixed(1) + ' (' + Number(shop.reviewCount || 0) + ')</span></div>' + (photos.length ? '<div class="kh-f-thumbs">' + photos.map(function (photo) { return '<img src="' + esc(photo) + '" alt="">'; }).join("") + '</div>' : '') + '</div><a class="kh-f-btn kh-f-btn-soft" style="min-height:34px;padding:5px 9px;font-size:10.5px" href="/shops/' + encodeURIComponent(shop.id) + '">افتح</a></div></article>';
  }
  function openNear() {
    var n = state.near;
    var region = read("khadamati.region-settings", {});
    if (!n.wilaya && region && region.countryName) n.wilaya = "";
    openOverlay(copy("نحوس على واحد درك", "Près de moi maintenant", "Near me now"), copy("حرفيين وحوانيت مفتوحة، الأقرب أولاً", "Pros et boutiques ouverts, les plus proches", "Open pros and shops, nearest first"), nearMarkup(), "kh-f-near-card");
    var body = document.getElementById("kh-feature-body");
    if (!body) return;
    body.addEventListener("input", function (event) {
      var name = event.target.getAttribute("data-khf-input");
      if (name === "near-commune") n.commune = event.target.value;
    });
    body.addEventListener("change", function (event) {
      if (event.target.matches('[data-khf-input="near-wilaya"]')) { n.wilaya = event.target.value; }
    });
    body.addEventListener("click", function (event) {
      var action = event.target.closest("[data-khf-action]");
      if (!action) return;
      var name = action.getAttribute("data-khf-action");
      if (name === "near-locate") locateNear();
      if (name === "near-manual") {
        n.lat = null; n.lng = null; n.source = "manual"; n.error = ""; renderNear();
      }
      if (name === "near-emergency") {
        n.emergency = !n.emergency; renderNear();
      }
      if (name === "near-open") { loadNear(); }
      if (name === "near-search") loadNear();
    });
  }
  function renderNear() {
    var body = document.getElementById("kh-feature-body");
    if (body) body.innerHTML = nearMarkup();
  }
  function locateNear() {
    if (!navigator.geolocation) { state.near.error = "المتصفح ما كاينش فيه GPS. اختار الولاية بيدك."; renderNear(); return; }
    state.near.error = "";
    navigator.geolocation.getCurrentPosition(function (position) {
      state.near.lat = position.coords.latitude;
      state.near.lng = position.coords.longitude;
      state.near.source = "gps";
      write(LAST_KEY, { lat: state.near.lat, lng: state.near.lng });
      loadNear();
    }, function () {
      state.near.error = "ما قدرناش ناخدو موقعك. ماشي مشكل: اختار الولاية والبلدية بيدك وكمّل.";
      state.near.source = "manual";
      renderNear();
    }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 300000 });
  }
  function loadNear() {
    var n = state.near;
    n.wilaya = (document.querySelector('[data-khf-input="near-wilaya"]') || {}).value || n.wilaya;
    n.commune = (document.querySelector('[data-khf-input="near-commune"]') || {}).value || n.commune;
    n.loading = true; n.token += 1; var token = n.token; renderNear();
    var query = "/api/features/directory?countryCode=DZ&openNow=1" + (n.wilaya ? "&wilaya=" + encodeURIComponent(n.wilaya) : "") + (n.commune ? "&commune=" + encodeURIComponent(n.commune) : "") + (n.lat != null && n.lng != null ? "&lat=" + encodeURIComponent(n.lat) + "&lng=" + encodeURIComponent(n.lng) : "");
    api(query).then(function (data) {
      if (token !== n.token) return;
      n.loading = false; n.data = data; n.error = ""; renderNear();
      speak(copy("لقيت " + ((data.workers || []).length + (data.shops || []).length) + " نتيجة مفتوحة.", "J’ai trouvé des résultats ouverts.", "I found open results."), lang());
    }).catch(function () {
      if (token !== n.token) return;
      n.loading = false; n.error = "تعذر جلب القائمة. جرّب مرة أخرى."; renderNear();
    });
  }

  function sessionEmail() {
    try {
      var session = JSON.parse(localStorage.getItem("khadamati.localSession.v1") || "null");
      if (session && session.email) return String(session.email).toLowerCase();
      var user = JSON.parse(localStorage.getItem("khadamati.user") || "null");
      if (user && user.email) return String(user.email).toLowerCase();
      if (user && user.worker && user.worker.ownerEmail) return String(user.worker.ownerEmail).toLowerCase();
    } catch (_error) { /* ignore */ }
    return "";
  }
  function injectOwner() {
    var old = document.getElementById("kh-f-owner");
    if (location.pathname !== "/profile") { if (old) old.remove(); return; }
    var email = sessionEmail();
    if (!email) { if (old) old.remove(); return; }
    if (old && old.dataset.email === email && old.dataset.loaded === "1") return;
    api("/api/workers/owner?email=" + encodeURIComponent(email)).then(function (data) {
      if (!data || !data.worker) return;
      state.owner.worker = data.worker;
      state.owner.ownerKey = data.ownerKey || data.worker.ownerKey || "";
      state.owner.before = (data.worker.beforePhotos || []).slice();
      state.owner.after = (data.worker.afterPhotos || []).slice();
      var main = document.querySelector("main");
      if (!main) return;
      var panel = document.getElementById("kh-f-owner");
      if (!panel) { panel = document.createElement("section"); panel.id = "kh-f-owner"; var dashboard = document.getElementById("kh-pro-dashboard"); if (dashboard && dashboard.parentElement) dashboard.insertAdjacentElement("afterend", panel); else main.insertBefore(panel, main.firstChild); }
      panel.dataset.email = email;
      panel.dataset.loaded = "1";
      panel.innerHTML = ownerMarkup();
      api("/api/reviews?targetType=worker&targetId=" + encodeURIComponent(data.worker.id)).then(function (reviews) {
        state.owner.reviews = reviews || { average: 0, count: 0, reviews: [] };
        panel.innerHTML = ownerMarkup();
      }).catch(function () {});
      api("/api/features/requests?ownerKey=" + encodeURIComponent(state.owner.ownerKey)).then(function (requests) {
        state.owner.requests = requests.requests || [];
        panel.innerHTML = ownerMarkup();
      }).catch(function () {});
    }).catch(function () {});
  }
  function requestStatusLabel(status) {
    var key = String(status || "new");
    if (key === "accepted") return "تقبل";
    if (key === "on_the_way") return "راه جاي";
    if (key === "done" || key === "completed") return "كمل";
    if (key === "cancelled") return "تلغى";
    return "جديد";
  }
  function ownerShareMarkup(worker) {
    if (!worker || !worker.id) return "";
    var url = window.KhShare && window.KhShare.urlFor ? window.KhShare.urlFor("worker", worker.id, worker) : location.origin + "/worker/" + encodeURIComponent(worker.id);
    var display = (window.KhShare && window.KhShare.siteBase ? window.KhShare.siteBase() : location.origin) + "/worker/" + encodeURIComponent(worker.id);
    return '<div class="kh-f-owner-share" data-share-root data-share-url="' + esc(url) + '" data-share-title="' + esc((worker.name || "حرفي") + " | خدماتي DZ | حرفيين وحوانيت وزبائن") + '" data-share-text="' + esc((worker.name || "حرفي") + " — " + (worker.profession || worker.category || "خدمة") + " في " + (worker.city || "الجزائر")) + '"><h3>رابطك الشخصي ورمز QR</h3><p>شاركه على واتساب، تيك توك أو فيسبوك. الزبون يوصل مباشرة لملفك.</p><div class="kh-f-share-row"><div class="kh-f-share-url" dir="ltr">' + esc(display) + '</div><button type="button" data-share-copy>نسخ</button></div><div class="kh-f-share-buttons"><a href="#" data-share-platform="whatsapp" target="_blank" rel="noopener">واتساب</a><a href="#" data-share-platform="facebook" target="_blank" rel="noopener">فيسبوك</a><button type="button" data-share-native>مشاركة</button><button type="button" data-share-download>تحميل QR</button><button type="button" data-kh-notify>🔔 تشغيل الإشعارات</button></div><div class="kh-f-share-qr" data-share-qr></div><p class="kh-f-status" data-share-status hidden></p></div>';
  }
  function ownerMarkup() {
    var w = state.owner.worker || {};
    var r = state.owner.reviews || { average: 0, count: 0, reviews: [] };
    var days = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
    var chosen = Array.isArray(w.openDays) ? w.openDays.map(Number) : [0,1,2,3,4,5,6];
    return '<div class="kh-f-owner"><div class="kh-f-owner-head"><div><h2>' + copy("مواعيد العمل وقبل/بعد", "Horaires et avant/après", "Hours and before/after") + '</h2><p>' + copy("خصّص ملفك: مفتوح/مغلق، ساعات العمل، وصور قبل وبعد. هذا يظهر للزبائن.", "Réglez ouvert/fermé, horaires et photos avant/après. Visible par les clients.", "Set open/closed, hours and before/after photos. Visible to customers.") + '</p></div>' + (isTrusted(w) || (r.count >= 3 && Number(r.average) >= 4.5) ? '<span class="kh-f-verified">موثوق ✓</span>' : '') + '</div>' +
      '<div class="kh-f-two"><label class="kh-f-field"><span>الاسم الظاهر</span><input data-khf-owner="name" value="' + esc(w.name || "") + '"></label><label class="kh-f-field"><span>الحالة</span><select data-khf-owner="openNow"><option value="1"' + (w.openNow !== false ? " selected" : "") + '>مفتوح الآن</option><option value="0"' + (w.openNow === false ? " selected" : "") + '>مغلق الآن</option></select></label></div>' +
      '<div class="kh-f-two"><label class="kh-f-field"><span>من</span><input type="time" data-khf-owner="openFrom" value="' + esc(w.openFrom || "08:00") + '"></label><label class="kh-f-field"><span>إلى</span><input type="time" data-khf-owner="openTo" value="' + esc(w.openTo || "20:00") + '"></label></div>' +
      '<div class="kh-f-field"><span>أيام العمل</span><div class="kh-f-chips">' + days.map(function (day, index) { return '<label class="kh-f-chip" style="display:inline-flex;align-items:center;gap:4px"><input type="checkbox" data-khf-day="' + index + '"' + (chosen.indexOf(index) >= 0 ? " checked" : "") + ' style="accent-color:#ff6b00">' + day + '</label>'; }).join("") + '</div></div>' +
      '<label class="kh-f-field"><span>ملاحظة على المواعيد (اختياري)</span><input data-khf-owner="hoursNote" value="' + esc(w.hoursNote || "") + '" placeholder="مثال: الطوارئ 24 ساعة"></label>' +
      '<div class="kh-f-upload-grid"><div class="kh-f-upload-col"><strong>قبل العمل</strong><div class="kh-f-upload-thumbs">' + state.owner.before.map(function (photo, index) { return '<div class="kh-f-upload-thumb"><img src="' + esc(photo) + '" alt=""><button type="button" data-khf-owner-remove="before" data-index="' + index + '">×</button></div>'; }).join("") + '</div><label for="khf-owner-before">+ زيد صورة</label><input class="kh-f-file" id="khf-owner-before" type="file" accept="image/*" data-khf-owner-file="before"></div>' +
      '<div class="kh-f-upload-col"><strong>بعد العمل</strong><div class="kh-f-upload-thumbs">' + state.owner.after.map(function (photo, index) { return '<div class="kh-f-upload-thumb"><img src="' + esc(photo) + '" alt=""><button type="button" data-khf-owner-remove="after" data-index="' + index + '">×</button></div>'; }).join("") + '</div><label for="khf-owner-after">+ زيد صورة</label><input class="kh-f-file" id="khf-owner-after" type="file" accept="image/*" data-khf-owner-file="after"></div></div>' +
      '<div class="kh-f-row" style="margin-top:9px"><button type="button" class="kh-f-btn kh-f-btn-primary kh-f-grow" data-khf-owner-action="save">حفظ الإعدادات</button><button type="button" class="kh-f-btn kh-f-btn-ghost" data-khf-owner-action="locate">' + icon("pin") + ' موقعي</button></div>' +
      '<p class="kh-f-status" data-khf-owner-status>' + copy("التقييم: ", "Note : ", "Rating: ") + '★ ' + Number(r.average || w.rating || 0).toFixed(1) + ' · ' + Number(r.count || w.reviewCount || 0) + ' تقييم' + (w.hoursNote ? ' · ' + esc(w.hoursNote) : '') + '</p>' +
      ownerShareMarkup(w) +
      (state.owner.requests.length ? '<div class="kh-f-requests"><strong style="font-size:12px;color:#0f172a">طلبات وصلت لك · تابع الحالة والدردشة</strong>' + state.owner.requests.map(function (request) { var status = request.status === "completed" ? "done" : request.status; return '<div class="kh-f-request-row"><strong>' + esc(request.customerName || "زبون") + '</strong> · ' + esc(request.profession || "خدمة") + '<br>' + esc(request.problem || "") + '<br><span class="kh-f-muted">' + esc(request.wilaya || "") + ' · ' + esc(requestStatusLabel(status)) + '</span><div class="kh-f-row" style="margin-top:5px;gap:5px;flex-wrap:wrap"><button type="button" class="kh-f-btn kh-f-btn-soft" style="min-height:30px;padding:3px 9px;font-size:10px" data-khf-chat data-id="' + esc(request.id) + '" data-owner-key="' + esc(state.owner.ownerKey) + '">دردشة</button>' + (status === "new" ? '<button type="button" class="kh-f-btn kh-f-btn-primary" style="min-height:30px;padding:3px 9px;font-size:10px" data-khf-owner-action="status-request" data-status="accepted" data-id="' + esc(request.id) + '">تقبل</button>' : '') + (status === "accepted" ? '<button type="button" class="kh-f-btn kh-f-btn-primary" style="min-height:30px;padding:3px 9px;font-size:10px" data-khf-owner-action="status-request" data-status="on_the_way" data-id="' + esc(request.id) + '">راه جاي</button>' : '') + (status !== "done" && status !== "cancelled" ? '<button type="button" class="kh-f-btn kh-f-btn-dark" style="min-height:30px;padding:3px 9px;font-size:10px" data-khf-owner-action="status-request" data-status="done" data-id="' + esc(request.id) + '">كمل</button>' : '') + '</div></div>'; }).join("") + '</div>' : '') +
      '</div>';
  }
  function refreshMyRequests() {
    var main = document.querySelector("main");
    if (location.pathname !== "/profile") { var old = document.getElementById("kh-f-myrequests"); if (old) old.remove(); return; }
    if (!main) return;
    var panel = document.getElementById("kh-f-myrequests");
    var list = read(REQUEST_KEY, []);
    if (!Array.isArray(list) || !list.length) { if (panel) panel.remove(); return; }
    if (!panel) {
      panel = document.createElement("section"); panel.id = "kh-f-myrequests"; panel.className = "kh-f-owner";
      var owner = document.getElementById("kh-f-owner"); if (owner && owner.parentElement) owner.insertAdjacentElement("afterend", panel); else main.insertBefore(panel, main.firstChild);
    }
    panel.innerHTML = '<div class="kh-f-owner-head"><div><h2>طلباتي الصوتية</h2><p>تابع حالة الطلب، وبعد ما يكمل تقدر تقيّم الخدمة.</p></div></div><div class="kh-f-requests">' + list.map(requestRow).join("") + '</div>';
    list.forEach(function (request) {
      if (!request.id) return;
      api("/api/features/request/" + encodeURIComponent(request.id)).then(function (data) {
        if (data && data.request && (data.request.status !== request.status || data.request.reviewId !== request.reviewId)) {
          request.status = data.request.status; request.reviewId = data.request.reviewId || ""; request.completedAt = data.request.completedAt || "";
          var current = read(REQUEST_KEY, []);
          write(REQUEST_KEY, current.map(function (item) { return item.id === request.id ? Object.assign({}, item, request) : item; }));
          if (panel) panel.innerHTML = '<div class="kh-f-owner-head"><div><h2>طلباتي الصوتية</h2><p>تابع حالة الطلب، وبعد ما يكمل تقدر تقيّم الخدمة.</p></div></div><div class="kh-f-requests">' + read(REQUEST_KEY, []).map(requestRow).join("") + '</div>';
        }
      }).catch(function () {});
    });
  }
  function requestRow(request) {
    var status = String(request.status || "new");
    var completed = status === "completed" || status === "done";
    var reviewed = Boolean(request.reviewId);
    return '<div class="kh-f-request-row" data-request-row="' + esc(request.id) + '"><strong>' + esc(request.profession || "طلب خدمة") + '</strong> · ' + esc(request.wilaya || "") + '<br><span class="kh-f-muted">' + esc(request.problem || "") + '</span><div class="kh-f-badges"><span class="kh-f-badge ' + (completed ? "open" : "closed") + '">' + esc(requestStatusLabel(status)) + '</span>' + (reviewed ? '<span class="kh-f-badge trusted">تم التقييم ✓</span>' : '') + '</div>' +
      '<button type="button" class="kh-f-btn kh-f-btn-soft" style="min-height:30px;padding:3px 9px;font-size:10px;margin:5px 0" data-khf-chat data-id="' + esc(request.id) + '" data-token="' + esc(request.token || "") + '">دردشة مع المهني</button>' +
      (completed && !reviewed ? '<div class="kh-f-review-card" data-review-request="' + esc(request.id) + '"><strong>قيّم الخدمة</strong><div class="kh-f-stars" data-stars>' + [1,2,3,4,5].map(function (n) { return '<button type="button" class="kh-f-star' + (n <= 5 ? " on" : "") + '" data-khf-star="' + n + '">★</button>'; }).join("") + '</div><label class="kh-f-field"><span>كلمة قصيرة</span><input data-khf-review-text placeholder="خدمة ممتازة..."></label><button type="button" class="kh-f-btn kh-f-btn-primary" data-khf-owner-action="submit-review" data-id="' + esc(request.id) + '" data-target="' + esc((request.matched && request.matched[0] && request.matched[0].id) || "") + '">أرسل التقييم</button></div>' : '') +
      '</div>';
  }
  function ownerSave() {
    var w = state.owner.worker || {};
    var email = sessionEmail();
    var name = (document.querySelector('[data-khf-owner="name"]') || {}).value || w.name || "";
    var openNow = (document.querySelector('[data-khf-owner="openNow"]') || {}).value !== "0";
    var openFrom = (document.querySelector('[data-khf-owner="openFrom"]') || {}).value || "08:00";
    var openTo = (document.querySelector('[data-khf-owner="openTo"]') || {}).value || "20:00";
    var hoursNote = (document.querySelector('[data-khf-owner="hoursNote"]') || {}).value || "";
    var openDays = Array.from(document.querySelectorAll("[data-khf-day]")).filter(function (input) { return input.checked; }).map(function (input) { return Number(input.getAttribute("data-khf-day")); });
    var status = document.querySelector("[data-khf-owner-status]");
    if (status) status.textContent = "راني نحفظ...";
    api("/api/workers/profile", { method: "POST", body: { email: email, ownerKey: state.owner.ownerKey || "", workerId: w.id, name: name, openNow: openNow, openFrom: openFrom, openTo: openTo, openDays: openDays, hoursNote: hoursNote, beforePhotos: state.owner.before, afterPhotos: state.owner.after, lat: state.owner.lat, lng: state.owner.lng } })
      .then(function (data) {
        state.owner.worker = data.worker || w; if (status) status.textContent = "تحفظت الإعدادات ✓"; toast("تحفظت مواعيدك وصورك.", "ok"); state.directoryAt = 0; var panel = document.getElementById("kh-f-owner"); if (panel) panel.innerHTML = ownerMarkup();
      }).catch(function () { if (status) status.textContent = "تعذر الحفظ. عاود."; toast("تعذر حفظ الإعدادات.", "error"); });
  }
  function setOwnerRequestStatus(id, status) {
    api("/api/requests/" + encodeURIComponent(id) + "/status", { method: "POST", body: { ownerKey: state.owner.ownerKey || "", status: status } })
      .then(function () { toast("تحدّثت حالة الطلب: " + requestStatusLabel(status), "ok"); refreshOwnerData(); })
      .catch(function () { toast("تعذر تحديث حالة الطلب.", "error"); });
  }
  function completeOwnerRequest(id) {
    api("/api/requests/" + encodeURIComponent(id) + "/complete", { method: "POST", body: { ownerKey: state.owner.ownerKey || "" } })
      .then(function () { toast("تم تسجيل الخدمة كمكتملة. الزبون يقدر يقيّم.", "ok"); refreshOwnerData(); })
      .catch(function () { toast("تعذر تحديث الطلب.", "error"); });
  }
  function submitReview(requestId, targetId) {
    var row = document.querySelector('[data-review-request="' + requestId + '"]');
    if (!row) return;
    var selected = row.querySelector("[data-khf-star].is-selected");
    var rating = Number(selected && selected.getAttribute("data-khf-star") || 5);
    var text = (row.querySelector("[data-khf-review-text]") || {}).value || "";
    if (text.trim().length < 3) { toast("اكتب كلمة قصيرة على الخدمة.", "error"); return; }
    api("/api/reviews", { method: "POST", body: { targetType: "worker", targetId: targetId, requestType: "voice", requestId: requestId, rating: rating, text: text, customerName: "زبون" } })
      .then(function () {
        var list = read(REQUEST_KEY, []).map(function (item) { return item.id === requestId ? Object.assign({}, item, { reviewId: "submitted" }) : item; });
        write(REQUEST_KEY, list); toast("شكراً، تقييمك وصل.", "ok"); refreshMyRequests();
      }).catch(function () { toast("تعذر إرسال التقييم. عاود.", "error"); });
  }

  function refreshOwnerData() {
    var w = state.owner.worker;
    if (!w) return;
    var panel = document.getElementById("kh-f-owner");
    if (panel) panel.innerHTML = ownerMarkup();
    api("/api/reviews?targetType=worker&targetId=" + encodeURIComponent(w.id)).then(function (reviews) {
      state.owner.reviews = reviews || { average: 0, count: 0, reviews: [] };
      if (panel) panel.innerHTML = ownerMarkup();
    }).catch(function () {});
    api("/api/features/requests?ownerKey=" + encodeURIComponent(state.owner.ownerKey)).then(function (requests) {
      state.owner.requests = requests.requests || [];
      if (panel) panel.innerHTML = ownerMarkup();
    }).catch(function () {});
  }
  function loadDirectory(force) {
    if (!force && state.directory && Date.now() - state.directoryAt < 20000) return Promise.resolve(state.directory);
    return api("/api/features/directory?countryCode=DZ").then(function (data) {
      state.directory = data; state.directoryAt = Date.now(); return data;
    }).catch(function () { return state.directory || { workers: [], shops: [] }; });
  }
  function decorateCards() {
    if (location.pathname !== "/services" && location.pathname !== "/local-services" && location.pathname !== "/shops") return;
    loadDirectory(false).then(function (data) {
      var workers = {}; (data.workers || []).forEach(function (item) { workers[String(item.id)] = item; });
      var shops = {}; (data.shops || []).forEach(function (item) { shops[String(item.id)] = item; });
      document.querySelectorAll("article.worker-card[data-worker], article.worker-card[data-testid^=card-worker-]").forEach(function (card) {
        var workerId = card.getAttribute("data-worker") || String(card.getAttribute("data-testid") || "").replace("card-worker-", "");
        var worker = workers[String(workerId)];
        if (!worker || card.getAttribute("data-khf-decorated") === "1") return;
        var body = card.querySelector(".worker-body") || card;
        var photos = [].concat(worker.beforePhotos || [], worker.afterPhotos || []).slice(0, 4);
        var badges = '<div class="kh-f-badges" style="margin-top:7px"><span class="kh-f-badge ' + (isOpenNow(worker) ? "open" : "closed") + '">' + (isOpenNow(worker) ? "مفتوح الآن" : "مغلق الآن") + '</span>' + (isTrusted(worker) ? '<span class="kh-f-badge trusted">موثوق ✓</span>' : '') + '<span class="kh-f-badge stars">★ ' + Number(worker.rating || 0).toFixed(1) + ' (' + Number(worker.reviewCount || 0) + ')</span></div>' + (photos.length ? '<div class="kh-f-thumbs">' + photos.map(function (photo) { return '<img src="' + esc(photo) + '" alt="">'; }).join("") + '</div>' : '');
        body.insertAdjacentHTML("beforeend", badges);
        card.setAttribute("data-khf-decorated", "1");
      });
      document.querySelectorAll("article.khs-shop-card").forEach(function (card) {
        if (card.getAttribute("data-khf-decorated") === "1") return;
        var link = card.querySelector('a[href^="/shops/"]');
        var id = card.getAttribute("data-shop-id") || (link ? decodeURIComponent((link.getAttribute("href") || "").split("/shops/")[1] || "").split("/")[0] : "");
        var shop = shops[id];
        if (!shop) return;
        var body = card.querySelector(".khs-shop-copy") || card;
        var photos = [].concat(shop.beforePhotos || [], shop.afterPhotos || []).slice(0, 4);
        body.insertAdjacentHTML("beforeend", '<div class="kh-f-badges" style="margin-top:6px"><span class="kh-f-badge ' + (isOpenNow(shop) ? "open" : "closed") + '">' + (isOpenNow(shop) ? "مفتوح الآن" : "مغلق الآن") + '</span>' + (isTrusted(shop) ? '<span class="kh-f-badge trusted">موثوق ✓</span>' : '') + '<span class="kh-f-badge stars">★ ' + Number(shop.rating || 0).toFixed(1) + ' (' + Number(shop.reviewCount || 0) + ')</span></div>' + (photos.length ? '<div class="kh-f-thumbs">' + photos.map(function (photo) { return '<img src="' + esc(photo) + '" alt="">'; }).join("") + '</div>' : ''));
        card.setAttribute("data-khf-decorated", "1");
      });
    });
  }
  function init() {
    injectHome(); injectOwner(); refreshMyRequests(); decorateCards();
    document.addEventListener("click", function (event) {
      var launcher = event.target.closest("[data-khf-action]");
      if (launcher && !launcher.closest("#kh-feature-overlay")) {
        if (launcher.getAttribute("data-khf-action") === "voice") openVoice();
        if (launcher.getAttribute("data-khf-action") === "near") openNear();
        return;
      }
      var ownerAction = event.target.closest("[data-khf-owner-action]");
      if (ownerAction) {
        var action = ownerAction.getAttribute("data-khf-owner-action");
        if (action === "save") ownerSave();
        if (action === "locate") {
          if (navigator.geolocation) navigator.geolocation.getCurrentPosition(function (pos) { state.owner.lat = pos.coords.latitude; state.owner.lng = pos.coords.longitude; var status = document.querySelector("[data-khf-owner-status]"); if (status) status.textContent = "📍 تحدد موقعك، اضغط حفظ الإعدادات."; }, function () { toast("ما قدرناش ناخدو موقعك. تقدر تحفظ بلا موقع.", "error"); });
        }
        if (action === "complete-request") completeOwnerRequest(ownerAction.getAttribute("data-id"));
        if (action === "status-request") setOwnerRequestStatus(ownerAction.getAttribute("data-id"), ownerAction.getAttribute("data-status"));
        if (action === "submit-review") submitReview(ownerAction.getAttribute("data-id"), ownerAction.getAttribute("data-target"));
      }
      var chatButton = event.target.closest("[data-khf-chat]");
      if (chatButton && window.KhChat && window.KhChat.open) {
        var chatId = chatButton.getAttribute("data-id");
        var chatTitle = (chatButton.closest(".kh-f-request-row") || {}).innerText || "دردشة الطلب";
        window.KhChat.open({ requestId: chatId, token: chatButton.getAttribute("data-token") || "", ownerKey: chatButton.getAttribute("data-owner-key") || "", title: chatTitle.split("\n")[0] || "دردشة الطلب" });
      }
      var remove = event.target.closest("[data-khf-owner-remove]");
      if (remove) {
        var key = remove.getAttribute("data-khf-owner-remove"); var index = Number(remove.getAttribute("data-index"));
        if ((key === "before" || key === "after") && state.owner[key]) state.owner[key].splice(index, 1);
        var panel = document.getElementById("kh-f-owner"); if (panel) panel.innerHTML = ownerMarkup();
      }
      var star = event.target.closest("[data-khf-star]");
      if (star) {
        var wrap = star.parentElement; if (wrap) Array.from(wrap.querySelectorAll("[data-khf-star]")).forEach(function (button) { button.classList.toggle("on", Number(button.getAttribute("data-khf-star")) <= Number(star.getAttribute("data-khf-star"))); button.classList.toggle("is-selected", button === star); });
      }
    });
    document.addEventListener("change", function (event) {
      var file = event.target.closest("[data-khf-owner-file]");
      if (file) {
        var which = file.getAttribute("data-khf-owner-file");
        photoFromFile(file.files && file.files[0]).then(function (data) {
          if (!data) return;
          state.owner[which] = (state.owner[which] || []).concat([data]).slice(-6);
          var panel = document.getElementById("kh-f-owner"); if (panel) panel.innerHTML = ownerMarkup();
        });
      }
    });
    try { new MutationObserver(function () { injectHome(); decorateCards(); }).observe(document.body, { childList: true, subtree: true }); } catch (_error) { /* ignore */ }
    setInterval(function () {
      injectHome(); injectOwner(); refreshMyRequests(); decorateCards();
      if (window.KhShare) document.querySelectorAll("[data-share-root]").forEach(function (root) { window.KhShare.setup(root); });
    }, 1600);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
