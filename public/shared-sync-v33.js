/* Push a professional profile that was saved locally by an older build to
   the shared API once. New registrations already go through the API first;
   this recovers profiles created before the shared store was connected. */
(function () {
  "use strict";
  var PRO_KEY = "khadamati.proWorker.v1";
  var EMAIL_KEY = "khadamati.proEmail.v1";
  var busy = false;
  var last = "";

  function read(key) {
    try { return localStorage.getItem(key) || ""; } catch (_error) { return ""; }
  }

  function parse(raw) {
    try { return raw ? JSON.parse(raw) : null; } catch (_error) { return null; }
  }

  function sync() {
    if (busy) return;
    var worker = parse(read(PRO_KEY));
    if (!worker || !worker.name) return;
    var email = read(EMAIL_KEY) || worker.ownerEmail || "";
    var signature = [worker.id, worker.name, worker.city, worker.profession, worker.ownerKey, email].join("|");
    if (signature === last) return;
    busy = true;
    fetch("/api/workers?countryCode=ALL&t=" + Date.now(), { headers: { accept: "application/json" } })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (list) {
        if (!Array.isArray(list)) return null;
        var already = list.some(function (item) {
          return (worker.id && String(item.id) === String(worker.id))
            || (worker.ownerKey && String(item.ownerKey || "") === String(worker.ownerKey));
        });
        if (already) { last = signature; return null; }
        return fetch("/api/workers", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            id: worker.id || "",
            ownerEmail: email,
            ownerKey: worker.ownerKey || "",
            name: worker.name,
            profession: worker.profession || worker.category || "مهنة",
            category: worker.category || worker.profession || "مهنة",
            city: worker.city || "الجزائر",
            countryCode: worker.countryCode || "DZ",
            phone: worker.whatsappPhone || worker.phone || "",
            whatsappPhone: worker.whatsappPhone || worker.phone || "",
            priceDzd: worker.priceDzd || 0,
            description: worker.description || "",
            photoUrl: worker.photoUrl || "",
            photoHidden: worker.photoHidden === true
          })
        });
      }).then(function (response) {
        if (!response || !response.ok) return null;
        return response.json();
      }).then(function (data) {
        var saved = data && (data.worker || data);
        if (!saved || !saved.id) return;
        var merged = Object.assign({}, worker, saved);
        try { localStorage.setItem(PRO_KEY, JSON.stringify(merged)); } catch (_error) { /* storage may be full */ }
        last = signature;
        try { window.dispatchEvent(new CustomEvent("khadamati:workers-updated", { detail: { worker: merged } })); } catch (_error) {}
      }).catch(function () { /* offline; try again on next visit */ }).then(function () {
        busy = false;
      });
  }

  function boot() {
    window.setTimeout(sync, 900);
    window.addEventListener("storage", function (event) {
      if (!event || event.key === PRO_KEY || event.key === EMAIL_KEY) sync();
    });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) sync();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
