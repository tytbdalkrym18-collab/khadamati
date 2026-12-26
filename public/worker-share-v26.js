/* Adds a direct, shareable profile link to every craftsman card. */
(function () {
  "use strict";

  function label() {
    var lang = String(document.documentElement.lang || "ar").toLowerCase();
    if (lang.indexOf("fr") === 0) return "Profil";
    if (lang.indexOf("en") === 0) return "Profile";
    return "الملف";
  }

  function scan() {
    var cards = document.querySelectorAll('[data-testid^="card-worker-"]');
    cards.forEach(function (card) {
      if (card.querySelector("[data-kh-profile-link]")) return;
      var testId = card.getAttribute("data-testid") || "";
      var id = testId.replace("card-worker-", "");
      if (!id) return;
      var actions = card.querySelector('[data-testid^="link-whatsapp-"]');
      var row = actions && actions.parentElement;
      if (!row) return;
      var link = document.createElement("a");
      link.href = "/worker/" + encodeURIComponent(id);
      link.className = "btn-secondary kh-worker-profile-link";
      link.setAttribute("data-kh-profile-link", "");
      link.setAttribute("data-testid", "link-profile-" + id);
      link.setAttribute("aria-label", label() + " · مشاركة الحرفي");
      link.innerHTML = '<span aria-hidden="true">↗</span><span>' + label() + "</span>";
      row.appendChild(link);
      if (window.KhShare && window.KhShare.profilePayload) {
        fetch("/api/workers/" + encodeURIComponent(id), { credentials: "include" })
          .then(function (response) { return response.ok ? response.json() : null; })
          .then(function (worker) {
            if (worker && worker.id) link.href = window.KhShare.urlFor("worker", id, worker);
          })
          .catch(function () {});
      }
    });
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(function () {
      queued = false;
      scan();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", schedule);
  else schedule();
  var observer = new MutationObserver(schedule);
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
