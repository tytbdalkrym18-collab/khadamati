/* Khadamati requests v32: private in-app chat, statuses and notifications. */
(function () {
  "use strict";
  var REQUEST_KEY = "khadamati.feature.requests.v1";
  var SEEN_KEY = "khadamati.requests.notify.seen.v1";
  var current = null;
  var pollTimer = 0;
  var ownerWatchTimer = 0;
  var lastOwnerKey = "";
  var lastShopToken = "";
  var lastShopId = "";

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }
  function read(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (_error) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_error) { /* ignore */ }
  }
  function statusLabel(status) {
    var key = String(status || "new");
    if (key === "accepted") return "تقبل";
    if (key === "on_the_way") return "راه جاي";
    if (key === "done" || key === "completed") return "كمل";
    if (key === "cancelled") return "تلغى";
    return "جديد";
  }
  function statusClass(status) {
    var key = String(status || "new");
    return key === "done" || key === "completed" ? "is-done" : key === "cancelled" ? "is-cancel" : key === "new" ? "is-new" : "is-progress";
  }
  function authHeaders(options) {
    var headers = { "content-type": "application/json" };
    if (options && options.token) headers["x-request-token"] = options.token;
    if (options && options.shopToken) headers["x-shop-token"] = options.shopToken;
    return headers;
  }
  function api(path, options) {
    var opts = options || {};
    return fetch(path, {
      method: opts.method || "GET",
      headers: authHeaders(opts),
      cache: "no-store",
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok) throw new Error((data && data.error) || ("http_" + response.status));
        return data;
      });
    });
  }
  function toast(message, kind) {
    var old = document.getElementById("kh-chat-toast");
    if (old) old.remove();
    var node = document.createElement("div");
    node.id = "kh-chat-toast";
    node.textContent = message;
    node.className = "kh-chat-toast " + (kind || "");
    document.body.appendChild(node);
    setTimeout(function () { node.remove(); }, 3600);
  }
  function notify(title, body) {
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(title, { body: body, icon: "/icon-192.png", tag: "khadamati-request" });
      }
    } catch (_error) { /* notification unavailable */ }
    toast(title + (body ? " — " + body : ""), "ok");
  }
  function askPermission() {
    if (!("Notification" in window)) { toast("الإشعارات غير مدعومة في هذا المتصفح.", "error"); return; }
    Notification.requestPermission().then(function (permission) {
      toast(permission === "granted" ? "تم تشغيل إشعارات الطلبات ✓" : "تقدر تشغلها من إعدادات المتصفح.", permission === "granted" ? "ok" : "error");
    }).catch(function () { toast("تعذر طلب إذن الإشعارات.", "error"); });
  }
  function ownerIdentity() {
    var email = "";
    try {
      var session = JSON.parse(localStorage.getItem("khadamati.localSession.v1") || "null");
      var user = JSON.parse(localStorage.getItem("khadamati.user") || "null");
      email = (session && session.email) || (user && user.email) || (user && user.worker && user.worker.ownerEmail) || "";
    } catch (_error) { /* ignore */ }
    var shop = read("khadamati.shop-session.v1", null);
    if (shop && shop.shopId && shop.token) return { type: "shop", shopId: shop.shopId, shopToken: shop.token };
    if (email) return { type: "worker", email: String(email).toLowerCase() };
    return null;
  }
  function getOwnerRequests(identity) {
    if (!identity) return Promise.resolve([]);
    if (identity.type === "shop") {
      return api("/api/requests?shopToken=" + encodeURIComponent(identity.shopToken), { shopToken: identity.shopToken }).then(function (data) { return data.requests || []; });
    }
    return api("/api/workers/owner?email=" + encodeURIComponent(identity.email)).then(function (data) {
      var key = data && (data.ownerKey || (data.worker && data.worker.ownerKey));
      if (!key) return [];
      lastOwnerKey = key;
      return api("/api/requests?ownerKey=" + encodeURIComponent(key)).then(function (result) { return result.requests || []; });
    });
  }
  function watchOwner() {
    var identity = ownerIdentity();
    if (!identity) return;
    getOwnerRequests(identity).then(function (list) {
      var seen = read(SEEN_KEY, {});
      if (!seen || typeof seen !== "object") seen = {};
      (list || []).forEach(function (request) {
        if (!request || !request.id) return;
        var old = seen[request.id];
        var signature = [request.status, request.updatedAt || "", request.lastMessageAt || "", request.unreadForOwner ? "1" : "0"].join("|");
        if (!old || old.signature !== signature) {
          seen[request.id] = { signature: signature, at: Date.now() };
          if (old && (request.status !== old.status || request.lastMessageAt !== old.lastMessageAt)) {
            notify("تحديث على طلب " + (request.profession || "خدمة"), request.customerName || statusLabel(request.status));
          } else if (!old && request.status === "new") {
            notify("طلب جديد وصل", (request.customerName || "زبون") + " · " + (request.profession || "خدمة"));
          }
        }
      });
      write(SEEN_KEY, seen);
    }).catch(function () { /* offline */ });
  }
  function watchCustomer() {
    var list = read(REQUEST_KEY, []);
    if (!Array.isArray(list)) return;
    list.forEach(function (item) {
      if (!item || !item.id) return;
      var path = item.token ? "/api/requests/" + encodeURIComponent(item.id) : "/api/features/request/" + encodeURIComponent(item.id);
      api(path, { token: item.token || "" }).then(function (data) {
        var request = data && data.request;
        if (!request) return;
        var seen = read(SEEN_KEY, {});
        var old = seen["customer:" + item.id];
        var signature = [request.status, request.updatedAt || "", request.lastMessageAt || ""].join("|");
        if (old && old.signature !== signature) {
          notify("تحديث طلبك", statusLabel(request.status));
        }
        seen["customer:" + item.id] = { signature: signature, at: Date.now() };
        write(SEEN_KEY, seen);
        item.status = request.status;
        item.reviewId = request.reviewId || item.reviewId || "";
      }).catch(function () { /* offline */ });
    });
  }
  function startWatchers() {
    if (ownerWatchTimer) clearInterval(ownerWatchTimer);
    ownerWatchTimer = setInterval(function () { watchOwner(); watchCustomer(); }, 12000);
    watchOwner();
    setTimeout(watchCustomer, 1800);
  }

  function overlayMarkup(state) {
    var request = state.request || {};
    var isOwner = Boolean(state.ownerKey || state.shopToken);
    var isCustomer = Boolean(state.token);
    var messages = state.messages || [];
    var rows = messages.map(function (message) {
      var mine = isCustomer ? message.senderType === "customer" : (message.senderType === "worker" || message.senderType === "shop");
      return '<div class="kh-chat-message ' + (mine ? "is-mine" : "is-theirs") + '"><div class="kh-chat-bubble">' + esc(message.text) + '</div><span>' + esc(message.senderType === "customer" ? "الزبون" : message.senderType === "admin" ? "الإدارة" : "المهني") + '</span></div>';
    }).join("");
    var statusButtons = "";
    if (isOwner) {
      statusButtons = '<div class="kh-chat-status-actions"><button type="button" data-kh-chat-status="accepted">تقبل</button><button type="button" data-kh-chat-status="on_the_way">راه جاي</button><button type="button" data-kh-chat-status="done">كمل</button><button type="button" data-kh-chat-status="cancelled">تلغى</button></div>';
    } else if (isCustomer && request.status !== "done" && request.status !== "cancelled") {
      statusButtons = '<div class="kh-chat-status-actions"><button type="button" data-kh-chat-status="cancelled">إلغاء الطلب</button></div>';
    }
    var review = "";
    if (isCustomer && (request.status === "done" || request.status === "completed") && !request.reviewId) {
      review = '<div class="kh-chat-review"><strong>قيّم الخدمة</strong><div class="kh-chat-stars">' + [1,2,3,4,5].map(function (star) { return '<button type="button" data-kh-chat-star="' + star + '">★</button>'; }).join("") + '</div><input data-kh-chat-review placeholder="كلمة قصيرة على الخدمة"><button type="button" data-kh-chat-submit-review>أرسل التقييم</button></div>';
    }
    return '<div class="kh-chat-overlay" data-kh-chat-overlay><section class="kh-chat-card" role="dialog" aria-modal="true" aria-label="دردشة الطلب"><header><div><h2>' + esc(state.title || request.profession || "دردشة الطلب") + '</h2><p>' + esc(request.customerName || "زبون") + ' · <span class="kh-chat-status ' + statusClass(request.status) + '">' + esc(statusLabel(request.status)) + '</span></p></div><button type="button" data-kh-chat-close aria-label="إغلاق">×</button></header>' +
      '<div class="kh-chat-body"><div class="kh-chat-request"><strong>' + esc(request.profession || "طلب خدمة") + '</strong><span>📍 ' + esc(request.wilaya || "الجزائر") + '</span>' + (request.order ? '<span>🛍️ ' + esc(request.order.productName || "") + ' · ' + Number(request.order.quantity || 1) + ' قطعة</span>' : '') + (request.problem ? '<p>' + esc(request.problem) + '</p>' : '') + '</div>' +
        '<div class="kh-chat-messages" data-kh-chat-messages>' + (rows || '<p class="kh-chat-empty">ما كايناش رسائل بعد. ابدأ الدردشة بلا ما تظهر أرقام الهاتف.</p>') + '</div>' +
        review + statusButtons +
      '</div><form class="kh-chat-compose" data-kh-chat-form><input data-kh-chat-input maxlength="1000" placeholder="اكتب رسالتك..." autocomplete="off"><button type="submit">إرسال</button></form></section></div>';
  }

  function render() {
    if (!current) return;
    var old = document.querySelector("[data-kh-chat-overlay]");
    if (old) old.remove();
    var holder = document.createElement("div");
    holder.innerHTML = overlayMarkup(current);
    document.body.appendChild(holder.firstElementChild);
  }
  function loadMessages() {
    if (!current) return Promise.resolve();
    return api("/api/requests/" + encodeURIComponent(current.requestId) + "/messages", current).then(function (data) {
      current.request = data.request || current.request;
      current.messages = data.messages || [];
      current.title = current.title || (current.request.profession || "دردشة الطلب");
      render();
    }).catch(function (error) {
      if (current) current.error = error.message;
      render();
    });
  }
  function open(options) {
    current = Object.assign({}, options || {});
    if (!current.requestId) return;
    loadMessages();
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(function () { if (current && document.querySelector("[data-kh-chat-overlay]")) loadMessages(); }, 5000);
  }
  function close() {
    current = null;
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = 0;
    var node = document.querySelector("[data-kh-chat-overlay]");
    if (node) node.remove();
  }
  function send(text) {
    if (!current || !text.trim()) return;
    api("/api/requests/" + encodeURIComponent(current.requestId) + "/messages", Object.assign({}, current, { method: "POST", body: { text: text.trim() } })).then(function (data) {
      current.request = data.request || current.request;
      loadMessages();
    }).catch(function () { toast("تعذر إرسال الرسالة. عاود.", "error"); });
  }
  function setStatus(status) {
    if (!current) return;
    api("/api/requests/" + encodeURIComponent(current.requestId) + "/status", Object.assign({}, current, { method: "POST", body: { status: status } })).then(function (data) {
      current.request = data.request || current.request;
      toast("تحدّثت الحالة: " + statusLabel(status), "ok");
      loadMessages();
    }).catch(function () { toast("تعذر تحديث الحالة.", "error"); });
  }
  function submitReview() {
    if (!current || !current.request) return;
    var card = document.querySelector("[data-kh-chat-overlay]");
    var selected = card && card.querySelector("[data-kh-chat-star].is-selected");
    var rating = Number(selected && selected.getAttribute("data-kh-chat-star") || 5);
    var input = card && card.querySelector("[data-kh-chat-review]");
    var text = String(input && input.value || "").trim();
    if (text.length < 3) { toast("اكتب كلمة قصيرة على الخدمة.", "error"); return; }
    var target = (current.request.matched || [])[0] || {};
    var isOrder = current.request.kind === "order";
    api("/api/reviews", { method: "POST", body: { targetType: isOrder ? "shop" : "worker", targetId: String(target.id || ""), requestType: isOrder ? "order" : "voice", requestId: current.requestId, rating: rating, text: text, customerName: "زبون" } })
      .then(function (data) { current.request.reviewId = data.review && data.review.id || "submitted"; toast("شكراً، تقييمك وصل.", "ok"); loadMessages(); })
      .catch(function () { toast("تعذر إرسال التقييم.", "error"); });
  }

  document.addEventListener("click", function (event) {
    var closeButton = event.target.closest("[data-kh-chat-close]");
    if (closeButton) { close(); return; }
    var overlay = event.target.closest("[data-kh-chat-overlay]");
    if (overlay && event.target === overlay) { close(); return; }
    var statusButton = event.target.closest("[data-kh-chat-status]");
    if (statusButton) { setStatus(statusButton.getAttribute("data-kh-chat-status")); return; }
    var star = event.target.closest("[data-kh-chat-star]");
    if (star) {
      var wrap = star.parentElement;
      if (wrap) Array.from(wrap.querySelectorAll("[data-kh-chat-star]")).forEach(function (button) { button.classList.toggle("is-selected", Number(button.getAttribute("data-kh-chat-star")) <= Number(star.getAttribute("data-kh-chat-star"))); });
      return;
    }
    if (event.target.closest("[data-kh-chat-submit-review]")) { submitReview(); return; }
    var notifyButton = event.target.closest("[data-kh-notify]");
    if (notifyButton) { askPermission(); return; }
  });
  document.addEventListener("submit", function (event) {
    var form = event.target.closest("[data-kh-chat-form]");
    if (!form) return;
    event.preventDefault();
    var input = form.querySelector("[data-kh-chat-input]");
    var text = String(input && input.value || "").trim();
    if (input) input.value = "";
    send(text);
  });

  window.KhChat = { open: open, close: close, askPermission: askPermission, watch: watchOwner, statusLabel: statusLabel };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startWatchers);
  else startWatchers();
})();
