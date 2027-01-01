/* Live public directory: newest registered professionals appear for every
   visitor below the homepage assistants. Data comes from the shared API,
   never from this browser alone. Phone numbers are never requested here. */
(function () {
  "use strict";
  var timer = 0;
  var busy = false;
  var pending = [];
  var mutationTimer = 0;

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
    ar: { title: "أحدث المهنيين المسجلين", note: "ملفات حقيقية من قاعدة بيانات خدماتي، تظهر لكل الزوار. رقم الهاتف محفوظ خاص.", view: "عرض الملف", empty: "مهني" },
    fr: { title: "Derniers professionnels inscrits", note: "Profils réels de la base Khadamati, visibles par tous. Le téléphone reste privé.", view: "Voir le profil", empty: "Professionnel" },
    en: { title: "Newest registered professionals", note: "Real profiles from the Khadamati database, visible to every visitor. Phone numbers stay private.", view: "View profile", empty: "Professional" },
    es: { title: "Últimos profesionales registrados", note: "Perfiles reales de la base de Khadamati, visibles para todos. El teléfono es privado.", view: "Ver perfil", empty: "Profesional" },
    de: { title: "Neueste registrierte Fachleute", note: "Echte Profile aus der Khadamati-Datenbank, für alle sichtbar. Telefonnummern bleiben privat.", view: "Profil ansehen", empty: "Fachkraft" },
    it: { title: "Ultimi professionisti registrati", note: "Profili reali dal database Khadamati, visibili a tutti. Il telefono resta privato.", view: "Vedi profilo", empty: "Professionista" },
    tr: { title: "Son kayıtlı profesyoneller", note: "Khadamati veritabanından gerçek profiller, herkese açık. Telefon gizli kalır.", view: "Profili gör", empty: "Profesyonel" },
    pt: { title: "Profissionais registados recentemente", note: "Perfis reais da base Khadamati, visíveis para todos. O telefone fica privado.", view: "Ver perfil", empty: "Profissional" }
  };

  function safe(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function avatarFor(worker) {
    var photo = String(worker && worker.photoUrl || "").trim();
    if (/^data:image\//i.test(photo) || /^https?:\/\//i.test(photo) || photo.charAt(0) === "/") return photo;
    try {
      if (window.KhAvatar && typeof window.KhAvatar.professionAvatar === "function") {
        return window.KhAvatar.professionAvatar(worker && (worker.profession || worker.category) || "مهنة");
      }
    } catch (_error) { /* fall through */ }
    return "/icon-192.png";
  }

  function fetchWorkers(callback) {
    if (busy) return;
    busy = true;
    var xhr = new XMLHttpRequest();
    xhr.open("GET", "/api/workers?countryCode=ALL&t=" + Date.now(), true);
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

  function sortNewest(workers) {
    return workers.slice().sort(function (a, b) {
      return (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0);
    });
  }

  function mergePending(workers) {
    pending = pending.filter(function (item) { return Date.now() - Number(item.__pendingAt || 0) < 15000; });
    if (!pending.length) return workers;
    var seen = new Set();
    var merged = [];
    pending.concat(workers).forEach(function (worker) {
      var id = String(worker && worker.id || "");
      if (!id || seen.has(id)) return;
      seen.add(id);
      merged.push(worker);
    });
    return sortNewest(merged);
  }

  function card(worker, copy) {
    var name = String(worker.name || "").trim();
    var profession = String(worker.profession || worker.category || "").trim();
    var city = String(worker.city || "").trim();
    var country = String(worker.countryCode || "").toUpperCase();
    var meta = [profession || copy.empty, city, country].filter(Boolean).join(" · ");
    var link = "/worker/" + encodeURIComponent(worker.id);
    return '<article class="kh-live-card" data-kh-live-id="' + safe(worker.id) + '">' +
      '<img class="kh-live-avatar" src="' + safe(avatarFor(worker)) + '" alt="" loading="lazy" decoding="async">' +
      '<div class="kh-live-copy"><strong dir="auto">' + safe(name || copy.empty) + '</strong><small dir="auto">' + safe(meta) + '</small></div>' +
      '<a class="kh-live-link" href="' + link + '">' + copy.view + '</a></article>';
  }

  function ensureSection(workers) {
    var path = location.pathname;
    var main = document.querySelector("main");
    var allowed = path === "/" || path === "/local-services";
    var existing = document.getElementById("khadamati-live-workers");
    if (!allowed || !main) { if (existing) existing.remove(); return; }
    var list = sortNewest(workers);
    if (!list.length) { if (existing) existing.remove(); return; }
    var copy = COPY[lang()] || COPY.ar;
    var key = list.map(function (worker) { return String(worker.id) + ":" + worker.name + ":" + worker.photoUrl; }).join("|") + ":" + lang();
    if (existing && existing.dataset.key === key) return;
    if (existing) existing.remove();
    var section = document.createElement("section");
    section.id = "khadamati-live-workers";
    section.dataset.key = key;
    section.setAttribute("aria-label", copy.title);
    section.innerHTML = '<div class="kh-live-head"><div><h2>' + copy.title + '</h2><p>' + copy.note + '</p></div><span class="kh-live-badge">' + list.length + '</span></div>' +
      '<div class="kh-live-grid">' + list.map(function (worker) { return card(worker, copy); }).join("") + '</div>';
    var assistants = document.getElementById("khadamati-home-assistants");
    var ask = document.getElementById("khadamati-ask");
    if (ask && ask.parentNode) ask.insertAdjacentElement("afterend", section);
    else if (assistants && assistants.parentNode) assistants.insertAdjacentElement("afterend", section);
    else main.prepend(section);
  }

  function refresh() {
    fetchWorkers(function (workers) {
      ensureSection(mergePending(workers));
    });
  }

  function boot() {
    refresh();
    window.clearInterval(timer);
    timer = window.setInterval(function () {
      if (!document.hidden) refresh();
    }, 60000);
    window.addEventListener("khadamati:workers-updated", function (event) {
      var worker = event && event.detail && event.detail.worker;
      if (worker && worker.id) {
        worker.__pendingAt = Date.now();
        pending = [worker].concat(pending.filter(function (item) { return String(item.id) !== String(worker.id); }));
      }
      refresh();
    });
    window.addEventListener("popstate", refresh);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) refresh();
    });
    var main = document.querySelector("main");
    if (main) {
      new MutationObserver(function () {
        if (document.getElementById("khadamati-live-workers")) return;
        window.clearTimeout(mutationTimer);
        mutationTimer = window.setTimeout(refresh, 1200);
      }).observe(main, { childList: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
