/* Live public directory: registered craftsmen appear for every visitor,
   including the same browser right after registration. */
(function () {
  "use strict";
  var lastKey = "";
  var timer = 0;
  var busy = false;

  function lang() {
    var value = String(document.documentElement.lang || "ar").toLowerCase();
    if (value.indexOf("fr") === 0) return "fr";
    if (value.indexOf("en") === 0) return "en";
    if (value.indexOf("es") === 0) return "es";
    if (value.indexOf("de") === 0) return "de";
    if (value.indexOf("it") === 0) return "it";
    if (value.indexOf("tr") === 0) return "tr";
    if (value.indexOf("pt") === 0) return "pt";
    return "ar";
  }

  var COPY = {
    ar: { title: "أحدث المهنيين المسجلين", note: "ملفات ظاهرة للجميع، والتواصل يتم من داخل الخدمة.", view: "عرض الملف", from: "يبدأ من" },
    fr: { title: "Derniers professionnels inscrits", note: "Profils visibles par tous ; le contact se fait dans l’application.", view: "Voir le profil", from: "À partir de" },
    en: { title: "Newest registered professionals", note: "Public profiles; contact happens inside the app.", view: "View profile", from: "From" },
    es: { title: "Últimos profesionales registrados", note: "Perfiles visibles para todos; el contacto se hace en la app.", view: "Ver perfil", from: "Desde" },
    de: { title: "Neueste registrierte Fachleute", note: "Öffentliche Profile; Kontakt in der App.", view: "Profil ansehen", from: "Ab" },
    it: { title: "Ultimi professionisti registrati", note: "Profili visibili a tutti; il contatto avviene nell’app.", view: "Vedi profilo", from: "Da" },
    tr: { title: "Son kayıtlı profesyoneller", note: "Herkese açık profiller; iletişim uygulama içinde.", view: "Profili gör", from: "Başlangıç" },
    pt: { title: "Profissionais registados recentemente", note: "Perfis visíveis para todos; o contacto é na app.", view: "Ver perfil", from: "Desde" }
  };

  function country() {
    try {
      var settings = JSON.parse(localStorage.getItem("khadamati.region-settings") || "{}");
      return String(settings.countryCode || localStorage.getItem("khadamati.country") || "DZ").toUpperCase().slice(0, 2);
    } catch (_error) {
      return "DZ";
    }
  }

  function safe(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function fetchWorkers(callback) {
    if (busy) return;
    busy = true;
    var xhr = new XMLHttpRequest();
    xhr.open("GET", "/api/workers?countryCode=" + encodeURIComponent(country()) + "&t=" + Date.now(), true);
    xhr.timeout = 9000;
    xhr.onload = function () {
      busy = false;
      if (xhr.status < 200 || xhr.status >= 300) { callback([]); return; }
      try {
        var data = JSON.parse(xhr.responseText);
        callback(Array.isArray(data) ? data : (Array.isArray(data && data.workers) ? data.workers : []));
      } catch (_error) { callback([]); }
    };
    xhr.onerror = xhr.ontimeout = function () { busy = false; callback([]); };
    xhr.send();
  }

  function mainText() {
    var main = document.querySelector("main");
    if (!main) return "";
    var text = String(main.innerText || main.textContent || "");
    var own = document.getElementById("khadamati-live-workers");
    if (own) text = text.replace(String(own.innerText || own.textContent || ""), "");
    return text;
  }

  function card(worker, copy) {
    var name = String(worker.name || "").trim();
    var photo = String(worker.photoUrl || "").trim();
    var usable = /^data:image\//i.test(photo) || /^https?:\/\//i.test(photo) || photo.charAt(0) === "/";
    var initial = safe(name.charAt(0) || "خ");
    var avatar = usable
      ? '<img class="kh-live-avatar" src="' + safe(photo) + '" alt="" loading="lazy" decoding="async">'
      : '<span class="kh-live-avatar kh-live-initial" aria-hidden="true">' + initial + '</span>';
    var profession = String(worker.profession || worker.category || "").trim();
    var city = String(worker.city || "").trim();
    var price = Number(worker.priceDzd || 0);
    var meta = [profession, city].filter(Boolean).join(" · ");
    var link = "/services?q=" + encodeURIComponent(name);
    return '<article class="kh-live-card" data-kh-live-id="' + safe(worker.id) + '">' +
      avatar +
      '<div class="kh-live-copy"><strong dir="auto">' + safe(name || "مهني") + '</strong><small dir="auto">' + safe(meta || "مهني") + '</small>' +
      (price > 0 ? '<span class="kh-live-price">' + copy.from + ' ' + price.toLocaleString("ar-DZ") + ' دج</span>' : '') +
      '</div><a class="kh-live-link" href="' + link + '">' + copy.view + '</a></article>';
  }

  function ensureSection(workers) {
    var path = location.pathname;
    var main = document.querySelector("main");
    var allowed = path === "/" || path === "/services" || path === "/local-services";
    var existing = document.getElementById("khadamati-live-workers");
    if (!allowed || !main) { if (existing) existing.remove(); return; }
    var copy = COPY[lang()] || COPY.ar;
    var text = mainText();
    var missing = workers.filter(function (worker) {
      var name = String(worker.name || "").trim();
      return name && text.indexOf(name) === -1;
    }).slice(0, 8);
    if (!missing.length) { if (existing) existing.remove(); return; }
    var key = missing.map(function (worker) { return String(worker.id) + ":" + worker.name; }).join("|") + ":" + lang();
    if (existing && existing.dataset.key === key) return;
    if (existing) existing.remove();
    var section = document.createElement("section");
    section.id = "khadamati-live-workers";
    section.dataset.key = key;
    section.setAttribute("aria-label", copy.title);
    section.innerHTML = '<div class="kh-live-head"><div><h2>' + copy.title + '</h2><p>' + copy.note + '</p></div><span class="kh-live-badge">' + missing.length + '</span></div>' +
      '<div class="kh-live-grid">' + missing.map(function (worker) { return card(worker, copy); }).join("") + '</div>';
    var assistants = document.getElementById("khadamati-home-assistants");
    var ask = document.getElementById("khadamati-ask");
    if (path === "/" && assistants && assistants.parentElement === main) assistants.insertAdjacentElement("afterend", section);
    else if (path === "/" && ask && ask.parentElement === main) ask.insertAdjacentElement("afterend", section);
    else main.prepend(section);
  }

  function refresh() {
    fetchWorkers(function (workers) {
      ensureSection(workers);
    });
  }

  function boot() {
    refresh();
    window.clearInterval(timer);
    timer = window.setInterval(function () {
      if (!document.hidden) refresh();
    }, 7000);
    window.addEventListener("khadamati:workers-updated", refresh);
    window.addEventListener("popstate", refresh);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) refresh();
    });
    new MutationObserver(function () {
      // React may finish rendering after us; re-check once, without loops.
      window.setTimeout(refresh, 500);
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
