/* Optional profile photo for the React registration form on /profile.
   The app ships a "photo link" field; this overlay replaces it with a clear
   choice: upload a face photo, or keep a beautiful profession avatar. */
(function () {
  "use strict";

  var FORM_ID = "kh-react-photo-choice";

  function lang() {
    var value = String(document.documentElement.lang || "ar").toLowerCase();
    if (value.indexOf("fr") === 0) return "fr";
    if (value.indexOf("en") === 0) return "en";
    return "ar";
  }

  var COPY = {
    ar: {
      title: "الصورة الشخصية (اختياري)",
      hidden: "أخفي صورتي واستعمل أيقونة مهنتي",
      upload: "أرفع صورتي الشخصية",
      note: "اختياري. إذا ما رفعتش صورة، نستعمل أيقونة جميلة لمهنتك.",
      choose: "اختار صورة",
      tooBig: "الصورة كبيرة بزاف. اختار صورة أصغر من 1.2 ميغا."
    },
    fr: {
      title: "Photo de profil (facultatif)",
      hidden: "Masquer ma photo et garder l’icône de mon métier",
      upload: "Téléverser ma photo",
      note: "Facultatif. Sans photo, une icône de votre métier est utilisée.",
      choose: "Choisir une photo",
      tooBig: "Photo trop lourde (1,2 Mo maximum)."
    },
    en: {
      title: "Profile photo (optional)",
      hidden: "Hide my photo and use my profession icon",
      upload: "Upload my own photo",
      note: "Optional. Without a photo, a beautiful profession icon is used.",
      choose: "Choose a photo",
      tooBig: "Photo is too large (1.2 MB maximum)."
    }
  };

  function avatarFor(profession) {
    try {
      if (window.KhAvatar && typeof window.KhAvatar.professionAvatar === "function") {
        return window.KhAvatar.professionAvatar(profession || "مهنة");
      }
    } catch (_error) { /* fall through */ }
    return "/icon-192.png";
  }

  function readFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !file.size) { resolve(""); return; }
      if (file.size > 1200000) { reject(new Error((COPY[lang()] || COPY.ar).tooBig)); return; }
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || "")); };
      reader.onerror = function () { reject(new Error("Image read failed")); };
      reader.readAsDataURL(file);
    });
  }

  function setInputValue(input, value) {
    var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function categoryValue() {
    var select = document.querySelector('select[data-testid="select-worker-category"]');
    if (select && select.value) return select.value;
    var name = document.querySelector('input[data-testid="input-worker-name"]');
    return (name && name.value) || "مهنة";
  }

  function removeChoice() {
    var old = document.getElementById(FORM_ID);
    if (old) old.remove();
  }

  function buildChoice(label, input) {
    var copy = COPY[lang()] || COPY.ar;
    removeChoice();
    var box = document.createElement("div");
    box.id = FORM_ID;
    box.className = "kh-photo-choice";
    box.innerHTML = '<p class="kh-photo-choice-title">' + copy.title + '</p>' +
      '<div class="kh-photo-choice-row">' +
      '<img class="kh-photo-choice-preview" data-kh-react-preview alt="" width="64" height="64">' +
      '<div class="kh-photo-choice-options">' +
      '<label><input type="radio" name="kh-photo-mode" value="hidden" checked><span>' + copy.hidden + '</span></label>' +
      '<label><input type="radio" name="kh-photo-mode" value="upload"><span>' + copy.upload + '</span></label>' +
      '</div></div>' +
      '<div class="kh-photo-choice-upload" data-kh-react-upload hidden><input type="file" accept="image/*"><small>' + copy.note + '</small></div>';
    label.parentNode.insertBefore(box, label.nextSibling);
    var preview = box.querySelector("[data-kh-react-preview]");
    var upload = box.querySelector("[data-kh-react-upload]");
    var file = upload.querySelector('input[type="file"]');
    var mode = function () {
      var checked = box.querySelector('input[name="kh-photo-mode"]:checked');
      return checked ? checked.value : "hidden";
    };
    var showAvatar = function () { preview.src = avatarFor(categoryValue()); };
    var sync = function () {
      upload.hidden = mode() !== "upload";
      if (mode() === "hidden") {
        file.value = "";
        showAvatar();
      }
    };
    box.querySelectorAll('input[name="kh-photo-mode"]').forEach(function (radio) { radio.addEventListener("change", sync); });
    var select = document.querySelector('select[data-testid="select-worker-category"]');
    if (select) select.addEventListener("change", showAvatar);
    var name = document.querySelector('input[data-testid="input-worker-name"]');
    if (name) name.addEventListener("input", showAvatar);
    file.addEventListener("change", function () {
      var chosen = file.files && file.files[0];
      if (!chosen) return;
      readFile(chosen).then(function (dataUrl) { if (dataUrl) preview.src = dataUrl; }).catch(function (error) { alert(error.message); });
    });
    showAvatar();
    return box;
  }

  function attachSubmit(form, input, box) {
    if (!form || form.dataset.khPhotoSubmit === "1") return;
    form.dataset.khPhotoSubmit = "1";
    form.addEventListener("submit", function (event) {
      if (form.dataset.khPhotoHandled === "1") {
        form.dataset.khPhotoHandled = "";
        return;
      }
      event.preventDefault();
      var mode = box.querySelector('input[name="kh-photo-mode"]:checked');
      var file = box.querySelector('input[type="file"]');
      var chosen = file && file.files && file.files[0];
      var fallback = avatarFor(categoryValue());
      var finish = function (value) {
        setInputValue(input, value || fallback);
        form.dataset.khPhotoHandled = "1";
        window.setTimeout(function () { form.dataset.khPhotoHandled = ""; }, 1500);
        form.requestSubmit();
      };
      if (mode && mode.value === "upload" && chosen) {
        readFile(chosen).then(finish).catch(function (error) {
          alert(error.message);
          finish(fallback);
        });
      } else {
        finish(fallback);
      }
    }, true);
  }

  function inject() {
    if (location.pathname !== "/profile") {
      removeChoice();
      removeCustomerPanel();
      return;
    }
    injectCustomerPanel();
    var input = document.querySelector('input[data-testid="input-worker-photo"]');
    if (!input) { removeChoice(); return; }
    var label = input.closest("label");
    if (!label) return;
    label.style.display = "none";
    var box = document.getElementById(FORM_ID);
    if (box) {
      var preview = box.querySelector("[data-kh-react-preview]");
      if (preview && !box.querySelector('input[name="kh-photo-mode"]:checked')?.value) preview.src = avatarFor(categoryValue());
      return;
    }
    box = buildChoice(label, input);
    attachSubmit(input.closest("form"), input, box);
  }

  function readCustomer() {
    try {
      var user = JSON.parse(localStorage.getItem("khadamati.user") || "null");
      return user && String(user.role || "").toLowerCase() === "customer" ? user : null;
    } catch (_error) { return null; }
  }

  function removeCustomerPanel() {
    var old = document.getElementById("kh-customer-photo-panel");
    if (old) old.remove();
  }

  function injectCustomerPanel() {
    var user = readCustomer();
    if (!user) { removeCustomerPanel(); return; }
    if (document.getElementById("kh-customer-photo-panel")) return;
    var main = document.querySelector("main");
    if (!main) return;
    var copy = COPY[lang()] || COPY.ar;
    var panel = document.createElement("section");
    panel.id = "kh-customer-photo-panel";
    panel.className = "kh-customer-photo-panel";
    panel.innerHTML = '<img class="kh-customer-photo-img" alt="" width="54" height="54">' +
      '<div class="kh-customer-photo-copy"><strong>' + copy.title + '</strong><small>' + copy.note + '</small></div>' +
      '<div class="kh-customer-photo-actions"><button type="button" class="kh-customer-photo-btn" data-kh-customer-change>' + copy.choose + '</button>' +
      '<button type="button" class="kh-customer-photo-btn soft" data-kh-customer-hide>' + copy.hidden + '</button></div>' +
      '<input type="file" accept="image/*" data-kh-customer-file hidden>';
    main.prepend(panel);
    var image = panel.querySelector(".kh-customer-photo-img");
    var file = panel.querySelector("[data-kh-customer-file]");
    var save = function (photoUrl, photoHidden) {
      user.photoUrl = photoUrl;
      user.photoHidden = photoHidden;
      try { localStorage.setItem("khadamati.user", JSON.stringify(user)); } catch (_error) { /* storage unavailable */ }
      image.src = photoUrl || avatarFor("زبون");
    };
    save(user.photoUrl, user.photoHidden === true);
    panel.querySelector("[data-kh-customer-change]").addEventListener("click", function () { file.click(); });
    panel.querySelector("[data-kh-customer-hide]").addEventListener("click", function () { save(avatarFor("زبون"), true); });
    file.addEventListener("change", function () {
      var chosen = file.files && file.files[0];
      if (!chosen) return;
      readFile(chosen).then(function (dataUrl) { if (dataUrl) save(dataUrl, false); }).catch(function (error) { alert(error.message); });
    });
  }

  // Keep the worker returned by the React registration so the profile can
  // change or hide the photo later.
  if (window.fetch && !window.__khPhotoFetch) {
    window.__khPhotoFetch = true;
    var originalFetch = window.fetch;
    window.fetch = function (input, init) {
      var url = typeof input === "string" ? input : (input && input.url) || "";
      var method = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
      var promise = originalFetch.apply(this, arguments);
      if (method === "POST" && /\/api\/workers(\?|$)/.test(url)) {
        promise.then(function (response) {
          if (!response || !response.ok) return;
          response.clone().json().then(function (data) {
            if (!data || !data.id) return;
            try {
              localStorage.setItem("khadamati.proWorker.v1", JSON.stringify(data));
              if (data.ownerEmail) localStorage.setItem("khadamati.proEmail.v1", data.ownerEmail);
            } catch (_error) { /* storage unavailable */ }
            try { window.dispatchEvent(new CustomEvent("khadamati:workers-updated", { detail: { worker: data } })); } catch (_error) { /* older browsers */ }
          }).catch(function () {});
        }).catch(function () {});
      }
      return promise;
    };
  }

  var timer = 0;
  function schedule() {
    window.clearTimeout(timer);
    timer = window.setTimeout(inject, 180);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", schedule);
  else schedule();
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("popstate", schedule);
})();
