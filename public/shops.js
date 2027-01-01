/* Khadamati Shops / الحوانيت — customer shop windows + seller حانوتي dashboard. */
(function () {
  "use strict";

  const CATEGORIES = ["أثاث", "إلكترونيات", "أدوات منزلية", "هواتف وإكسسوارات", "ملابس", "أحذية", "مطبخ", "سيارات", "مواد غذائية", "جمال وعناية", "أخرى"];
  const WILAYAS = ["أدرار","الشلف","الأغواط","أم البواقي","باتنة","بجاية","بسكرة","بشار","البليدة","البويرة","تمنراست","تبسة","تلمسان","تيارت","تيزي وزو","الجزائر","الجلفة","جيجل","سطيف","سعيدة","سكيكدة","سيدي بلعباس","عنابة","قالمة","قسنطينة","المدية","مستغانم","المسيلة","معسكر","ورقلة","وهران","البيض","إليزي","برج بوعريريج","بومرداس","الطارف","تندوف","تيسمسيلت","الوادي","خنشلة","سوق أهراس","تيبازة","ميلة","عين الدفلى","النعامة","عين تموشنت","غرداية","غليزان","تيميمون","برج باجي مختار","أولاد جلال","بني عباس","عين صالح","عين قزام","تقرت","جانت","المغير","المنيعة"];
  const KEYS = {
    shops: "khadamati.shops.v1",
    products: "khadamati.shop-products.v1",
    orders: "khadamati.shop-orders.v1",
    session: "khadamati.shop-session.v1",
    seed: "khadamati.shops.seeded.v1",
    customer: "khadamati.shop-customer.v1",
    cart: "khadamati.shop-cart.v1",
    favorites: "khadamati.shop-favorites.v1"
  };
  let feeStatus = { smallFeeEnabled: false, smallFeeDzd: 100, paymentMethod: "BaridiMob / CCP" };
  fetch("/api/growth/fee").then(function (r) { return r.json(); }).then(function (data) {
    if (data) feeStatus = Object.assign(feeStatus, data);
  }).catch(function () {});
  const state = {
    routeKey: "",
    search: "",
    shopSearch: "",
    category: "",
    sellerView: "dashboard",
    editingProduct: "",
    productImage: "",
    logoDraft: "",
    beforeDraft: [],
    afterDraft: [],
    productImages: [],
    bgOpen: false,
    orderOpen: false,
    orderSuccess: null,
    cartSuccess: null,
    confirm: null,
    needsRender: false,
    toastTimer: 0
  };

  const HOME_COPY = {
    ar: { eyebrow: "سوق خدماتي", title: "الحوانيت", sub: "تسوّق من حوانيت الجزائر أو افتح حانوتك وبيع سلعتك.", browse: "تصفح الحوانيت", seller: "حانوتي", note: "طلبك يوصل مباشرة للتاجر — اتفق معاه على التفاصيل." },
    fr: { eyebrow: "Marché Khadamati", title: "Boutiques", sub: "Achetez dans les boutiques algériennes ou ouvrez la vôtre.", browse: "Voir les boutiques", seller: "Ma boutique", note: "Votre commande arrive directement au vendeur." },
    en: { eyebrow: "Khadamati market", title: "Shops", sub: "Shop from Algerian stores or open your own shop and sell.", browse: "Browse shops", seller: "My shop", note: "Your order goes directly to the seller." }
  };

  const DEMO_SHOPS = [];
  const DEMO_PRODUCTS = [];

  function read(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (_e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (_e) { return false; }
  }
  function ensureDemo() {
    // Remove only the old built-in demo shops/products; keep real user data.
    const shops = read(KEYS.shops, []);
    if (Array.isArray(shops)) {
      const cleaned = shops.filter((shop) => !shop?.demo && !String(shop?.id || "").startsWith("demo-"));
      if (cleaned.length !== shops.length) write(KEYS.shops, cleaned);
    }
    const products = read(KEYS.products, []);
    if (Array.isArray(products)) {
      const cleaned = products.filter((product) => !String(product?.id || "").startsWith("demo-") && !String(product?.shopId || "").startsWith("demo-"));
      if (cleaned.length !== products.length) write(KEYS.products, cleaned);
    }
    write(KEYS.seed, true);
  }
  function getShops() {
    ensureDemo();
    const list = read(KEYS.shops, []);
    return Array.isArray(list)
      ? list.slice().sort(function (a, b) { return (Date.parse(b && b.createdAt || "") || 0) - (Date.parse(a && a.createdAt || "") || 0); })
      : [];
  }
  function getProducts() { ensureDemo(); const list = read(KEYS.products, []); return Array.isArray(list) ? list : []; }
  function favoriteProducts() {
    const list = read(KEYS.favorites, []);
    return new Set(Array.isArray(list) ? list.map(String) : []);
  }
  function isFavorite(id) { return favoriteProducts().has(String(id || "")); }
  function toggleFavorite(id) {
    const key = String(id || "");
    if (!key) return false;
    const list = favoriteProducts();
    if (list.has(key)) list.delete(key); else list.add(key);
    write(KEYS.favorites, Array.from(list));
    return list.has(key);
  }
  function shopPhoto(shop) {
    return (shop && (shop.photo || shop.logo)) || "/backgrounds/shops.webp";
  }
  function shopCategory(shop) {
    if (shop && shop.category) return shop.category;
    const first = shop ? productsFor(shop.id)[0] : null;
    return first ? first.category : "حانوت";
  }
  function shopRating(shop) {
    const value = Number(shop && shop.rating);
    return Number.isFinite(value) && value > 0 ? Math.min(5, value) : 5;
  }
  function productImages(product) {
    const list = Array.isArray(product && product.images) ? product.images.filter(Boolean) : [];
    if (product && product.image && !list.includes(product.image)) list.unshift(product.image);
    return list;
  }
  function productPhoto(product) { return productImages(product)[0] || ""; }
  function getOrders() { const list = read(KEYS.orders, []); return Array.isArray(list) ? list : []; }
  function getCart() { const list = read(KEYS.cart, []); return Array.isArray(list) ? list.filter(function (item) { return item && item.id && Number(item.quantity) > 0; }) : []; }
  function saveCart(list) { write(KEYS.cart, Array.isArray(list) ? list : []); }
  function orderPaymentFields() {
    return { paymentRequired: false, paymentStatus: "not_required", customerVisible: true, feeDzd: 0, paymentMethod: feeStatus.paymentMethod || "BaridiMob / CCP" };
  }
  function syncSellerOrders(shop) {
    const session = getSession();
    if (!session || session.shopId !== shop.id || state.syncingOrders) return;
    state.syncingOrders = true;
    api("/api/shops/" + encodeURIComponent(shop.id) + "/orders", { headers: { "X-Shop-Token": session.token } }).then(function (data) {
      const remote = data && Array.isArray(data.orders) ? data.orders : [];
      if (!remote.length) return;
      const current = getOrders();
      let changed = false;
      remote.forEach(function (order) {
        const index = current.findIndex(function (item) { return String(item.id) === String(order.id); });
        if (index >= 0) {
          if (order.customerVisible !== current[index].customerVisible || order.paymentStatus !== current[index].paymentStatus) { current[index] = Object.assign({}, current[index], order); changed = true; }
        } else { current.unshift(order); changed = true; }
      });
      if (changed) { saveOrders(current); requestRender(); }
    }).catch(function () {}).then(function () { state.syncingOrders = false; });
  }
  function cartCount() { return getCart().reduce(function (sum, item) { return sum + Number(item.quantity || 0); }, 0); }
  function addToCart(product) {
    const cart = getCart();
    const found = cart.find(function (item) { return item.id === product.id; });
    if (found) found.quantity = Math.min(Number(product.quantity || 99), Number(found.quantity || 1) + 1);
    else cart.unshift({ id: product.id, quantity: 1 });
    saveCart(cart);
    toast("تزادت للسلة 🛒", "ok");
    requestRender();
  }
  function saveShops(list) { write(KEYS.shops, list); }
  function saveProducts(list) { write(KEYS.products, list); }
  function saveOrders(list) { write(KEYS.orders, list); }
  function findShop(id) { return getShops().find((s) => s.id === String(id || "")) || null; }
  function findProduct(id) { return getProducts().find((p) => p.id === String(id || "")) || null; }
  function productsFor(shopId) { return getProducts().filter((p) => p.shopId === shopId); }
  function getSession() { const s = read(KEYS.session, null); return s && s.shopId && s.token ? s : null; }
  function setSession(session) { write(KEYS.session, session); }
  function clearSession() { try { localStorage.removeItem(KEYS.session); } catch (_e) {} }
  function newId(prefix) { return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7); }
  function newToken() {
    try {
      const bytes = new Uint8Array(24);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    } catch (_e) { return newId("token"); }
  }
  function hashToken(token) {
    let h = 2166136261;
    for (let i = 0; i < token.length; i += 1) { h ^= token.charCodeAt(i); h = Math.imul(h, 16777619); }
    return "h" + (h >>> 0).toString(16);
  }
  function isOwner(shop) {
    const session = getSession();
    return !!(shop && session && session.shopId === shop.id && shop.ownerTokenHash === hashToken(session.token));
  }
  function ownedShop() {
    const session = getSession();
    const shop = session ? findShop(session.shopId) : null;
    return shop && isOwner(shop) ? shop : null;
  }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }
  function money(value) { return Number(value || 0).toLocaleString("en-US") + " دج"; }
  function digits(value) { return String(value || "").replace(/\D/g, ""); }
  function telHref(phone) { return "tel:" + String(phone || "").replace(/[^\d+]/g, ""); }
  function waHref(phone, text) {
    let n = digits(phone);
    if (n.startsWith("00")) n = n.slice(2);
    if (n.startsWith("0")) n = "213" + n.slice(1);
    return "https://wa.me/" + n + (text ? "?text=" + encodeURIComponent(text) : "");
  }
  function shopEmoji(shop) {
    if (shop && shop.emoji) return shop.emoji;
    const first = productsFor(shop.id)[0];
    return first ? productEmoji(first) : "🏪";
  }
  function productEmoji(product) {
    if (product && product.emoji) return product.emoji;
    const map = { "هواتف وإكسسوارات": "📱", "ملابس": "👕", "أحذية": "👟", "مطبخ": "🍲", "سيارات": "🚗", "مواد غذائية": "🛒", "أخرى": "🎁" };
    return map[product && product.category] || "🛍️";
  }
  function shopLogo(shop, className) {
    const cls = className || "khs-shop-logo";
    return shop && shop.logo
      ? '<img class="' + cls + '" src="' + esc(shop.logo) + '" alt="' + esc(shop.name) + '">'
      : '<span class="khs-logo-fallback">' + esc(shopEmoji(shop)) + '</span>';
  }
  function productMedia(product, detail) {
    const disc = product.oldPrice && product.oldPrice > product.price ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
    return '<div class="' + (detail ? "khs-detail-media" : "khs-product-media") + '">' +
      (product.image ? '<img src="' + esc(product.image) + '" alt="' + esc(product.name) + '" loading="lazy">' : '<span class="khs-emoji">' + esc(productEmoji(product)) + '</span>') +
      (product.soldOut || Number(product.quantity) < 1 ? '<span class="khs-soldout">كملت</span>' : '') +
      (disc ? '<span class="khs-discount">-' + disc + '%</span>' : '') +
      '</div>';
  }
  function categoryOptions(selected) {
    return CATEGORIES.map((c) => '<option value="' + esc(c) + '"' + (c === selected ? " selected" : "") + '>' + esc(c) + '</option>').join("");
  }
  function wilayaOptions(selected) {
    return '<option value="">اختار الولاية</option>' + WILAYAS.map((w) => '<option value="' + esc(w) + '"' + (w === selected ? " selected" : "") + '>' + esc(w) + '</option>').join("");
  }
  function lang() {
    const code = String(document.documentElement.lang || "ar").toLowerCase();
    return code.startsWith("fr") ? "fr" : code.startsWith("en") ? "en" : "ar";
  }
  function homeCopy() { return HOME_COPY[lang()] || HOME_COPY.ar; }

  function api(path, options) {
    const opts = options || {};
    return fetch(path, {
      method: opts.method || "GET",
      headers: Object.assign({ "Content-Type": "application/json" }, opts.headers || {}),
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then((res) => res.json().then((data) => {
      if (!res.ok) throw new Error(data && data.error ? data.error : "http_" + res.status);
      return data;
    }));
  }
  function syncCreateShop(shop, token) {
    api("/api/shops", { method: "POST", body: Object.assign({}, shop, { sellerToken: token }) }).catch(function () {});
  }
  function syncShop(shop) {
    const session = getSession();
    if (!session || session.shopId !== shop.id) return;
    api("/api/shops/" + encodeURIComponent(shop.id), { method: "PATCH", headers: { "X-Shop-Token": session.token }, body: shop }).catch(function () {});
  }
  function syncProduct(product, isNew) {
    const session = getSession();
    if (!session || session.shopId !== product.shopId) return;
    const path = "/api/shops/" + encodeURIComponent(product.shopId) + "/products" + (isNew ? "" : "/" + encodeURIComponent(product.id));
    api(path, { method: isNew ? "POST" : "PATCH", headers: { "X-Shop-Token": session.token }, body: product }).catch(function () {});
  }
  function syncProductDelete(shopId, productId) {
    const session = getSession();
    if (!session || session.shopId !== shopId) return;
    api("/api/shops/" + encodeURIComponent(shopId) + "/products/" + encodeURIComponent(productId), { method: "DELETE", headers: { "X-Shop-Token": session.token } }).catch(function () {});
  }
  function syncOrder(order) {
    api("/api/shops/" + encodeURIComponent(order.shopId) + "/orders", { method: "POST", body: order }).then(function (data) {
      if (!data || !data.order) return;
      var current = getOrders();
      var saved = Object.assign({}, order, data.order, { requestId: data.requestId || data.order.requestId || order.requestId || "", requestToken: data.customerToken || order.requestToken || "", status: data.order.status || order.status });
      var found = false;
      current = current.map(function (item) { if (String(item.id) === String(order.id)) { found = true; return Object.assign({}, item, saved); } return item; });
      if (!found) current.unshift(saved);
      saveOrders(current);
    }).catch(function () {});
  }
  function orderStatusLabel(status) {
    var key = String(status || "new");
    if (key === "accepted") return "تقبل";
    if (key === "on_the_way") return "راه جاي";
    if (key === "done" || key === "completed") return "كمل";
    if (key === "cancelled") return "تلغى";
    return "جديد";
  }
  function openOrderChat(order) {
    if (!window.KhChat || !window.KhChat.open || !order || !order.requestId) { toast("الدردشة تفتح بعد ما يتأكد الطلب.", "error"); return; }
    var session = getSession();
    window.KhChat.open({ requestId: order.requestId, token: order.requestToken || "", shopToken: session && session.shopId === order.shopId ? session.token : "", title: order.productName || "طلب من الحانوت" });
  }
  function hydrateRemote(force) {
    if (state.remoteLoading) return Promise.resolve();
    if (!force && Date.now() - (state.remoteLoadedAt || 0) < 20000) return Promise.resolve();
    state.remoteLoading = true;
    return api("/api/shops").then(function (data) {
      const remote = data && Array.isArray(data.shops) ? data.shops : [];
      const localShops = getShops();
      const merged = localShops.slice();
      remote.forEach(function (shop) {
        const index = merged.findIndex(function (item) { return String(item.id) === String(shop.id); });
        if (index >= 0) merged[index] = Object.assign({}, merged[index], shop, { phone: merged[index].phone || "", whatsapp: merged[index].whatsapp || "" });
        else merged.unshift(Object.assign({ remote: true }, shop));
      });
      saveShops(merged);
      return Promise.all(remote.map(function (shop) {
        return api("/api/shops/" + encodeURIComponent(shop.id)).then(function (detail) {
          if (!detail || !Array.isArray(detail.products)) return;
          const products = getProducts();
          detail.products.forEach(function (product) {
            const index = products.findIndex(function (item) { return String(item.id) === String(product.id); });
            if (index >= 0) products[index] = Object.assign({}, products[index], product);
            else products.push(product);
          });
          saveProducts(products);
        }).catch(function () {});
      }));
    }).then(function () {
      state.remoteLoadedAt = Date.now();
      ensureHomeCard();
      if (routeInfo()) requestRender();
    }).catch(function () {
      /* local data stays usable when the shared store is offline */
    }).then(function () {
      state.remoteLoading = false;
    });
  }

  function toast(message, kind) {
    let node = document.getElementById("khadamati-shops-toast");
    if (!node) {
      node = document.createElement("div");
      node.id = "khadamati-shops-toast";
      node.className = "khs-toast";
      node.setAttribute("role", "status");
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.className = "khs-toast is-show" + (kind === "error" ? " is-error" : kind === "ok" ? " is-ok" : "");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () { node.classList.remove("is-show"); }, 3600);
  }
  function formError(form, message) {
    const el = form.querySelector("[data-khs-error]");
    if (!el) { toast(message, "error"); return; }
    el.hidden = false;
    el.textContent = message;
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function clearFormError(form) {
    const el = form && form.querySelector("[data-khs-error]");
    if (el) { el.hidden = true; el.textContent = ""; }
  }
  function readImage(file, max) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//i.test(file.type || "")) { reject(new Error("image")); return; }
      const reader = new FileReader();
      reader.onerror = function () { reject(new Error("read")); };
      reader.onload = function () {
        const img = new Image();
        img.onerror = function () { reject(new Error("decode")); };
        img.onload = function () {
          let w = img.width;
          let h = img.height;
          const scale = Math.min(1, max / Math.max(w, h));
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  const SHOP_SCENES = [
    { tone: "market", src: "/backgrounds/shops.webp" },
    { tone: "craftsmen", src: "/backgrounds/craftsmen.webp" },
    { tone: "algeria", src: "/backgrounds/algeria.webp" },
    { tone: "desert", src: "/backgrounds/desert.webp" },
    { tone: "mountains", src: "/backgrounds/mountains.webp" },
    { tone: "sea", src: "/backgrounds/sea.webp" },
    { tone: "night", src: "/backgrounds/night.webp" },
    { tone: "islamic", src: "/backgrounds/islamic.webp" },
    { tone: "gradient", src: "/backgrounds/gradient.webp" },
    { tone: "world", src: "/backgrounds/world.webp" },
    { tone: "city", src: "/backgrounds/city.webp" },
    { tone: "landmark", src: "/backgrounds/landmark.webp" }
  ];
  const SHOP_BG_KEY = "khadamati.khBackground";
  const SHOP_BG_MANUAL_KEY = "khadamati.khBackgroundManual";
  const SHOP_BG_AUTO_KEY = "khadamati.khBackgroundAuto";
  let shopSkyTimer = 0;
  let shopSkyIndex = 0;
  let shopSkyLayers = [];
  let shopSkyInitialised = false;
  let shopSwapToken = 0;
  const shopImageCache = new Set();
  function preloadShopScene(scene, callback) {
    if (!scene || !scene.src) { if (callback) callback(); return; }
    if (shopImageCache.has(scene.src)) { if (callback) callback(); return; }
    const image = new Image();
    image.decoding = "async";
    let done = false;
    const finish = function () { if (done) return; done = true; shopImageCache.add(scene.src); if (callback) callback(); };
    image.onload = finish;
    image.onerror = finish;
    image.src = scene.src;
    if (image.complete) finish();
    window.setTimeout(finish, 2500);
  }
  function shopSceneFor(id) {
    const key = String(id || "").trim();
    return SHOP_SCENES.find(function (scene) { return scene.tone === key; }) || SHOP_SCENES[0];
  }
  function shopBgStopped() { try { return localStorage.getItem(SHOP_BG_AUTO_KEY) === "0"; } catch (_error) { return false; } }
  function shopBgManual() { try { return localStorage.getItem(SHOP_BG_MANUAL_KEY) === "1"; } catch (_error) { return false; } }
  function setShopSkyScene(id) {
    if (!shopSkyLayers.length) return;
    const scene = shopSceneFor(id);
    const active = shopSkyLayers[0];
    active.dataset.tone = scene.tone;
    active.style.backgroundImage = 'url("' + scene.src + '")';
    active.classList.add("is-active");
    shopSkyLayers[1].classList.remove("is-active");
  }
  function startShopSkyRotation() {
    if (shopSkyTimer) window.clearInterval(shopSkyTimer);
    shopSkyTimer = 0;
    if (!shopSkyLayers.length || shopBgStopped() || shopBgManual()) return;
    shopSkyTimer = window.setInterval(function () {
      if (!shopSkyLayers.length || document.hidden || shopBgStopped() || shopBgManual()) return;
      const active = document.activeElement;
      if (active && (active.matches("input, textarea, select, [contenteditable=true]") || active.isContentEditable)) return;
      shopSkyIndex = (shopSkyIndex + 1) % SHOP_SCENES.length;
      const scene = SHOP_SCENES[shopSkyIndex];
      const token = ++shopSwapToken;
      preloadShopScene(scene, function () {
        if (token !== shopSwapToken) return;
        const next = shopSkyLayers[1];
        const current = shopSkyLayers[0];
        if (!next || !current) return;
        next.dataset.tone = scene.tone;
        next.style.backgroundImage = 'url("' + scene.src + '")';
        next.classList.add("is-active");
        current.classList.remove("is-active");
        shopSkyLayers = [next, current];
      });
    }, 12000);
  }
  function syncShopSkyMode() {
    if (!shopSkyLayers.length) return;
    if (shopBgManual()) {
      let saved = "";
      try { saved = localStorage.getItem(SHOP_BG_KEY) || ""; } catch (_error) { /* ignore */ }
      setShopSkyScene(saved || "market");
      if (shopSkyTimer) window.clearInterval(shopSkyTimer);
      shopSkyTimer = 0;
      return;
    }
    if (shopBgStopped()) {
      if (shopSkyTimer) window.clearInterval(shopSkyTimer);
      shopSkyTimer = 0;
      return;
    }
    if (!shopSkyTimer) startShopSkyRotation();
  }
  function ensureShopsSky() {
    let sky = document.getElementById("khadamati-shops-sky");
    if (!sky) {
      sky = document.createElement("div");
      sky.id = "khadamati-shops-sky";
      sky.className = "khs-sky";
      sky.setAttribute("aria-hidden", "true");
      sky.innerHTML = '<div class="khs-sky-layer is-active"></div><div class="khs-sky-layer"></div><div class="khs-sky-wash"></div>';
      document.body.prepend(sky);
      shopSkyLayers = Array.from(sky.querySelectorAll(".khs-sky-layer"));
      shopSkyLayers.forEach(function (layer, index) {
        const scene = SHOP_SCENES[index % SHOP_SCENES.length];
        layer.dataset.tone = scene.tone;
        layer.style.backgroundImage = 'url("' + scene.src + '")';
      });
      shopSkyIndex = 0;
      preloadShopScene(SHOP_SCENES[1]);
      shopSkyInitialised = true;
      syncShopSkyMode();
    } else if (!shopSkyInitialised) {
      shopSkyLayers = Array.from(sky.querySelectorAll(".khs-sky-layer"));
      shopSkyInitialised = true;
      syncShopSkyMode();
    }
    return sky;
  }
  function stopShopsSky() {
    if (shopSkyTimer) window.clearInterval(shopSkyTimer);
    shopSkyTimer = 0;
    shopSkyLayers = [];
    shopSkyInitialised = false;
    const sky = document.getElementById("khadamati-shops-sky");
    if (sky) sky.remove();
  }
  window.addEventListener("storage", function (event) {
    if (!event || !/khadamati\.khBackground/.test(String(event.key || ""))) return;
    syncShopSkyMode();
    if (state.bgOpen) requestRender();
  });
  document.addEventListener("khadamati:backgroundchange", function () {
    syncShopSkyMode();
    if (state.bgOpen) requestRender();
  });

  function routeInfo() {
    const path = location.pathname.replace(/\/+$/, "") || "/";
    if (path === "/shops") return { key: "shops", view: "shops" };
    if (path === "/my-shop") return { key: "seller", view: "seller" };
    if (path === "/cart") return { key: "cart", view: "cart" };
    if (path === "/my-orders") return { key: "orders", view: "orders" };
    let m = path.match(/^\/shops\/([^/]+)\/product\/([^/]+)$/);
    if (m) return { key: path, view: "product", shopId: decodeURIComponent(m[1]), productId: decodeURIComponent(m[2]) };
    m = path.match(/^\/shops\/([^/]+)$/);
    if (m) return { key: path, view: "shop", shopId: decodeURIComponent(m[1]) };
    return null;
  }
  function navigate(url) {
    if (location.pathname + location.search === url) return;
    history.pushState({}, "", url);
    routeTick();
  }
  function goBack() {
    if (history.length > 1) history.back();
    else navigate("/shops");
  }
  function requestRender() {
    state.needsRender = true;
    const info = routeInfo();
    if (info) render(info);
  }

  function ensureHomeCard() {
    const onHome = location.pathname === "/" || location.pathname === "";
    const existing = document.getElementById("khadamati-shops-home");
    const main = document.querySelector("main");
    if (!onHome || !main) { if (existing) existing.remove(); return; }
    const shops = getShops().slice(0, 4);
    const key = shops.map(function (shop) { return shop.id + ":" + shop.name + ":" + productsFor(shop.id).length; }).join("|");
    if (existing && existing.isConnected && existing.dataset.khsKey === key) return;
    const c = homeCopy();
    const section = existing || document.createElement("section");
    section.id = "khadamati-shops-home";
    section.setAttribute("aria-label", c.title);
    section.dataset.khsKey = key;
    section.innerHTML = '<div class="khs-home-head"><div><span>' + esc(c.eyebrow) + '</span><strong>' + esc(c.title) + '</strong><p>' + esc(c.sub) + '</p></div><a href="/shops" data-khs-link class="khs-home-all">كل الحوانيت ←</a></div>' +
      (shops.length
        ? '<div class="khs-home-grid">' + shops.map(function (shop) { return shopCard(shop); }).join("") + '</div>'
        : '<div class="khs-home-empty"><div class="khs-home-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h18l-1.5-5H4.5Z"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/></svg></div><div class="khs-home-copy"><strong>كون أول حانوت</strong><p>افتح حانوتك، زيد سلعك بالصور، وخلي الزبائن يشوفوها.</p></div><a href="/my-shop" data-khs-link class="khs-btn khs-btn-primary">افتح حانوتك</a></div>') +
      '<div class="khs-home-actions"><a href="/shops" data-khs-link class="khs-btn khs-btn-primary">' + esc(c.browse) + '</a><a href="/my-shop" data-khs-link class="khs-btn khs-btn-ghost">' + esc(c.seller) + '</a></div>';
    if (!existing) {
      const assistants = document.getElementById("khadamati-home-assistants");
      const liveWorkers = document.getElementById("khadamati-live-workers");
      const anchor = liveWorkers && liveWorkers.parentElement === main ? liveWorkers : assistants;
      if (anchor && anchor.parentElement === main) main.insertBefore(section, anchor.nextSibling);
      else main.appendChild(section);
    }
  }

  function topBar(info) {
    const isSeller = info.view === "seller";
    const isProduct = info.view === "product";
    const isShop = info.view === "shop";
    const title = isSeller ? "حانوتي" : isProduct ? "تفاصيل السلعة" : isShop ? "واجهة الحانوت" : info.view === "cart" ? "سلة الطلبات" : info.view === "orders" ? "طلباتي" : "الحوانيت";
    const sub = isSeller ? "إدارة حانوتك وسلعك وطلبات الزبائن" : isProduct ? "اطلب من التاجر بأمان" : isShop ? "واجهة الحانوت والمنتجات" : info.view === "cart" ? "راجع سلعك وأكّد الطلب" : info.view === "orders" ? "طلباتك وحالة كل طلب" : "سوق الحوانيت في خدماتي";
    const action = isSeller
      ? '<a href="/shops" data-khs-link class="khs-top-action">الحوانيت</a>'
      : '<a href="/my-shop" data-khs-link class="khs-top-action">حانوتي</a>';
    const cart = '<a href="/cart" data-khs-link class="khs-top-action">🛒 السلة (' + cartCount() + ')</a>';
    const bg = '<button type="button" class="khs-top-action khs-bg-open" data-khs-action="bg-panel" aria-label="تغيير الخلفية" title="تغيير الخلفية"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="8" cy="9" r="1"/><circle cx="12" cy="7" r="1"/><circle cx="16" cy="9" r="1"/><path d="M7 15c2 2 6 2 8 0"/></svg></button>';
    return '<header class="khs-top"><button type="button" class="khs-top-back" data-khs-action="back" aria-label="رجوع">→</button><div class="khs-top-title"><strong>' + title + '</strong><small>' + sub + '</small></div><div class="khs-top-actions">' + bg + cart + action + '</div></header>';
  }
  const SHOP_BG_LABELS = {
    market: "السوق", craftsmen: "الحرفيين", algeria: "الجزائر", desert: "الصحراء",
    mountains: "الجبال", sea: "البحر", night: "الليل", islamic: "هندسة إسلامية",
    gradient: "تدرج حديث", world: "دول أخرى", city: "المدينة", landmark: "معلم"
  };
  function bgPanelMarkup() {
    if (!state.bgOpen) return "";
    const current = (function () { try { return localStorage.getItem(SHOP_BG_KEY) || "market"; } catch (_error) { return "market"; } })();
    const stopped = shopBgStopped();
    return '<div class="khs-bg-modal" role="dialog" aria-modal="true" aria-label="تغيير الخلفية"><div class="khs-bg-card">' +
      '<div class="khs-bg-head"><strong>تغيير الخلفية</strong><button type="button" data-khs-action="bg-close" aria-label="إغلاق">×</button></div>' +
      '<p class="khs-bg-note">خلفيات مجانية مدمجة، تتبدّل وحدها كل 5 ثواني. اختار خلفية، أوقف التبديل، أو رجع للأصلية — والاختيار يتحفظ على جهازك.</p>' +
      '<div class="khs-bg-grid">' + SHOP_SCENES.map(function (scene) {
        return '<button type="button" class="khs-bg-choice' + (current === scene.tone ? " is-active" : "") + '" data-khs-action="bg-choose" data-scene="' + scene.tone + '"><img src="' + scene.src + '" alt=""><span>' + esc(SHOP_BG_LABELS[scene.tone] || scene.tone) + '</span></button>';
      }).join("") + '</div>' +
      '<div class="khs-bg-actions"><button type="button" class="khs-btn khs-btn-soft" data-khs-action="bg-auto">' + (stopped ? "▶ شغّل التبديل" : "⏸ أوقف التبديل") + '</button><button type="button" class="khs-btn khs-btn-ghost" data-khs-action="bg-reset">↩ الأصلية</button><button type="button" class="khs-btn khs-btn-primary" data-khs-action="bg-close">تم</button></div>' +
      '<p class="khs-bg-status">' + (stopped ? "التبديل متوقف" : "التبديل التلقائي شغّال كل 5 ثواني") + '</p></div></div>';
  }
  function ensurePage() {
    let page = document.getElementById("khadamati-shops-page");
    if (!page) {
      page = document.createElement("div");
      page.id = "khadamati-shops-page";
      document.body.appendChild(page);
    }
    return page;
  }
  function render(info) {
    state.needsRender = false;
    const page = ensurePage();
    page.dataset.key = info.key;
    let body = "";
    if (info.view === "shops") body = renderShops();
    else if (info.view === "shop") body = renderShop(info);
    else if (info.view === "product") body = renderProduct(info);
    else if (info.view === "cart") body = renderCart();
    else if (info.view === "orders") body = renderMyOrders();
    else body = renderSeller();
    page.innerHTML = topBar(info) + body + bgPanelMarkup() + confirmMarkup();
    hydrateShare();
    hydrateShopReviews();
  }
  function confirmMarkup() {
    if (!state.confirm) return "";
    const c = state.confirm;
    const text = c.type === "delete-product" ? "تأكيد حذف السلعة" : "تأكيد الخروج من حانوتي";
    const detail = c.type === "delete-product" ? "السلعة راح تتحذف من واجهة الحانوت نهائياً." : "راح تخرج من جلسة التاجر، لكن الحانوت والسلع يبقاو محفوظين.";
    return '<div class="khs-confirm" data-khs-confirm><div class="khs-confirm-card"><h3>' + text + '</h3><p>' + detail + '</p><div class="khs-confirm-actions"><button type="button" class="khs-btn khs-btn-danger" data-khs-action="confirm-yes">تأكيد</button><button type="button" class="khs-btn khs-btn-ghost" data-khs-action="confirm-no">إلغاء</button></div></div></div>';
  }
  function routeTick() {
    const info = routeInfo();
    const active = !!info;
    document.body.classList.toggle("kh-shops-mode", active);
    if (!active) {
      const page = document.getElementById("khadamati-shops-page");
      if (page) page.remove();
      stopShopsSky();
      ensureHomeCard();
      return;
    }
    ensureShopsSky();
    if (info.key !== state.routeKey) {
      state.routeKey = info.key;
      state.search = "";
      state.shopSearch = "";
      state.category = "";
      state.sellerView = "dashboard";
      state.editingProduct = "";
      state.productImage = "";
      state.productImages = [];
      state.logoDraft = "";
      state.orderOpen = false;
      state.orderSuccess = null;
      state.cartSuccess = null;
      state.confirm = null;
      window.scrollTo(0, 0);
    }
    const page = ensurePage();
    if (page.dataset.key !== info.key || state.needsRender) render(info);
    if (info.view === "shops" || info.view === "shop" || info.view === "product") hydrateRemote(false);
    try {
      if (info.view === "seller") document.title = "حانوتي | خدماتي DZ | حرفيين وحوانيت وزبائن";
      else if (info.view === "cart") document.title = "سلة الطلبات | خدماتي DZ | حرفيين وحوانيت وزبائن";
      else if (info.view === "orders") document.title = "طلباتي | خدماتي DZ | حرفيين وحوانيت وزبائن";
      else if (info.view === "product") {
        const product = findProduct(info.productId);
        document.title = (product ? product.name : "السلعة") + " | خدماتي DZ | حرفيين وحوانيت وزبائن";
      } else if (info.view === "shop") {
        const shop = findShop(info.shopId);
        document.title = (shop ? shop.name : "الحانوت") + " | خدماتي DZ | حرفيين وحوانيت وزبائن";
        updateShopMeta(shop);
      } else document.title = "الحوانيت | خدماتي DZ | حرفيين وحوانيت وزبائن";
    } catch (_e) {}
    ensureHomeCard();
  }

  function categoryChips(active) {
    return '<div class="khs-chips">' +
      '<button type="button" class="khs-chip' + (!active ? " is-active" : "") + '" data-khs-action="category" data-category="">الكل</button>' +
      CATEGORIES.map(function (c) {
        return '<button type="button" class="khs-chip' + (active === c ? " is-active" : "") + '" data-khs-action="category" data-category="' + esc(c) + '">' + esc(c) + '</button>';
      }).join("") + '</div>';
  }
  function productCountFor(shop) {
    return getProducts().filter(function (p) { return p.shopId === shop.id; }).length;
  }
  function matchingProduct(shop, query) {
    if (!query) return null;
    const q = query.toLowerCase();
    return getProducts().find(function (p) { return p.shopId === shop.id && (p.name + " " + p.category).toLowerCase().includes(q); }) || null;
  }
  function shopCard(shop) {
    const products = productsFor(shop.id);
    const categories = Array.from(new Set(products.map(function (p) { return p.category; }))).filter(Boolean).slice(0, 3);
    const matched = matchingProduct(shop, state.search);
    const rating = shopRating(shop);
    const href = "/shops/" + encodeURIComponent(shop.id);
    return '<article class="khs-shop-card" data-shop-id="' + esc(shop.id) + '">' +
      '<a class="khs-shop-cover" href="' + href + '" data-khs-link aria-label="' + esc(shop.name) + '">' +
        '<img src="' + esc(shopPhoto(shop)) + '" alt="' + esc(shop.name) + '" loading="lazy">' +
        '<span class="khs-shop-cover-shade"></span>' +
        '<span class="khs-shop-cat">' + esc(shopCategory(shop)) + '</span>' +
        '<span class="khs-shop-rating" aria-label="التقييم">★ ' + rating.toFixed(1) + '</span>' +
      '</a>' +
      '<div class="khs-shop-main">' +
        '<a href="' + href + '" data-khs-link class="khs-shop-logo-link">' + shopLogo(shop) + '</a>' +
        '<div class="khs-shop-copy"><h3><a href="' + href + '" data-khs-link>' + esc(shop.name) + '</a></h3>' +
          '<div class="khs-shop-meta"><span>📍 ' + esc(shop.wilaya || "الجزائر") + (shop.commune ? ' · ' + esc(shop.commune) : '') + '</span><span>🛒 ' + products.length + ' سلعة</span><span>🏷️ ' + esc(shopCategory(shop)) + '</span></div>' +
          '<p class="khs-shop-desc">' + esc(shop.description || "حانوت على خدماتي") + '</p>' +
          '<div class="khs-shop-tags">' + categories.map(function (c) { return '<span class="khs-tag orange">' + esc(c) + '</span>'; }).join("") + (matched ? '<span class="khs-tag green">منتج مطابق: ' + esc(matched.name) + '</span>' : '') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="khs-shop-actions"><a href="' + href + '" data-khs-link class="khs-btn khs-btn-primary">افتح الحانوت</a></div>' +
    '</article>';
  }

  function shareUrlForShop(shop) {
    const payload = window.KhShare && window.KhShare.profilePayload
      ? window.KhShare.profilePayload("shop", shop)
      : "";
    return "https://khadamati-one-pro.vercel.app/shop/" + encodeURIComponent(shop.id) + (payload ? "?d=" + payload : "");
  }
  function sharePanel(shop) {
    const url = shareUrlForShop(shop);
    const displayUrl = "https://khadamati-one-pro.vercel.app/shop/" + encodeURIComponent(shop.id);
    const title = shop.name + " | خدماتي DZ | حرفيين وحوانيت وزبائن";
    const text = (shop.description || (shop.name + " — حانوت على خدماتي"));
    return '<section class="khs-share-panel" data-share-root data-share-url="' + esc(url) + '" data-share-title="' + esc(title) + '" data-share-text="' + esc(text) + '">' +
      '<h2>شارك الحانوت ورمز QR</h2>' +
      '<p>شارك رابط الحانوت مع صاحبك، أو خلّيه يمسح الرمز ويوصل مباشرة.</p>' +
      '<div class="khs-share-grid">' +
        '<div>' +
          '<div class="khs-share-url"><div class="khs-share-url-text" dir="ltr" data-share-url-input data-share-display="' + esc(displayUrl) + '" aria-label="رابط مشاركة الحانوت">' + esc(displayUrl) + '</div><button type="button" data-share-copy>نسخ</button></div>' +
          '<div class="khs-share-download"><button type="button" data-share-download>تحميل رمز QR</button></div>' +
          '<div class="khs-share-buttons">' +
            '<a class="is-wa" href="#" target="_blank" rel="noopener" data-share-platform="whatsapp">واتساب</a>' +
            '<a class="is-fb" href="#" target="_blank" rel="noopener" data-share-platform="facebook">فيسبوك</a>' +
            '<button type="button" data-share-native>مشاركة</button>' +
            '<button type="button" data-kh-notify>🔔 تشغيل الإشعارات</button>' +
          '</div>' +
          '<p class="khs-share-status" data-share-status hidden></p>' +
        '</div>' +
        '<div class="khs-share-qr" data-share-qr aria-label="رمز QR لفتح الحانوت"></div>' +
      '</div>' +
    '</section>';
  }
  function hydrateShare() {
    if (!window.KhShare) return;
    document.querySelectorAll("[data-share-root]").forEach(function (root) { window.KhShare.setup(root); });
  }
  function updateShopMeta(shop) {
    if (!shop) return;
    const base = "https://khadamati-one-pro.vercel.app";
    const url = base + "/shop/" + encodeURIComponent(shop.id);
    const title = shop.name + " | خدماتي";
    const desc = (shop.description || (shop.name + " — حانوت على خدماتي في " + shop.wilaya)).slice(0, 155);
    document.title = shop.name + " | خدماتي DZ | حرفيين وحوانيت وزبائن";
    const set = function (selector, value, attr) {
      let el = document.head.querySelector(selector);
      if (!el) { el = document.createElement("meta"); document.head.appendChild(el); }
      el.setAttribute(attr || "content", value);
    };
    set('meta[name="description"]', desc);
    set('meta[property="og:title"]', title);
    set('meta[property="og:description"]', desc);
    set('meta[property="og:url"]', url);
    set('meta[property="og:type"]', "business.business");
    set('meta[name="twitter:title"]', title);
    set('meta[name="twitter:description"]', desc);
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
    canonical.href = url;
  }

  function renderShops() {
    const q = state.search.trim();
    const shops = getShops().filter(function (shop) {
      const products = productsFor(shop.id);
      const categoryOk = !state.category || products.some(function (p) { return p.category === state.category; });
      const haystack = (shop.name + " " + (shop.category || "") + " " + shop.wilaya + " " + shop.commune + " " + (shop.description || "") + " " + products.map(function (p) { return p.name + " " + p.category; }).join(" ")).toLowerCase();
      return categoryOk && (!q || haystack.includes(q.toLowerCase()));
    });
    return '<div class="khs-wrap">' +
      '<section class="khs-hero"><p class="khs-eyebrow">سوق خدماتي · حوانيت الجزائر</p><h1>الحوانيت</h1><p>تسوّق من حوانيت الجزائر، ابحث على حانوت أو سلعة، واطلب مباشرة من التاجر. وإذا حبيت تبيع، افتح حانوتك وابدأ من هنا.</p><div class="khs-hero-actions"><a href="/my-shop" data-khs-link class="khs-btn khs-btn-primary">افتح حانوتك</a><a href="#khs-shops-list" class="khs-btn khs-btn-ghost">تصفح الحوانيت</a></div></section>' +
      '<form class="khs-search" data-khs-form="search"><input name="q" value="' + esc(q) + '" placeholder="ابحث عن حانوت أو سلعة..." aria-label="ابحث عن حانوت أو سلعة" /><button class="khs-btn khs-btn-primary" type="submit">بحث</button></form>' +
      categoryChips(state.category) +
      '<div id="khs-shops-list" class="khs-section-head"><h2>' + (q || state.category ? "نتائج البحث" : "كل الحوانيت") + '</h2><span>' + shops.length + ' حانوت</span></div>' +
      (shops.length ? '<div class="khs-grid">' + shops.map(shopCard).join("") + '</div>' : '<div class="khs-empty"><strong>ما لقيناش حوانيت</strong><p>جرّب كلمة أخرى أو اختار فئة مختلفة.</p><button type="button" class="khs-btn khs-btn-soft" data-khs-action="clear-filters">مسح البحث</button></div>') +
      '<div class="khs-banner"><div class="khs-banner-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h18l-1.5-5H4.5Z"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/></svg></div><div class="khs-banner-copy"><strong>عندك سلعة للبيع؟</strong><small>افتح حانوتك، زيد سلعك بالصور والأسعار، واستقبل طلبات الزبائن.</small></div><a href="/my-shop" data-khs-link class="khs-btn khs-btn-primary">حانوتي</a></div>' +
      '</div>';
  }

  function renderShop(info) {
    const shop = findShop(info.shopId);
    if (!shop) return '<div class="khs-wrap"><div class="khs-empty"><strong>الحانوت غير موجود</strong><p>يمكن التاجر حذفه أو الرابط قديم.</p><a href="/shops" data-khs-link class="khs-btn khs-btn-primary">كل الحوانيت</a></div></div>';
    const query = state.shopSearch.trim().toLowerCase();
    const allProducts = productsFor(shop.id);
    const products = allProducts.filter(function (p) {
      const categoryOk = !state.category || p.category === state.category;
      const searchOk = !query || (p.name + " " + p.category + " " + (p.description || "")).toLowerCase().includes(query);
      return categoryOk && searchOk;
    });
    return '<div class="khs-wrap">' +
      '<section class="khs-shop-banner">' +
        '<div class="khs-shop-banner-photo"><img src="' + esc(shopPhoto(shop)) + '" alt="' + esc(shop.name) + '"><span class="khs-shop-rating">★ ' + shopRating(shop).toFixed(1) + '</span></div>' +
        '<div class="khs-shop-banner-copy"><span class="khs-eyebrow">' + esc(shopCategory(shop)) + ' · ' + esc(shop.wilaya || "الجزائر") + '</span><h1>' + esc(shop.name) + '</h1><p>' + esc(shop.description || "حانوت على خدماتي") + '</p>' +
          '<div class="khs-shop-meta"><span>📍 ' + esc(shop.wilaya || "الجزائر") + (shop.commune ? ' · ' + esc(shop.commune) : '') + '</span><span>🛒 ' + allProducts.length + ' سلعة</span></div>' +
          '<div class="kh-f-badges" style="margin-top:6px"><span class="kh-f-badge ' + (shop.openNow !== false ? "open" : "closed") + '">' + (shop.openNow !== false ? "مفتوح الآن" : "مغلق الآن") + '</span>' + (shop.trusted ? '<span class="kh-f-badge trusted">موثوق ✓</span>' : '') + '<span class="kh-f-badge stars">★ ' + shopRating(shop).toFixed(1) + ' (' + Number(shop.reviewCount || 0) + ')</span>' + (shop.openFrom ? '<span class="kh-f-badge">🕐 ' + esc(shop.openFrom) + ' — ' + esc(shop.openTo || "") + '</span>' : '') + '</div>' +
          '<div class="khs-contact-row"><button type="button" class="khs-btn khs-btn-primary" data-khs-action="scroll-products">تسوّق من الحانوت</button>' + (isOwner(shop) ? '<a class="khs-btn khs-btn-soft" href="/my-shop" data-khs-link>إدارة الحانوت</a>' : '') + '</div>' +
        '</div>' +
      '</section>' +
      '<form class="khs-search khs-shop-search" data-khs-form="shop-search"><input name="q" value="' + esc(state.shopSearch) + '" placeholder="ابحث داخل الحانوت..." aria-label="ابحث داخل الحانوت" /><button class="khs-btn khs-btn-primary" type="submit">بحث</button></form>' +
      categoryChips(state.category) +
      '<div class="khs-section-head" id="khs-shop-products"><h2>منتجات الحانوت</h2><span>' + products.length + ' سلعة</span></div>' +
      (products.length ? '<div class="khs-product-grid">' + products.map(function (p) { return productCard(p, shop); }).join("") + '</div>' : '<div class="khs-empty"><strong>ما لقيناش سلع</strong><p>جرّب كلمة أخرى أو فئة مختلفة.</p><button type="button" class="khs-btn khs-btn-soft" data-khs-action="clear-filters">كل السلع</button></div>') +
      shopEvidence(shop) +
      '<section class="khs-panel" data-shop-reviews data-shop-id="' + esc(shop.id) + '"><div class="khs-section-head" style="margin:0 0 6px"><h2>تقييمات الزبائن</h2><span>★ ' + shopRating(shop).toFixed(1) + ' · ' + Number(shop.reviewCount || 0) + '</span></div><div data-shop-reviews-list><p class="khs-muted">راني نجيب التقييمات...</p></div></section>' +
      sharePanel(shop) +
      '</div>';
  }

  function productCard(product, shop) {
    const href = "/shops/" + encodeURIComponent(product.shopId) + "/product/" + encodeURIComponent(product.id);
    const images = productImages(product);
    const cover = images[0] || "";
    const fav = isFavorite(product.id);
    const sold = product.soldOut || Number(product.quantity) < 1;
    return '<article class="khs-product-card">' +
      '<div class="khs-product-media-wrap"><a href="' + href + '" data-khs-link class="khs-product-media-link">' + (cover ? '<img src="' + esc(cover) + '" alt="' + esc(product.name) + '" loading="lazy">' : '<span class="khs-emoji">' + esc(productEmoji(product)) + '</span>') + '</a>' +
        '<button type="button" class="khs-fav' + (fav ? ' is-active' : '') + '" data-khs-action="toggle-favorite" data-id="' + esc(product.id) + '" aria-label="' + (fav ? "تحيد من المفضلة" : "زيد للمفضلة") + '">' + (fav ? "♥" : "♡") + '</button>' +
        (sold ? '<span class="khs-soldout">كملت</span>' : '') + (product.oldPrice && product.oldPrice > product.price ? '<span class="khs-discount">-' + Math.round((1 - product.price / product.oldPrice) * 100) + '%</span>' : '') +
      '</div>' +
      '<div class="khs-product-body"><h3><a href="' + href + '" data-khs-link>' + esc(product.name) + '</a></h3>' +
        '<div class="khs-product-price"><span class="khs-price">' + money(product.price) + '</span>' + (product.oldPrice ? '<span class="khs-old-price">' + money(product.oldPrice) + '</span>' : '') + '</div>' +
        '<div class="khs-product-meta"><span>🏷️ ' + esc(product.category || "أخرى") + '</span><span>📍 ' + esc((shop && shop.wilaya) || product.wilaya || "الجزائر") + '</span></div>' +
        '<div class="khs-product-shop">🏪 ' + esc((shop && shop.name) || "الحانوت") + '</div>' +
        '<a class="khs-btn khs-btn-soft" href="' + href + '" data-khs-link>' + (sold ? "شوف التفاصيل" : "اطلب الآن") + '</a>' +
      '</div></article>';
  }

  function productGallery(product) {
    const images = productImages(product);
    const first = images[0] || "";
    return '<div class="khs-product-gallery">' +
      '<div class="khs-product-main-media">' + (first ? '<img id="khs-main-product-photo" src="' + esc(first) + '" alt="' + esc(product.name) + '">' : '<span class="khs-emoji">' + esc(productEmoji(product)) + '</span>') + '</div>' +
      (images.length > 1 ? '<div class="khs-product-thumbs">' + images.map(function (src, index) {
        return '<button type="button" class="khs-product-thumb' + (index === 0 ? " is-active" : "") + '" data-khs-action="product-photo" data-src="' + esc(src) + '" aria-label="صورة ' + (index + 1) + '"><img src="' + esc(src) + '" alt=""></button>';
      }).join("") + '</div>' : '') +
    '</div>';
  }

  function shopEvidence(shop) {
    const before = Array.isArray(shop.beforePhotos) ? shop.beforePhotos : [];
    const after = Array.isArray(shop.afterPhotos) ? shop.afterPhotos : [];
    if (!before.length && !after.length) return "";
    return '<section class="khs-panel khs-evidence"><div class="khs-section-head" style="margin:0 0 6px"><h2>قبل وبعد العمل</h2><span>دليل من الحانوت</span></div><div class="khs-evidence-grid"><div><strong>قبل</strong><div class="khs-evidence-row">' + (before.length ? before.slice(0, 6).map(function (src) { return '<img src="' + esc(src) + '" alt="قبل العمل" loading="lazy">'; }).join("") : '<span class="khs-muted">ما كاينش صور</span>') + '</div></div><div><strong>بعد</strong><div class="khs-evidence-row">' + (after.length ? after.slice(0, 6).map(function (src) { return '<img src="' + esc(src) + '" alt="بعد العمل" loading="lazy">'; }).join("") : '<span class="khs-muted">ما كاينش صور</span>') + '</div></div></div></section>';
  }
  function hydrateShopReviews() {
    const panel = document.querySelector("[data-shop-reviews]");
    if (!panel) return;
    const id = panel.getAttribute("data-shop-id");
    fetch("/api/reviews?targetType=shop&targetId=" + encodeURIComponent(id)).then(function (response) { return response.json(); }).then(function (data) {
      const list = panel.querySelector("[data-shop-reviews-list]");
      if (!list) return;
      list.innerHTML = (data.reviews && data.reviews.length) ? data.reviews.map(function (review) {
        return '<article class="kh-f-review-card"><strong>' + esc(review.customerName || "زبون") + ' · ' + "★★★★★".slice(0, Number(review.rating || 5)) + '</strong><p>' + esc(review.text || "") + '</p></article>';
      }).join("") : '<p class="khs-muted">ما كاينش تقييمات بعد. أول طلب مكتمل يفتح باب التقييم.</p>';
    }).catch(function () {});
  }
  function renderProduct(info) {
    const product = findProduct(info.productId);
    const shop = product ? findShop(product.shopId) : null;
    if (!product || !shop) return '<div class="khs-wrap"><div class="khs-empty"><strong>السلعة غير موجودة</strong><p>يمكن التاجر حذفها أو الرابط قديم.</p><a href="/shops" data-khs-link class="khs-btn khs-btn-primary">كل الحوانيت</a></div></div>';
    const available = !product.soldOut && Number(product.quantity) > 0;
    const customer = read(KEYS.customer, {});
    const orderPanel = state.orderSuccess ? '<div class="khs-panel khs-order-success"><h2>تم إرسال طلبك ✅</h2><p>رقم الطلب: <strong>' + esc(state.orderSuccess.id) + '</strong><br>التاجر راح يتواصل معاك لتأكيد الطلب والتوصيل.</p><div class="khs-actions-stack"><a class="khs-btn khs-btn-primary" href="/my-orders" data-khs-link>شوف طلباتي</a><a class="khs-btn khs-btn-ghost" href="/shops/' + encodeURIComponent(shop.id) + '" data-khs-link>رجع للحانوت</a></div></div>' : '';
    const orderForm = state.orderOpen && available ? '<div class="khs-panel"><h2>اطلب الآن</h2><p>عمّر معلوماتك، والتاجر يتواصل معاك لتأكيد الطلب والتوصيل.</p><form class="khs-form" data-khs-form="order"><input type="hidden" name="productId" value="' + esc(product.id) + '"><input type="hidden" name="shopId" value="' + esc(shop.id) + '"><div class="khs-two"><label class="khs-field"><span>الاسم الكامل</span><input name="customerName" required autocomplete="name" value="' + esc(customer.name || "") + '" placeholder="اسمك الكامل"></label><label class="khs-field"><span>رقم الهاتف</span><input name="phone" required inputmode="tel" autocomplete="tel" value="' + esc(customer.phone || "") + '" placeholder="05xxxxxxxx"></label></div><div class="khs-two"><label class="khs-field"><span>الولاية</span><select name="wilaya" required>' + wilayaOptions(customer.wilaya || shop.wilaya) + '</select></label><label class="khs-field"><span>الكمية</span><input name="quantity" type="number" min="1" max="' + Math.max(1, Number(product.quantity)) + '" value="1" inputmode="numeric"></label></div><label class="khs-field"><span>ملاحظة (اختياري)</span><textarea name="note" placeholder="اللون، المقاس، عنوان التوصيل..."></textarea></label><p class="khs-error" data-khs-error hidden></p><div class="khs-two"><button class="khs-btn khs-btn-green" type="submit">إرسال الطلب</button><button class="khs-btn khs-btn-ghost" type="button" data-khs-action="close-order">إلغاء</button></div></form></div>' : '';
    return '<div class="khs-wrap"><div class="khs-detail-layout"><div>' + productGallery(product) + '</div><div class="khs-detail-copy"><h1>' + esc(product.name) + '</h1><div class="khs-detail-price"><span class="khs-price">' + money(product.price) + '</span>' + (product.oldPrice ? '<span class="khs-old-price">' + money(product.oldPrice) + '</span>' : '') + '<span class="khs-tag ' + (available ? "green" : "orange") + '">' + (available ? "متوفر · " + Number(product.quantity) + " قطعة" : "كملت") + '</span></div><p>' + esc(product.description || "ما كاينش وصف إضافي.") + '</p><div class="khs-seller-box">' + shopLogo(shop) + '<div><strong>' + esc(shop.name) + '</strong><small>📍 ' + esc(shop.wilaya) + (shop.commune ? ' · ' + esc(shop.commune) : '') + '</small><small>🏷️ ' + esc(product.category || "أخرى") + ' · التوصيل والاتفاق مع التاجر.</small></div></div><div class="khs-actions-stack">' + (available ? '<button type="button" class="khs-btn khs-btn-green" data-khs-action="open-order">اطلب الآن</button><button type="button" class="khs-btn khs-btn-primary" data-khs-action="add-cart" data-id="' + esc(product.id) + '">+ أضف للسلة</button>' : '<button type="button" class="khs-btn" disabled>كملت — غير متوفر حالياً</button>') + '<a class="khs-btn khs-btn-ghost" href="/shops/' + encodeURIComponent(shop.id) + '" data-khs-link>رجع للحانوت</a></div></div></div>' + orderPanel + orderForm + '</div>';
  }

  function cartLines() {
    return getCart().map(function (item) {
      const product = findProduct(item.id);
      const shop = product ? findShop(product.shopId) : null;
      return product && shop ? { item: item, product: product, shop: shop } : null;
    }).filter(Boolean);
  }
  function renderCart() {
    const lines = cartLines();
    const customer = read(KEYS.customer, {});
    if (state.cartSuccess) {
      return '<div class="khs-wrap"><div class="khs-panel khs-order-success"><h2>تم إرسال طلبك ✅</h2><p>طلباتك وصلت للتجار: <strong>' + esc(state.cartSuccess.ids.join("، ")) + '</strong><br>التاجر راح يتواصل معاك على الهاتف لتأكيد التوصيل والدفع.</p><div class="khs-actions-stack"><a class="khs-btn khs-btn-primary" href="/my-orders" data-khs-link>تابع طلباتي</a><a class="khs-btn khs-btn-ghost" href="/shops" data-khs-link>كمّل التسوق</a></div></div></div>';
    }
    if (!lines.length) {
      return '<div class="khs-wrap"><section class="khs-hero"><p class="khs-eyebrow">سلة الطلبات</p><h1>السلة</h1></section><div class="khs-empty"><strong>السلة فارغة 🛒</strong><p>زيد سلع من الحوانيت، وبعدها أكّد الطلب من هنا.</p><a class="khs-btn khs-btn-primary" href="/shops" data-khs-link>تصفح الحوانيت</a></div></div>';
    }
    const total = lines.reduce(function (sum, line) { return sum + Number(line.product.price || 0) * Number(line.item.quantity || 1); }, 0);
    const rows = lines.map(function (line) {
      const p = line.product;
      return '<article class="khs-cart-line"><div class="khs-row-thumb">' + (p.image ? '<img src="' + esc(p.image) + '" alt="">' : esc(productEmoji(p))) + '</div><div class="khs-row-copy"><strong>' + esc(p.name) + '</strong><small>' + esc(line.shop.name) + ' · ' + money(p.price) + '</small><div class="khs-qty"><button type="button" data-khs-action="cart-dec" data-id="' + esc(p.id) + '" aria-label="نقص">−</button><span>' + Number(line.item.quantity) + '</span><button type="button" data-khs-action="cart-inc" data-id="' + esc(p.id) + '" aria-label="زيد">+</button><button type="button" class="khs-remove" data-khs-action="cart-remove" data-id="' + esc(p.id) + '">حذف</button></div></div><strong class="khs-line-total">' + money(Number(p.price) * Number(line.item.quantity)) + '</strong></article>';
    }).join("");
    return '<div class="khs-wrap"><section class="khs-hero khs-cart-hero"><p class="khs-eyebrow">سلة الطلبات</p><h1>راجع سلعك</h1><p>عدّل الكميات، وبعدها عمّر معلوماتك وأكّد الطلب. الدفع والتوصيل بالاتفاق مع التاجر.</p></section><div class="khs-cart-layout"><section class="khs-panel"><h2>سلع السلة (' + lines.length + ')</h2><div class="khs-list">' + rows + '</div><div class="khs-cart-total"><span>المجموع</span><strong>' + money(total) + '</strong></div></section><section class="khs-panel"><h2>معلومات الطلب</h2><form class="khs-form" data-khs-form="cart-order"><label class="khs-field"><span>الاسم الكامل</span><input name="customerName" required autocomplete="name" value="' + esc(customer.name || "") + '" placeholder="اسمك الكامل"></label><div class="khs-two"><label class="khs-field"><span>رقم الهاتف</span><input name="phone" required inputmode="tel" autocomplete="tel" value="' + esc(customer.phone || "") + '" placeholder="05xxxxxxxx"></label><label class="khs-field"><span>الولاية</span><select name="wilaya" required>' + wilayaOptions(customer.wilaya || "") + '</select></label></div><label class="khs-field"><span>ملاحظة (اختياري)</span><textarea name="note" placeholder="عنوان التوصيل، اللون، المقاس..."></textarea></label><p class="khs-error" data-khs-error hidden></p><button class="khs-btn khs-btn-primary khs-btn-block" type="submit">تأكيد الطلب</button></form></section></div></div>';
  }
  function renderMyOrders() {
    const orders = getOrders();
    if (!orders.length) {
      return '<div class="khs-wrap"><section class="khs-hero"><p class="khs-eyebrow">طلباتي · كل طلباتي</p><h1>طلباتي</h1></section><div class="khs-empty"><strong>ما عندكش طلبات بعد</strong><p>كي تطلب من أي حانوت، طلبك يبان هنا مع حالته.</p><a class="khs-btn khs-btn-primary" href="/shops" data-khs-link>تصفح الحوانيت</a></div></div>';
    }
    const cards = orders.map(function (order) {
      const shop = findShop(order.shopId);
      const product = findProduct(order.productId);
      return '<article class="khs-order-card"><div class="khs-order-head"><strong>' + esc(order.productName || "طلب") + ' · ' + Number(order.quantity || 1) + ' قطعة</strong><span class="khs-tag ' + (order.status === "done" ? "green" : "orange") + '">' + esc(orderStatusLabel(order.status)) + '</span></div><p>🏪 ' + esc(shop ? shop.name : "حانوت") + ' · ' + money(Number(order.quantity || 1) * Number(product ? product.price : 0)) + '<br>📅 ' + esc(String(order.createdAt || "").slice(0, 10)) + ' · 📍 ' + esc(order.wilaya || "") + '</p><div class="khs-row-actions" style="justify-content:flex-start;margin-top:6px">' + (order.requestId ? '<button type="button" class="khs-btn khs-btn-primary" data-khs-action="chat-order" data-id="' + esc(order.id) + '">دردشة الطلب</button>' : '') + (order.status === "done" && !order.reviewId ? '<button type="button" class="khs-btn khs-btn-green" data-khs-action="chat-order" data-id="' + esc(order.id) + '">قيّم بالنجوم</button>' : '') + (shop ? '<a class="khs-btn khs-btn-soft" href="/shops/' + encodeURIComponent(shop.id) + '" data-khs-link>افتح الحانوت</a>' : '') + (product && !product.soldOut && Number(product.quantity) > 0 ? '<button type="button" class="khs-btn khs-btn-soft" data-khs-action="reorder" data-id="' + esc(product.id) + '">أعد الطلب</button>' : '') + '</div></article>';
    }).join("");
    return '<div class="khs-wrap"><section class="khs-hero"><p class="khs-eyebrow">طلباتي · كل طلباتي</p><h1>طلباتي</h1><p>تابع طلباتك من الحوانيت، وحالة كل طلب. للاستفسار راسل التاجر مباشرة.</p></section><div class="khs-list">' + cards + '</div></div>';
  }

  function uploadBox(kind, src, label, emoji) {
    const preview = src ? '<img src="' + esc(src) + '" alt="">' : '<span>' + esc(emoji || "🖼️") + '</span>';
    return '<div class="khs-upload"><div class="khs-upload-preview" data-khs-preview="' + kind + '">' + preview + '</div><div><label for="khs-file-' + kind + '">' + esc(label) + '</label><input id="khs-file-' + kind + '" type="file" accept="image/*" data-khs-image="' + kind + '"><small>اختياري. صورة واضحة JPG أو PNG، وتُضغط تلقائياً. إذا ما رفعتش صورة، نستعمل صورة حانوت افتراضية.</small></div></div>';
  }
  function renderSeller() {
    const shop = ownedShop();
    if (!shop) {
      if (getSession()) clearSession();
      return renderRegistration();
    }
    if (state.sellerView === "add") return renderProductForm(null);
    if (state.sellerView === "edit") {
      const product = findProduct(state.editingProduct);
      if (product && product.shopId === shop.id) return renderProductForm(product);
      state.sellerView = "dashboard";
    }
    if (state.sellerView === "shop") return renderShopForm(shop);
    return renderDashboard(shop);
  }
  function renderRegistration() {
    return '<div class="khs-wrap">' +
      '<section class="khs-hero"><p class="khs-eyebrow">حانوتي · بيع على خدماتي</p><h1>افتح حانوتك 🏪</h1><p>سجّل اسم حانوتك، صورته، فئته، ولايته ووصفه. حانوتك يبان مباشرة للزوار، وبعدها زيد سلعك بالصور والأسعار.</p></section>' +
      '<div class="khs-panel"><h2>معلومات الحانوت</h2><form class="khs-form" data-khs-form="create-shop">' +
        '<label class="khs-field"><span>اسم الحانوت *</span><input name="name" required maxlength="100" placeholder="مثال: حانوت النور" autocomplete="organization"></label>' +
        uploadBox("logo", state.logoDraft, "صورة الحانوت (اختياري)", "🏪") +
        '<div class="khs-two"><label class="khs-field"><span>الفئة *</span><select name="category" required>' + categoryOptions("أثاث") + '</select></label><label class="khs-field"><span>الولاية *</span><select name="wilaya" required>' + wilayaOptions("") + '</select></label></div>' +
        '<div class="khs-two"><label class="khs-field"><span>البلدية (اختياري)</span><input name="commune" maxlength="80" placeholder="مثال: وهران"></label><label class="khs-field"><span>الهاتف (خاص، لا يظهر للزوار)</span><input name="phone" inputmode="tel" autocomplete="tel" placeholder="05xxxxxxxx"></label></div>' +
        '<label class="khs-field"><span>وصف الحانوت *</span><textarea name="description" required maxlength="1200" placeholder="شنو تبيع؟ وشنو يميز حانوتك؟"></textarea></label>' +
        '<p class="khs-hint">التسجيل سريع، وحانوتك يبان مباشرة. كل تاجر يقدر يعدل حانوتو وسلعو فقط، والزبائن يشوفو الحانوت والسلع. الهاتف يبقى خاصاً ولا يظهر في الصفحة العامة.</p><p class="khs-error" data-khs-error hidden></p>' +
        '<button class="khs-btn khs-btn-primary khs-btn-block" type="submit">فتح حانوتي</button>' +
      '</form></div>' +
      '<div class="khs-banner"><div class="khs-banner-icon">🛡️</div><div class="khs-banner-copy"><strong>حانوتك آمن</strong><small>جلسة التاجر محفوظة على جهازك، وغيرك ما يقدرش يعدل حانوتك أو سلعك.</small></div></div>' +
      '</div>';
  }

  function renderShopForm(shop) {
    const photo = state.logoDraft || shopPhoto(shop);
    return '<div class="khs-wrap"><div class="khs-panel"><h2>تعديل بيانات الحانوت</h2><form class="khs-form" data-khs-form="edit-shop"><input type="hidden" name="id" value="' + esc(shop.id) + '">' +
      '<label class="khs-field"><span>اسم الحانوت *</span><input name="name" required maxlength="100" value="' + esc(shop.name) + '"></label>' +
      uploadBox("logo", photo, "تغيير صورة الحانوت", shopEmoji(shop)) +
      '<div class="khs-two"><label class="khs-field"><span>الفئة</span><select name="category">' + categoryOptions(shopCategory(shop)) + '</select></label><label class="khs-field"><span>الولاية</span><select name="wilaya" required>' + wilayaOptions(shop.wilaya) + '</select></label></div>' +
      '<div class="khs-two"><label class="khs-field"><span>البلدية (اختياري)</span><input name="commune" maxlength="80" value="' + esc(shop.commune || "") + '"></label><label class="khs-field"><span>الهاتف (خاص)</span><input name="phone" inputmode="tel" value="' + esc(shop.phone || "") + '"></label></div>' +
      '<label class="khs-field"><span>وصف الحانوت</span><textarea name="description" maxlength="1200">' + esc(shop.description || "") + '</textarea></label>' +
      '<div class="khs-two"><label class="khs-field"><span>الحالة الآن</span><select name="openNow"><option value="1"' + (shop.openNow !== false ? " selected" : "") + '>مفتوح الآن</option><option value="0"' + (shop.openNow === false ? " selected" : "") + '>مغلق الآن</option></select></label><label class="khs-field"><span>ملاحظة المواعيد</span><input name="hoursNote" maxlength="160" value="' + esc(shop.hoursNote || "") + '" placeholder="مثال: الطوارئ 24 ساعة"></label></div>' +
      '<div class="khs-two"><label class="khs-field"><span>من</span><input name="openFrom" type="time" value="' + esc(shop.openFrom || "08:00") + '"></label><label class="khs-field"><span>إلى</span><input name="openTo" type="time" value="' + esc(shop.openTo || "20:00") + '"></label></div>' +
      '<div class="khs-upload-grid"><div class="khs-upload"><div class="khs-upload-preview">' + (state.beforeDraft.length ? '<img src="' + esc(state.beforeDraft[0]) + '" alt="">' : '<span>🛠️</span>') + '</div><div><label for="khs-file-before">صور قبل العمل (حتى 3)</label><input id="khs-file-before" type="file" accept="image/*" multiple data-khs-before><small>اختياري. تظهر للزبائن كدليل على جودة العمل.</small></div></div>' +
      '<div class="khs-upload"><div class="khs-upload-preview">' + (state.afterDraft.length ? '<img src="' + esc(state.afterDraft[0]) + '" alt="">' : '<span>✨</span>') + '</div><div><label for="khs-file-after">صور بعد العمل (حتى 3)</label><input id="khs-file-after" type="file" accept="image/*" multiple data-khs-after><small>اختياري. وضّح النتيجة النهائية.</small></div></div></div>' +
      '<p class="khs-error" data-khs-error hidden></p><div class="khs-two"><button class="khs-btn khs-btn-primary" type="submit">حفظ التعديل</button><button class="khs-btn khs-btn-ghost" type="button" data-khs-action="cancel-seller">إلغاء</button></div></form></div></div>';
  }

  function productUploadBox(images, emoji) {
    const list = Array.isArray(images) ? images : [];
    return '<div class="khs-upload khs-upload-multi"><div class="khs-upload-previews" data-khs-previews="product">' +
      (list.length ? list.map(function (src, index) { return '<div class="khs-upload-thumb"><img src="' + esc(src) + '" alt=""><button type="button" data-khs-action="remove-product-image" data-index="' + index + '" aria-label="حذف الصورة">×</button></div>'; }).join("") : '<div class="khs-upload-empty">' + esc(emoji || "🛍️") + '</div>') +
      '</div><div><label for="khs-file-product">صور السلعة (حتى 5 صور)</label><input id="khs-file-product" type="file" accept="image/*" multiple data-khs-images="product"><small>صورة أولى هي الغلاف. صور واضحة JPG أو PNG وتُضغط تلقائياً.</small></div></div>';
  }
  function renderProductForm(product) {
    const editing = !!product;
    const images = state.productImages.length ? state.productImages : (product ? productImages(product) : []);
    const emoji = product ? productEmoji(product) : "🛍️";
    return '<div class="khs-wrap"><div class="khs-panel"><h2>' + (editing ? "تعديل السلعة" : "إضافة سلعة جديدة") + '</h2><form class="khs-form" data-khs-form="product"><input type="hidden" name="id" value="' + esc(editing ? product.id : "") + '">' +
      productUploadBox(images, emoji) +
      '<label class="khs-field"><span>اسم السلعة *</span><input name="name" required maxlength="120" value="' + esc(editing ? product.name : "") + '" placeholder="مثال: سماعات بلوتوث"></label>' +
      '<div class="khs-two"><label class="khs-field"><span>السعر بالدينار *</span><input name="price" type="number" min="1" step="1" required inputmode="numeric" value="' + esc(editing ? product.price : "") + '" placeholder="4500"></label><label class="khs-field"><span>السعر القديم (اختياري)</span><input name="oldPrice" type="number" min="0" step="1" inputmode="numeric" value="' + esc(editing && product.oldPrice ? product.oldPrice : "") + '" placeholder="6000"></label></div>' +
      '<div class="khs-two"><label class="khs-field"><span>الفئة *</span><select name="category" required>' + categoryOptions(editing ? product.category : CATEGORIES[0]) + '</select></label><label class="khs-field"><span>الكمية</span><input name="quantity" type="number" min="0" step="1" required inputmode="numeric" value="' + esc(editing ? product.quantity : "1") + '"></label></div>' +
      '<label class="khs-field"><span>وصف السلعة</span><textarea name="description" maxlength="1200" placeholder="اكتب التفاصيل: اللون، المقاس، الضمان...">' + esc(editing ? product.description : "") + '</textarea></label>' +
      '<label class="khs-check"><input type="checkbox" name="soldOut"' + (editing && product.soldOut ? " checked" : "") + '><span>كملت — عرضها كغير متوفرة</span></label>' +
      '<p class="khs-error" data-khs-error hidden></p><div class="khs-two"><button class="khs-btn khs-btn-primary" type="submit">حفظ السلعة</button><button class="khs-btn khs-btn-ghost" type="button" data-khs-action="cancel-seller">إلغاء</button></div></form></div></div>';
  }

  function renderDashboard(shop) {
    syncSellerOrders(shop);
    const products = productsFor(shop.id);
    const soldOut = products.filter(function (p) { return p.soldOut || Number(p.quantity) < 1; }).length;
    const orders = getOrders().filter(function (o) { return o.shopId === shop.id; });
    return '<div class="khs-wrap">' +
      '<section class="khs-panel"><div class="khs-seller-head">' + shopLogo(shop) + '<div class="khs-shop-copy"><h2 style="margin:0">' + esc(shop.name) + '</h2><div class="khs-shop-meta"><span>📍 ' + esc(shop.wilaya) + (shop.commune ? ' · ' + esc(shop.commune) : '') + '</span><span class="khs-tag green">حانوت نشط</span></div></div></div>' +
        '<div class="khs-seller-actions"><a class="khs-btn khs-btn-primary" href="/shops/' + encodeURIComponent(shop.id) + '" data-khs-link>عرض الحانوت</a><button type="button" class="khs-btn khs-btn-ghost" data-khs-action="edit-shop">تعديل الحانوت</button><button type="button" class="khs-btn khs-btn-danger" data-khs-action="logout">خروج</button></div>' +
        '<div class="khs-stats"><div class="khs-stat"><strong>' + products.length + '</strong><span>سلعة</span></div><div class="khs-stat"><strong>' + soldOut + '</strong><span>كملت</span></div><div class="khs-stat"><strong>' + orders.length + '</strong><span>طلب</span></div></div>' +
      '</section>' +
      sharePanel(shop) +
      '<section class="khs-panel"><div class="khs-section-head" style="margin:0 0 4px"><h2>سلعي</h2><button type="button" class="khs-btn khs-btn-primary" data-khs-action="add-product">+ إضافة سلعة</button></div>' +
        (products.length ? '<div class="khs-list">' + products.map(function (p) { return productRow(p); }).join("") + '</div>' : '<div class="khs-empty"><strong>ما عندكش سلع</strong><p>زيد أول سلعة باش تبان في واجهة حانوتك.</p><button type="button" class="khs-btn khs-btn-primary" data-khs-action="add-product">إضافة سلعة</button></div>') +
      '</section>' +
      '<section class="khs-panel"><div class="khs-section-head" style="margin:0 0 4px"><h2>طلبات الزبائن</h2><span>' + orders.length + '</span></div>' +
        (orders.length ? '<div class="khs-list">' + orders.slice(0, 20).map(function (o) { return orderCard(o); }).join("") + '</div>' : '<div class="khs-empty"><strong>ما كاينش طلبات بعد</strong><p>كي يطلب زبون من حانوتك، راح يبان هنا مع الهاتف والولاية والكمية.</p></div>') +
      '</section></div>';
  }
  function productRow(product) {
    const sold = product.soldOut || Number(product.quantity) < 1;
    return '<article class="khs-product-row"><div class="khs-row-thumb">' + (product.image ? '<img src="' + esc(product.image) + '" alt="">' : esc(productEmoji(product))) + '</div><div class="khs-row-copy"><strong>' + esc(product.name) + '</strong><small>' + money(product.price) + ' · ' + esc(product.category) + ' · ' + (sold ? "كملت" : "الكمية: " + Number(product.quantity)) + '</small></div><div class="khs-row-actions"><button type="button" class="khs-btn khs-btn-ghost" data-khs-action="edit-product" data-id="' + esc(product.id) + '">تعديل</button><button type="button" class="khs-btn khs-btn-soft" data-khs-action="toggle-soldout" data-id="' + esc(product.id) + '">' + (sold ? "رجع متوفر" : "كملت") + '</button><button type="button" class="khs-btn khs-btn-danger" data-khs-action="delete-product" data-id="' + esc(product.id) + '">حذف</button></div></article>';
  }
  function orderCard(order) {
    const hidden = Boolean(order.paymentRequired && !order.customerVisible);
    const status = String(order.paymentStatus || "");
    const pill = hidden ? (status === "pending" ? '<span class="khs-tag orange">إثبات بانتظار التأكيد</span>' : '<span class="khs-tag orange">الزبون مخفي</span>') : '';
    const contact = hidden
      ? '<p>👤 الزبون مخفي · 📞 الرقم مخفي<br>🔒 باش يظهر لك الزبون ورقمه، أرسل إثبات الدفع الصغير. إذا ما خلصتش، ما تنبعثش لك معلوماته.</p><div class="khs-row-actions" style="justify-content:flex-start;margin-top:6px">' + (status === "pending" ? '<span class="khs-tag orange">بانتظار تأكيد المسؤول</span>' : '<button type="button" class="khs-btn khs-btn-primary" data-khs-action="pay-order" data-id="' + esc(order.id) + '">أرسل إثبات الدفع</button>') + '</div>'
      : '<p>👤 ' + esc(order.customerName) + '<br>📍 ' + esc(order.wilaya) + (order.note ? '<br>📝 ' + esc(order.note) : '') + '<br>🔒 التواصل داخل دردشة خدماتي بلا أرقام هاتف.</p><div class="khs-row-actions" style="justify-content:flex-start;margin-top:6px">' + (order.requestId ? '<button type="button" class="khs-btn khs-btn-primary" data-khs-action="chat-order" data-id="' + esc(order.id) + '">دردشة</button>' : '') + (order.status === "done" ? '' : '<button type="button" class="khs-btn khs-btn-soft" data-khs-action="mark-order" data-id="' + esc(order.id) + '">تم</button>') + '</div>';
    return '<article class="khs-order-card"><div class="khs-order-head"><strong>' + esc(order.productName || "طلب") + ' · ' + Number(order.quantity || 1) + ' قطعة</strong><span class="khs-tag ' + (order.status === "done" ? "green" : "orange") + '">' + esc(orderStatusLabel(order.status)) + '</span>' + pill + '</div>' + contact + '</article>';
  }

  function onClick(event) {
    const link = event.target.closest("a[data-khs-link]");
    if (link && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      const href = link.getAttribute("href") || "/shops";
      if (href.charAt(0) === "/") navigate(href);
      else location.href = href;
      return;
    }
    const card = event.target.closest("article.khs-shop-card");
    if (card && !event.target.closest("button, a")) {
      const link = card.querySelector('a[href^="/shops/"]');
      if (link) { event.preventDefault(); navigate(link.getAttribute("href")); return; }
    }
    const button = event.target.closest("[data-khs-action]");
    if (!button) return;
    const action = button.getAttribute("data-khs-action");
    const id = button.getAttribute("data-id") || "";
    if (action === "back") { event.preventDefault(); goBack(); return; }
    if (action === "bg-panel") { event.preventDefault(); state.bgOpen = !state.bgOpen; requestRender(); return; }
    if (action === "bg-close") { event.preventDefault(); state.bgOpen = false; requestRender(); return; }
    if (action === "bg-choose") {
      event.preventDefault();
      const scene = button.getAttribute("data-scene") || "market";
      try {
        localStorage.setItem(SHOP_BG_KEY, scene);
        localStorage.setItem(SHOP_BG_MANUAL_KEY, "1");
        localStorage.setItem(SHOP_BG_AUTO_KEY, "0");
      } catch (_error) { /* ignore */ }
      document.body.dataset.khBg = scene;
      document.documentElement.dataset.khBg = scene;
      setShopSkyScene(scene);
      document.dispatchEvent(new CustomEvent("khadamati:backgroundchange", { detail: { id: scene, auto: false } }));
      requestRender();
      toast("تحفظت الخلفية على جهازك.", "ok");
      return;
    }
    if (action === "bg-auto") {
      event.preventDefault();
      if (shopBgStopped() || shopBgManual()) {
        try { localStorage.removeItem(SHOP_BG_MANUAL_KEY); localStorage.setItem(SHOP_BG_AUTO_KEY, "1"); } catch (_error) { /* ignore */ }
      } else {
        try { localStorage.setItem(SHOP_BG_AUTO_KEY, "0"); } catch (_error) { /* ignore */ }
      }
      syncShopSkyMode();
      requestRender();
      toast(shopBgStopped() ? "توقف التبديل التلقائي." : "رجع التبديل التلقائي كل 5 ثواني.", "ok");
      return;
    }
    if (action === "bg-reset") {
      event.preventDefault();
      try {
        localStorage.removeItem(SHOP_BG_KEY);
        localStorage.removeItem(SHOP_BG_MANUAL_KEY);
        localStorage.setItem(SHOP_BG_AUTO_KEY, "1");
      } catch (_error) { /* ignore */ }
      document.body.dataset.khBg = "original";
      document.documentElement.dataset.khBg = "original";
      setShopSkyScene("market");
      startShopSkyRotation();
      document.dispatchEvent(new CustomEvent("khadamati:backgroundchange", { detail: { id: "original", auto: true } }));
      requestRender();
      toast("رجعت الخلفية الأصلية والتبديل شغّال.", "ok");
      return;
    }
    if (action === "shops" || action === "seller") { event.preventDefault(); navigate(action === "seller" ? "/my-shop" : "/shops"); return; }
    if (action === "category") { event.preventDefault(); state.category = button.getAttribute("data-category") || ""; requestRender(); return; }
    if (action === "clear-filters") { event.preventDefault(); state.search = ""; state.shopSearch = ""; state.category = ""; requestRender(); return; }
    if (action === "scroll-products") { event.preventDefault(); const target = document.getElementById("khs-shop-products"); if (target) target.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (action === "toggle-favorite") {
      event.preventDefault();
      const active = toggleFavorite(id);
      button.classList.toggle("is-active", active);
      button.textContent = active ? "♥" : "♡";
      button.setAttribute("aria-label", active ? "تحيد من المفضلة" : "زيد للمفضلة");
      toast(active ? "تزادت في المفضلة ♥" : "تحيدت من المفضلة", "ok");
      return;
    }
    if (action === "product-photo") {
      event.preventDefault();
      const src = button.getAttribute("data-src") || "";
      const main = document.getElementById("khs-main-product-photo");
      if (main && src) main.src = src;
      const strip = button.parentElement;
      if (strip) strip.querySelectorAll(".khs-product-thumb").forEach(function (thumb) { thumb.classList.toggle("is-active", thumb === button); });
      return;
    }
    if (action === "remove-product-image") {
      event.preventDefault();
      const index = Number(button.getAttribute("data-index") || -1);
      if (index >= 0) state.productImages = state.productImages.filter(function (_src, i) { return i !== index; });
      requestRender();
      return;
    }
    if (action === "open-order") { event.preventDefault(); state.orderOpen = true; state.orderSuccess = null; requestRender(); return; }
    if (action === "add-cart") {
      event.preventDefault();
      const product = findProduct(id);
      if (!product || product.soldOut || Number(product.quantity) < 1) { toast("هذي السلعة كملت.", "error"); return; }
      addToCart(product); return;
    }
    if (action === "cart-inc" || action === "cart-dec" || action === "cart-remove") {
      event.preventDefault();
      const product = findProduct(id);
      const cart = getCart();
      const line = cart.find(function (item) { return item.id === id; });
      if (!line) return;
      if (action === "cart-remove") {
        saveCart(cart.filter(function (item) { return item.id !== id; }));
      } else {
        line.quantity = action === "cart-inc" ? Math.min(Number(product ? product.quantity : 99), Number(line.quantity) + 1) : Math.max(0, Number(line.quantity) - 1);
        saveCart(cart.filter(function (item) { return Number(item.quantity) > 0; }));
      }
      requestRender(); return;
    }
    if (action === "reorder") {
      event.preventDefault();
      const product = findProduct(id);
      if (product) addToCart(product);
      return;
    }
    if (action === "close-order") { event.preventDefault(); state.orderOpen = false; requestRender(); return; }
    if (action === "add-product") {
      event.preventDefault();
      if (!ownedShop()) { toast("سجّل حانوتك الأول باش تزيد سلع.", "error"); return; }
      state.sellerView = "add"; state.editingProduct = ""; state.productImage = ""; state.productImages = []; requestRender(); return;
    }
    if (action === "edit-product") {
      event.preventDefault();
      const product = findProduct(id);
      if (!product || !ownedShop()) { toast("ما عندكش صلاحية تعدل هذي السلعة.", "error"); return; }
      state.sellerView = "edit"; state.editingProduct = product.id; state.productImage = product.image || ""; state.productImages = productImages(product); requestRender(); return;
    }
    if (action === "delete-product") {
      event.preventDefault();
      if (!ownedShop()) { toast("ما عندكش صلاحية تحذف هذي السلعة.", "error"); return; }
      state.confirm = { type: "delete-product", id: id }; requestRender(); return;
    }
    if (action === "toggle-soldout") {
      event.preventDefault();
      const shop = ownedShop();
      const product = findProduct(id);
      if (!shop || !product || product.shopId !== shop.id) { toast("ما عندكش صلاحية تعدل هذي السلعة.", "error"); return; }
      product.soldOut = !product.soldOut;
      if (!product.soldOut && Number(product.quantity) < 1) product.quantity = 1;
      saveProducts(getProducts().map(function (p) { return p.id === product.id ? product : p; }));
      syncProduct(product, false);
      toast(product.soldOut ? "السلعة ولّات «كملت»." : "السلعة رجعت متوفرة.", "ok");
      requestRender(); return;
    }
    if (action === "edit-shop") { event.preventDefault(); const shop = ownedShop(); if (!shop) return; state.logoDraft = shop.logo || ""; state.beforeDraft = (shop.beforePhotos || []).slice(); state.afterDraft = (shop.afterPhotos || []).slice(); state.sellerView = "shop"; requestRender(); return; }
    if (action === "cancel-seller") { event.preventDefault(); state.sellerView = "dashboard"; state.editingProduct = ""; state.productImage = ""; state.productImages = []; state.logoDraft = ""; state.beforeDraft = []; state.afterDraft = []; requestRender(); return; }
    if (action === "logout") { event.preventDefault(); state.confirm = { type: "logout" }; requestRender(); return; }
    if (action === "pay-order") {
      event.preventDefault();
      const shop = ownedShop();
      const session = getSession();
      const order = getOrders().find(function (o) { return String(o.id) === String(id); });
      if (!shop || !session || !order || order.shopId !== shop.id) { toast("ما عندكش صلاحية.", "error"); return; }
      if (window.KhGrowth && window.KhGrowth.openPayment) {
        window.KhGrowth.openPayment({ shopId: shop.id, orderId: order.id, token: session.token, amount: order.feeDzd || feeStatus.smallFeeDzd, paymentMethod: order.paymentMethod || feeStatus.paymentMethod });
      } else { toast("تعذّر فتح صفحة الدفع. عاود تحميل الصفحة.", "error"); }
      return;
    }
    if (action === "chat-order") {
      event.preventDefault();
      const order = getOrders().find(function (o) { return String(o.id) === String(id) || String(o.requestId) === String(id); });
      if (order) openOrderChat(order);
      return;
    }
    if (action === "mark-order") {
      event.preventDefault();
      const shop = ownedShop();
      if (!shop) { toast("ما عندكش صلاحية.", "error"); return; }
      const orders = getOrders().map(function (o) { return o.id === id && o.shopId === shop.id ? Object.assign({}, o, { status: "done" }) : o; });
      saveOrders(orders);
      const session = getSession();
      if (session) fetch("/api/shops/" + encodeURIComponent(shop.id) + "/orders/" + encodeURIComponent(id) + "/complete", { method: "POST", headers: { "content-type": "application/json", "x-shop-token": session.token }, body: "{}" }).catch(function () {});
      toast("تم تعليم الطلب كمنجز.", "ok"); requestRender(); return;
    }
    if (action === "confirm-yes") {
      event.preventDefault();
      const c = state.confirm;
      if (c && c.type === "delete-product") {
        const shop = ownedShop();
        const product = findProduct(c.id);
        if (shop && product && product.shopId === shop.id) {
          saveProducts(getProducts().filter(function (p) { return p.id !== product.id; }));
          syncProductDelete(shop.id, product.id);
          toast("تحذفت السلعة.", "ok");
        }
      } else if (c && c.type === "logout") {
        clearSession();
        state.sellerView = "dashboard";
        toast("خرجت من حانوتي. الحانوت والسلع باقين محفوظين.", "ok");
      }
      state.confirm = null; requestRender(); return;
    }
    if (action === "confirm-no") { event.preventDefault(); state.confirm = null; requestRender(); return; }
  }

  function onSubmit(event) {
    const form = event.target.closest("form[data-khs-form]");
    if (!form) return;
    event.preventDefault();
    clearFormError(form);
    const data = {};
    new FormData(form).forEach(function (value, key) { data[key] = value; });
    const kind = form.getAttribute("data-khs-form");
    if (kind === "search") { state.search = String(data.q || ""); requestRender(); return; }
    if (kind === "shop-search") { state.shopSearch = String(data.q || ""); requestRender(); return; }
    if (kind === "create-shop") {
      const name = String(data.name || "").trim();
      const wilaya = String(data.wilaya || "").trim();
      const category = String(data.category || "").trim();
      const description = String(data.description || "").trim();
      const phone = String(data.phone || "").trim();
      if (!name) { formError(form, "اكتب اسم الحانوت."); return; }
      if (!category) { formError(form, "اختار فئة الحانوت."); return; }
      if (!wilaya) { formError(form, "اختار الولاية."); return; }
      if (!description) { formError(form, "اكتب وصف الحانوت."); return; }
      const token = newToken();
      const shop = {
        id: newId("shop"), name: name, photo: state.logoDraft || "", logo: state.logoDraft || "", emoji: "🏪",
        category: category, wilaya: wilaya, commune: String(data.commune || "").trim(), phone: phone,
        whatsapp: phone, description: description, rating: 5, reviewCount: 0,
        ownerTokenHash: hashToken(token), demo: false, createdAt: new Date().toISOString()
      };
      saveShops([shop].concat(getShops()));
      setSession({ shopId: shop.id, token: token });
      syncCreateShop(shop, token);
      state.logoDraft = "";
      state.productImages = [];
      state.sellerView = "dashboard";
      requestRender();
      toast("تبارك الله! حانوتك تفتح. زيد أول سلعة.", "ok");
      return;
    }
    if (kind === "edit-shop") {
      const shop = ownedShop();
      if (!shop) { formError(form, "ما عندكش صلاحية تعدل هاد الحانوت."); return; }
      const name = String(data.name || "").trim();
      if (!name) { formError(form, "اكتب اسم الحانوت."); return; }
      shop.name = name;
      shop.category = String(data.category || shopCategory(shop)).trim();
      shop.wilaya = String(data.wilaya || shop.wilaya).trim();
      shop.commune = String(data.commune || "").trim();
      shop.phone = String(data.phone || "").trim();
      shop.whatsapp = shop.phone;
      shop.description = String(data.description || "").trim();
      shop.openNow = String(data.openNow || "1") !== "0";
      shop.openFrom = String(data.openFrom || shop.openFrom || "08:00");
      shop.openTo = String(data.openTo || shop.openTo || "20:00");
      shop.hoursNote = String(data.hoursNote || "").trim();
      if (state.beforeDraft.length) shop.beforePhotos = state.beforeDraft.slice(0, 6);
      if (state.afterDraft.length) shop.afterPhotos = state.afterDraft.slice(0, 6);
      shop.trusted = Boolean((shop.photo || shop.logo || (shop.beforePhotos || []).length) && String(shop.description || "").length >= 12 && Number(shop.rating || 0) >= 4.5 && Number(shop.reviewCount || 0) >= 3);
      if (state.logoDraft) { shop.photo = state.logoDraft; shop.logo = state.logoDraft; }
      saveShops(getShops().map(function (s) { return s.id === shop.id ? shop : s; }));
      syncShop(shop);
      state.logoDraft = ""; state.beforeDraft = []; state.afterDraft = [];
      state.sellerView = "dashboard";
      requestRender();
      toast("تحفظت معلومات الحانوت.", "ok");
      return;
    }
    if (kind === "product") {
      const shop = ownedShop();
      if (!shop) { formError(form, "ما عندكش صلاحية."); return; }
      const name = String(data.name || "").trim();
      const price = Number(data.price || 0);
      const quantity = Math.max(0, Number(data.quantity || 0));
      if (!name) { formError(form, "اكتب اسم السلعة."); return; }
      if (!(price > 0)) { formError(form, "اكتب سعر صحيح بالدينار."); return; }
      const editing = !!data.id;
      const old = editing ? findProduct(data.id) : null;
      if (editing && (!old || old.shopId !== shop.id)) { formError(form, "ما عندكش صلاحية تعدل هذي السلعة."); return; }
      const images = state.productImages.length ? state.productImages.slice(0, 5) : (old ? productImages(old) : []);
      const product = {
        id: editing ? old.id : newId("product"), shopId: shop.id, name: name, price: price,
        oldPrice: Number(data.oldPrice || 0) > price ? Number(data.oldPrice) : null,
        description: String(data.description || "").trim(), category: String(data.category || "أخرى"),
        quantity: quantity, soldOut: data.soldOut === "on" || quantity < 1,
        image: images[0] || "", images: images, emoji: productEmoji({ category: data.category }), createdAt: (old && old.createdAt) || new Date().toISOString()
      };
      const products = getProducts();
      saveProducts(editing ? products.map(function (p) { return p.id === product.id ? product : p; }) : [product].concat(products));
      syncProduct(product, !editing);
      state.sellerView = "dashboard"; state.editingProduct = ""; state.productImages = [];
      requestRender();
      toast(editing ? "تحفظت السلعة." : "تزادت السلعة في حانوتك.", "ok");
      return;
    }

    if (kind === "cart-order") {
      const lines = cartLines();
      if (!lines.length) { formError(form, "السلة فارغة."); return; }
      const customerName = String(data.customerName || "").trim();
      const phone = String(data.phone || "").trim();
      const wilaya = String(data.wilaya || "").trim();
      if (!customerName) { formError(form, "اكتب اسمك الكامل."); return; }
      if (digits(phone).length < 8) { formError(form, "اكتب رقم هاتف صحيح."); return; }
      if (!wilaya) { formError(form, "اختار الولاية."); return; }
      const created = [];
      const products = getProducts();
      lines.forEach(function (line) {
        const product = line.product;
        if (!product || product.soldOut || Number(product.quantity) < 1) return;
        const quantity = Math.max(1, Math.min(Number(line.item.quantity || 1), Number(product.quantity)));
        const order = {
          id: newId("order"), shopId: line.shop.id, productId: product.id, productName: product.name,
          customerName: customerName, phone: phone, wilaya: wilaya, quantity: quantity,
          note: String(data.note || "").trim(), status: "new", ...orderPaymentFields(), createdAt: new Date().toISOString()
        };
        created.push(order);
        product.quantity = Math.max(0, Number(product.quantity) - quantity);
        if (product.quantity < 1) product.soldOut = true;
        syncOrder(order);
      });
      if (!created.length) { formError(form, "السلع اللي في السلة ما بقاتش متوفرة."); return; }
      saveOrders(created.concat(getOrders()));
      saveProducts(products);
      write(KEYS.customer, { name: customerName, phone: phone, wilaya: wilaya });
      saveCart([]);
      state.cartSuccess = { ids: created.map(function (order) { return order.id; }) };
      requestRender();
      toast("وصل الطلب للتاجر ✅", "ok");
      return;
    }
    if (kind === "order") {
      const product = findProduct(data.productId);
      const shop = product ? findShop(product.shopId) : null;
      if (!product || !shop) { formError(form, "السلعة ما بقاتش متوفرة."); return; }
      if (product.soldOut || Number(product.quantity) < 1) { formError(form, "هذي السلعة كملت."); return; }
      const customerName = String(data.customerName || "").trim();
      const phone = String(data.phone || "").trim();
      const wilaya = String(data.wilaya || "").trim();
      const quantity = Math.max(1, Math.min(Number(data.quantity || 1), Number(product.quantity)));
      if (!customerName) { formError(form, "اكتب اسمك الكامل."); return; }
      if (digits(phone).length < 8) { formError(form, "اكتب رقم هاتف صحيح."); return; }
      if (!wilaya) { formError(form, "اختار الولاية."); return; }
      const order = {
        id: newId("order"), shopId: shop.id, productId: product.id, productName: product.name,
        customerName: customerName, phone: phone, wilaya: wilaya, quantity: quantity,
        note: String(data.note || "").trim(), status: "new", ...orderPaymentFields(), createdAt: new Date().toISOString()
      };
      saveOrders([order].concat(getOrders()));
      product.quantity = Math.max(0, Number(product.quantity) - quantity);
      if (product.quantity < 1) product.soldOut = true;
      saveProducts(getProducts().map(function (p) { return p.id === product.id ? product : p; }));
      write(KEYS.customer, { name: customerName, phone: phone, wilaya: wilaya });
      syncOrder(order);
      state.orderOpen = false;
      state.orderSuccess = order;
      requestRender();
      toast("وصل الطلب للتاجر ✅", "ok");
      return;
    }
  }

  async function onChange(event) {
    const evidence = event.target.closest("input[data-khs-before], input[data-khs-after]");
    if (evidence) {
      const kind = evidence.hasAttribute("data-khs-before") ? "beforeDraft" : "afterDraft";
      const files = Array.from(evidence.files || []).slice(0, 3);
      if (!files.length) return;
      try {
        const current = state[kind].slice();
        for (const file of files) { if (current.length >= 3) break; current.push(await readImage(file, 900)); }
        state[kind] = current;
        requestRender();
      } catch (_error) { toast("ما قدرناش نقراو الصورة. جرّب صورة JPG أو PNG.", "error"); }
      return;
    }
    const multi = event.target.closest("input[data-khs-images]");
    if (multi) {
      const files = Array.from(multi.files || []).slice(0, 5);
      if (!files.length) return;
      try {
        const current = state.productImages.slice();
        for (const file of files) {
          if (current.length >= 5) break;
          current.push(await readImage(file, 900));
        }
        state.productImages = current;
        const box = document.querySelector('[data-khs-previews="product"]');
        if (box) box.innerHTML = current.map(function (src, index) { return '<div class="khs-upload-thumb"><img src="' + esc(src) + '" alt=""><button type="button" data-khs-action="remove-product-image" data-index="' + index + '" aria-label="حذف الصورة">×</button></div>'; }).join("");
      } catch (_error) {
        toast("ما قدرناش نقراو الصورة. جرّب صورة JPG أو PNG.", "error");
      }
      return;
    }
    const input = event.target.closest("input[data-khs-image]");
    if (!input) return;
    const file = input.files && input.files[0];
    if (!file) return;
    const kind = input.getAttribute("data-khs-image");
    try {
      const data = await readImage(file, kind === "logo" ? 900 : 900);
      if (kind === "logo") state.logoDraft = data;
      else state.productImage = data;
      const preview = document.querySelector('[data-khs-preview="' + kind + '"]');
      if (preview) preview.innerHTML = '<img src="' + esc(data) + '" alt="">';
    } catch (_error) {
      toast("ما قدرناش نقراو الصورة. جرّب صورة JPG أو PNG.", "error");
    }
  }

  function boot() {
    ensureDemo();
    ensureHomeCard();
    routeTick();
    hydrateRemote();
    document.addEventListener("click", onClick);
    document.addEventListener("submit", onSubmit);
    document.addEventListener("change", onChange);
    window.addEventListener("popstate", routeTick);
    window.setInterval(function () { routeTick(); ensureHomeCard(); }, 600);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
