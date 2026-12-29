/* Khadamati share kit: native share, WhatsApp, Facebook, copy and built-in QR. */
(function () {
  "use strict";

  var PRODUCTION = "https://khadamati-one-pro.vercel.app";
  var qrLoading = false;
  var qrQueue = [];

  function siteBase() {
    var host = String(location.hostname || "");
    if (/khadamati-one-pro\.vercel\.app$/i.test(host) || /khadamati-for\.netlify\.app$/i.test(host)) return location.origin;
    return PRODUCTION;
  }

  function short(value, max) {
    var text = String(value == null ? "" : value).replace(/\s+/g, " ").trim();
    return text.length > max ? text.slice(0, Math.max(0, max - 1)).trim() + "…" : text;
  }

  function b64url(text) {
    var bytes = new TextEncoder().encode(text);
    var binary = "";
    bytes.forEach(function (byte) { binary += String.fromCharCode(byte); });
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function profilePayload(type, data) {
    if (!data || !data.id) return "";
    var isWorker = type !== "shop";
    var compact = isWorker
      ? {
          v: 1, id: String(data.id), n: short(data.name || "حرفي على خدماتي", 90),
          t: short(data.profession || data.category || "خدمات مهنية", 70),
          c: short(data.city || "الجزائر", 70),
          cc: String(data.countryCode || "DZ").toUpperCase().slice(0, 2),
          p: Number(data.priceDzd || 0), r: Number(data.rating || 5), vc: Number(data.reviewCount || 0),
          x: short(data.description || "", 180),
          i: /^\/(?!\/)/.test(String(data.photoUrl || "")) ? String(data.photoUrl).slice(0, 180) : ""
        }
      : {
          v: 1, id: String(data.id), n: short(data.name || "حانوت على خدماتي", 90),
          c: short(data.wilaya || data.city || "الجزائر", 70),
          cc: String(data.countryCode || "DZ").toUpperCase().slice(0, 2),
          pc: Number(data.productCount || 0), x: short(data.description || "", 180),
          i: /^\/(?!\/)/.test(String(data.logo || data.photoUrl || "")) ? String(data.logo || data.photoUrl).slice(0, 180) : ""
        };
    try { return b64url(JSON.stringify(compact)); } catch (_error) { return ""; }
  }

  function urlFor(type, id, data) {
    var prefix = type === "shop" ? "shop" : "worker";
    var base = siteBase() + "/" + prefix + "/" + encodeURIComponent(String(id));
    var payload = data ? profilePayload(type, data) : "";
    return payload ? base + "?d=" + payload : base;
  }

  function loadQr(done) {
    if (window.qrcode) { done(); return; }
    qrQueue.push(done);
    if (qrLoading) return;
    qrLoading = true;
    var script = document.createElement("script");
    script.src = "/vendor/qrcode.js?v=20261230pro52";
    script.async = true;
    script.onload = function () {
      qrLoading = false;
      var queue = qrQueue.slice();
      qrQueue.length = 0;
      queue.forEach(function (fn) { try { fn(); } catch (_error) {} });
    };
    script.onerror = function () {
      qrLoading = false;
      qrQueue.length = 0;
    };
    document.head.appendChild(script);
  }

  function showStatus(root, message) {
    var el = root.querySelector("[data-share-status]");
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    window.clearTimeout(root.__khStatusTimer);
    root.__khStatusTimer = window.setTimeout(function () { el.hidden = true; }, 3500);
  }

  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
      return;
    }
    fallbackCopy(text, done);
  }

  function fallbackCopy(text, done) {
    try {
      var input = document.createElement("textarea");
      input.value = text;
      input.setAttribute("readonly", "readonly");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(input);
      if (ok) done();
      else window.prompt("انسخ الرابط:", text);
    } catch (_error) {
      try { window.prompt("انسخ الرابط:", text); } catch (_ignored) {}
    }
  }

  function drawQr(box, url, title) {
    if (!box || !url) return;
    box.classList.add("is-loading");
    loadQr(function () {
      try {
        var qr = window.qrcode(0, "M");
        qr.addData(url);
        qr.make();
        box.innerHTML = qr.createSvgTag({
          cellSize: 6,
          margin: 2,
          scalable: true,
          alt: { text: "QR " + (title || "Khadamati") + " — " + url },
          title: { text: "امسح الرمز لفتح الملف" }
        });
        box.classList.remove("is-loading");
        box.classList.add("is-ready");
      } catch (_error) {
        box.classList.remove("is-loading");
        box.innerHTML = '<span class="kh-share-qr-fallback">QR</span>';
      }
    });
  }

  function downloadQr(box, title) {
    if (!box) return false;
    var svg = box.querySelector("svg");
    if (!svg) return false;
    try {
      var clone = svg.cloneNode(true);
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      var source = new XMLSerializer().serializeToString(clone);
      var blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var image = new Image();
      image.onload = function () {
        try {
          var size = 1024;
          var canvas = document.createElement("canvas");
          canvas.width = size; canvas.height = size;
          var context = canvas.getContext("2d");
          context.fillStyle = "#ffffff"; context.fillRect(0, 0, size, size);
          context.drawImage(image, 0, 0, size, size);
          canvas.toBlob(function (png) {
            if (!png) return;
            var link = document.createElement("a");
            link.href = URL.createObjectURL(png);
            link.download = "khadamati-qr-" + String(title || "profile").replace(/[^\w\u0600-\u06FF-]+/g, "-").slice(0, 40) + ".png";
            document.body.appendChild(link); link.click(); link.remove();
            setTimeout(function () { URL.revokeObjectURL(link.href); URL.revokeObjectURL(url); }, 1500);
          }, "image/png");
        } catch (_error) { URL.revokeObjectURL(url); }
      };
      image.src = url;
      return true;
    } catch (_error) { return false; }
  }

  function setup(root) {
    if (!root || root.dataset.shareReady === "1") return;
    root.dataset.shareReady = "1";
    var url = root.dataset.shareUrl || location.href;
    var title = root.dataset.shareTitle || document.title || "خدماتي";
    var text = root.dataset.shareText || title;
    var waText = text + "\n" + url;

    root.querySelectorAll('[data-share-platform="whatsapp"]').forEach(function (link) {
      link.href = "https://wa.me/?text=" + encodeURIComponent(waText);
    });
    root.querySelectorAll('[data-share-platform="facebook"]').forEach(function (link) {
      link.href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url);
    });
    var input = root.querySelector("[data-share-url-input]");
    if (input) {
      var display = input.dataset.shareDisplay || url;
      if ("value" in input) input.value = display;
      else input.textContent = display;
    }

    var copy = root.querySelector("[data-share-copy]");
    if (copy) copy.addEventListener("click", function () {
      copyText(url, function () { showStatus(root, "تم نسخ رابط الملف ✓"); });
    });

    var native = root.querySelector("[data-share-native]");
    if (native) native.addEventListener("click", function () {
      if (navigator.share) {
        navigator.share({ title: title, text: text, url: url }).catch(function () {});
      } else {
        copyText(url, function () { showStatus(root, "تم نسخ الرابط — الصقه في أي تطبيق"); });
      }
    });

    var qrBox = root.querySelector("[data-share-qr]");
    if (qrBox) drawQr(qrBox, url, title);
    var download = root.querySelector("[data-share-download]");
    if (download) download.addEventListener("click", function () {
      if (!downloadQr(qrBox, title)) showStatus(root, "انتظر حتى يظهر رمز QR ثم عاود.");
      else showStatus(root, "يتحمّل رمز QR بصيغة PNG ✓");
    });
  }

  window.KhShare = { setup: setup, urlFor: urlFor, drawQr: drawQr, downloadQr: downloadQr, siteBase: siteBase, profilePayload: profilePayload };

  function boot() {
    document.querySelectorAll("[data-share-root]").forEach(setup);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
