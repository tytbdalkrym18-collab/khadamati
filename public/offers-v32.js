/* Khadamati offers v32: Today's offers, public rail and owner publishing. */
(function () {
  "use strict";
  var WILAYAS = ["أدرار","الشلف","الأغواط","أم البواقي","باتنة","بجاية","بسكرة","بشار","البليدة","البويرة","تمنراست","تبسة","تلمسان","تيارت","تيزي وزو","الجزائر","الجلفة","جيجل","سطيف","سعيدة","سكيكدة","سيدي بلعباس","عنابة","قالمة","قسنطينة","المدية","مستغانم","المسيلة","معسكر","ورقلة","وهران","البيض","إليزي","برج بوعريريج","بومرداس","الطارف","تندوف","تيسمسيلت","الوادي","خنشلة","سوق أهراس","تيبازة","ميلة","عين الدفلى","النعامة","عين تموشنت","غرداية","غليزان","تيميمون","برج باجي مختار","أولاد جلال","بني عباس","عين صالح","عين قزام","تقرت","جانت","المغير","المنيعة"];
  var state = { offers: [], loadedAt: 0, owner: null, busy: false, notice: "" };
  function esc(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]; }); }
  function read(key, fallback) { try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (_error) { return fallback; } }
  function api(path, options) { var opts = options || {}; return fetch(path, { method: opts.method || "GET", headers: Object.assign({ "content-type": "application/json" }, opts.headers || {}), body: opts.body ? JSON.stringify(opts.body) : undefined, cache: "no-store" }).then(function (res) { return res.json().then(function (data) { if (!res.ok) throw new Error((data && data.error) || ("http_" + res.status)); return data; }); }); }
  function money(value) { return Number(value || 0).toLocaleString("en-US") + " دج"; }
  function active(offer) { var end = Date.parse(offer && offer.endsAt || ""); return !Number.isFinite(end) || end >= Date.now(); }
  function endLabel(value) { var date = new Date(value); if (!Number.isFinite(date.getTime())) return ""; try { return new Intl.DateTimeFormat("ar-DZ", { day: "2-digit", month: "short" }).format(date); } catch (_error) { return String(value).slice(0, 10); } }
  function toast(message, error) { var old = document.getElementById("kh-offer-toast"); if (old) old.remove(); var node = document.createElement("div"); node.id = "kh-offer-toast"; node.className = "kh-offer-toast" + (error ? " is-error" : ""); node.textContent = message; document.body.appendChild(node); setTimeout(function () { node.remove(); }, 3400); }
  function offerCard(offer) {
    var href = offer.ownerType === "shop" ? "/shop/" + encodeURIComponent(offer.ownerId) : "/worker/" + encodeURIComponent(offer.ownerId);
    return '<article class="kh-offer-card"><a href="' + esc(href) + '" class="kh-offer-card-link"><div class="kh-offer-media">' + (offer.photo ? '<img src="' + esc(offer.photo) + '" alt="' + esc(offer.ownerName) + '" loading="lazy">' : '<span class="kh-offer-fallback" aria-hidden="true">' + esc(String(offer.ownerName || 'خ').trim().charAt(0) || 'خ') + '</span>') + '<span class="kh-offer-badge">عرض اليوم</span></div><div class="kh-offer-body"><strong>' + esc(offer.ownerName || "مهني") + '</strong><small>' + esc(offer.profession || offer.category || "خدمة") + ' · 📍 ' + esc(offer.wilaya || "الجزائر") + '</small><div class="kh-offer-prices"><b>' + esc(money(offer.newPrice)) + '</b>' + (Number(offer.oldPrice || 0) > Number(offer.newPrice || 0) ? '<del>' + esc(money(offer.oldPrice)) + '</del>' : '') + '</div><span class="kh-offer-end">ينتهي ' + esc(endLabel(offer.endsAt)) + '</span></div></a></article>';
  }
  function publicMarkup() {
    var list = state.offers.filter(active);
    return '<section class="kh-today-offers" id="kh-today-offers" aria-label="عروض اليوم"><div class="kh-offer-head"><div><p>فرص اليوم</p><h2>عروض اليوم</h2></div><div class="kh-offer-head-actions"><button type="button" class="kh-bg-open" data-kh-bg-open>🎨 تغيير الخلفية</button><span>' + list.length + ' عرض</span></div></div>' + (list.length ? '<div class="kh-offer-rail">' + list.map(offerCard).join("") + '</div>' : '<div class="kh-offer-empty">ما كايناش عروض اليوم. الحرفيون والحوانيت يقدرو يزيدو عرض من حسابهم.</div>') + '</section>';
  }
  function placeOffers(main, section) {
    if (!main || !section) return;
    var ask = document.getElementById("khadamati-ask");
    if (window.innerHeight < 780 && ask && ask.parentElement === main) {
      if (ask.nextElementSibling !== section) ask.insertAdjacentElement("afterend", section);
      return;
    }
    if (main.firstElementChild !== section) main.insertBefore(section, main.firstChild);
  }

  function isOffersPage() { return location.pathname === "/offers"; }
  function mountPublic() {
    if (location.pathname !== "/" && !isOffersPage()) { var old = document.getElementById("kh-today-offers"); if (old) old.remove(); return; }
    var main = document.querySelector("main"); if (!main) return;
    var section = document.getElementById("kh-today-offers");
    if (!section) {
      var holder = document.createElement("div"); holder.innerHTML = publicMarkup(); section = holder.firstElementChild;
      placeOffers(main, section);
    } else {
      placeOffers(main, section);
      var holder2 = document.createElement("div"); holder2.innerHTML = publicMarkup();
      var fresh = holder2.firstElementChild;
      if (section.outerHTML !== fresh.outerHTML) section.innerHTML = fresh.innerHTML;
    }
    if (isOffersPage()) {
      section.classList.add("kh-offers-page");
      Array.from(main.children).forEach(function (node) {
        if (node === section || node.id === "kh-today-offers") return;
        var text = String(node.innerText || "");
        if (text.indexOf("يمكنك العودة إلى دليل الخدمات") !== -1 || text.indexOf("الصفحة غير موجودة") !== -1) node.hidden = true;
      });
      if (main.firstElementChild !== section) main.insertBefore(section, main.firstElementChild);
    }
    section.hidden = !state.offers.filter(active).length && !isOffersPage();
    if (window.KhShare) document.querySelectorAll("#kh-today-offers [data-share-root]").forEach(function (root) { window.KhShare.setup(root); });
  }
  function loadPublic(force) {
    if (!force && state.offers.length && Date.now() - state.loadedAt < 12000) { mountPublic(); return Promise.resolve(state.offers); }
    return api("/api/offers").then(function (data) { state.offers = (data.offers || []).filter(active); state.loadedAt = Date.now(); mountPublic(); return state.offers; }).catch(function () { mountPublic(); return state.offers; });
  }
  function ownerEmail() { try { var s = JSON.parse(localStorage.getItem("khadamati.localSession.v1") || "null"); var u = JSON.parse(localStorage.getItem("khadamati.user") || "null"); return String((s && s.email) || (u && u.email) || (u && u.worker && u.worker.ownerEmail) || "").toLowerCase(); } catch (_error) { return ""; } }
  function ownerMarkup() {
    if (!state.owner) return "";
    var o = state.owner;
    var list = o.offers || [];
    return '<section class="kh-offers-manager" id="kh-offers-manager"><div class="kh-offer-manager-head"><div><p>ظهور في أعلى الرئيسية</p><h2>عروض اليوم</h2></div><span class="kh-offer-owner-pill">' + esc(o.type === "shop" ? "حانوت" : "مهني") + '</span></div><p class="kh-offer-manager-note">زيد عرض بصورة، سعر قديم وجديد، الولاية وتاريخ النهاية. العروض المنتهية تختفي وحدها.</p><form class="kh-offer-form" data-kh-offer-form><div class="kh-offer-form-grid"><label><span>صورة العرض (اختياري)</span><input type="file" accept="image/*" data-kh-offer-photo></label><label><span>الولاية</span><select name="wilaya">' + WILAYAS.map(function (w) { return '<option value="' + esc(w) + '"' + (w === (o.wilaya || "") ? " selected" : "") + '>' + esc(w) + '</option>'; }).join("") + '</select></label><label><span>السعر القديم (دج)</span><input name="oldPrice" type="number" min="0" step="1" inputmode="numeric" placeholder="3000"></label><label><span>السعر الجديد (دج)</span><input name="newPrice" type="number" min="1" step="1" inputmode="numeric" placeholder="2200" required></label><label><span>ينتهي في</span><input name="endDate" type="date" required></label></div><label><span>وصف قصير (اختياري)</span><input name="description" maxlength="400" placeholder="مثال: تصليح سباكة مع ضمان أسبوع"></label><div class="kh-offer-form-actions"><button type="submit">نشر العرض</button><span data-kh-offer-status></span></div></form><div class="kh-offer-owner-list">' + (list.length ? list.map(function (offer) { return '<div class="kh-offer-owner-row"><strong>' + esc(money(offer.newPrice)) + '</strong><span>' + esc(offer.description || offer.profession || "عرض") + ' · ينتهي ' + esc(endLabel(offer.endsAt)) + '</span><button type="button" data-kh-offer-delete="' + esc(offer.id) + '">حذف</button></div>'; }).join("") : '<p class="kh-offer-manager-empty">ما عندكش عروض حالياً.</p>') + '</div></section>';
  }
  function mountOwner() {
    if (location.pathname !== "/profile" && location.pathname !== "/my-shop") { var old = document.getElementById("kh-offers-manager"); if (old) old.remove(); state.owner = null; return; }
    if (!state.owner) { loadOwner(); return; }
    var main = document.querySelector("main"); if (!main) return;
    var section = document.getElementById("kh-offers-manager");
    if (!section) { var holder = document.createElement("div"); holder.innerHTML = ownerMarkup(); var anchor = document.getElementById("kh-f-owner") || document.getElementById("kh-pro-dashboard"); if (anchor && anchor.parentElement) anchor.insertAdjacentElement("afterend", holder.firstElementChild); else main.insertBefore(holder.firstElementChild, main.firstChild); }
    else { var holder2 = document.createElement("div"); holder2.innerHTML = ownerMarkup(); section.replaceWith(holder2.firstElementChild); }
  }
  function loadOwner() {
    if (location.pathname === "/my-shop") {
      var session = read("khadamati.shop-session.v1", null);
      if (!session || !session.shopId || !session.token) return;
      api("/api/shops/" + encodeURIComponent(session.shopId)).then(function (data) {
        var shop = data && data.shop; if (!shop) return;
        return api("/api/offers?mine=1", { headers: { "x-shop-token": session.token } }).then(function (offers) {
          state.owner = { type: "shop", shopId: shop.id, shopToken: session.token, name: shop.name, wilaya: shop.wilaya, offers: offers.offers || [] }; mountOwner();
        });
      }).catch(function () {});
      return;
    }
    var email = ownerEmail(); if (!email) return;
    api("/api/workers/owner?email=" + encodeURIComponent(email)).then(function (data) {
      if (!data || !data.worker) return;
      var key = data.ownerKey || data.worker.ownerKey || "";
      return api("/api/offers?mine=1&ownerKey=" + encodeURIComponent(key)).then(function (offers) {
        state.owner = { type: "worker", ownerKey: key, ownerId: data.worker.id, name: data.worker.name, wilaya: data.worker.city, offers: offers.offers || [] }; mountOwner();
      });
    }).catch(function () {});
  }
  function photoFromFile(file) {
    return new Promise(function (resolve) {
      if (!file) return resolve("");
      var reader = new FileReader();
      reader.onload = function () { var img = new Image(); img.onload = function () { var max = 900, scale = Math.min(1, max / Math.max(img.width, img.height)); var canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(img.width * scale)); canvas.height = Math.max(1, Math.round(img.height * scale)); canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height); resolve(canvas.toDataURL("image/jpeg", 0.74)); }; img.onerror = function () { resolve(""); }; img.src = String(reader.result || ""); };
      reader.onerror = function () { resolve(""); }; reader.readAsDataURL(file);
    });
  }
  async function submitOffer(form) {
    if (!state.owner || state.busy) return;
    state.busy = true;
    var status = form.querySelector("[data-kh-offer-status]"); if (status) status.textContent = "راني ننشر...";
    var file = form.querySelector("[data-kh-offer-photo]");
    var data = Object.fromEntries(new FormData(form).entries());
    var photo = "";
    try { photo = file && file.files && file.files[0] ? await photoFromFile(file.files[0]) : ""; } catch (_error) { photo = ""; }
    var body = { ownerType: state.owner.type === "shop" ? "shop" : "worker", ownerId: state.owner.type === "shop" ? state.owner.shopId : state.owner.ownerId, ownerKey: state.owner.ownerKey || "", shopToken: state.owner.shopToken || "", photo: photo, oldPrice: Number(data.oldPrice || 0), newPrice: Number(data.newPrice || 0), wilaya: data.wilaya || state.owner.wilaya || "", description: data.description || "", endsAt: data.endDate || "" };
    api("/api/offers", { method: "POST", body: body }).then(function () {
      state.busy = false; if (status) status.textContent = "تنشر العرض ✓"; toast("تنشر عرضك في عروض اليوم.", false); state.owner = null; loadOwner(); loadPublic(true);
    }).catch(function (error) {
      state.busy = false; if (status) status.textContent = "تعذر النشر."; toast(error.message === "offer_end_in_past" ? "اختار تاريخ نهاية بعد اليوم." : "تعذر نشر العرض.", true);
    });
  }
  function deleteOffer(id) {
    if (!state.owner) return;
    api("/api/offers/" + encodeURIComponent(id), { method: "DELETE", body: { ownerKey: state.owner.ownerKey || "", shopToken: state.owner.shopToken || "" }, headers: state.owner.shopToken ? { "x-shop-token": state.owner.shopToken } : {} }).then(function () { toast("تحذف العرض.", false); state.owner = null; loadOwner(); loadPublic(true); }).catch(function () { toast("تعذر حذف العرض.", true); });
  }
  function init() {
    loadPublic();
    loadOwner();
    document.addEventListener("submit", function (event) { var form = event.target.closest("[data-kh-offer-form]"); if (form) { event.preventDefault(); submitOffer(form); } });
    document.addEventListener("click", function (event) { var button = event.target.closest("[data-kh-offer-delete]"); if (button) deleteOffer(button.getAttribute("data-kh-offer-delete")); });
    setInterval(function () { loadPublic(); loadOwner(); }, 30000);
    var placeQueued = false;
    function schedulePlace() {
      if (placeQueued) return;
      placeQueued = true;
      requestAnimationFrame(function () {
        placeQueued = false;
        if (location.pathname !== "/" && !isOffersPage()) return;
        var main = document.querySelector("main");
        var section = document.getElementById("kh-today-offers");
        if (main && section) {
          if (isOffersPage()) {
            Array.from(main.children).forEach(function (node) {
              if (node === section) return;
              var text = String(node.innerText || "");
              if (text.indexOf("يمكنك العودة إلى دليل الخدمات") !== -1 || text.indexOf("الصفحة غير موجودة") !== -1) node.hidden = true;
            });
            if (main.firstElementChild !== section) main.insertBefore(section, main.firstElementChild);
          } else placeOffers(main, section);
        }
      });
    }
    setInterval(schedulePlace, 1200);
    try { new MutationObserver(schedulePlace).observe(document.body, { childList: true, subtree: true }); } catch (_error) { /* ignore */ }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
