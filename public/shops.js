/* Khadamati Shops / الحوانيت — customer shop windows + seller حانوتي dashboard. */
(function () {
  "use strict";

  const CATEGORIES = ["هواتف وإكسسوارات", "ملابس", "أحذية", "مطبخ", "سيارات", "مواد غذائية", "أخرى"];
  const WILAYAS = ["أدرار","الشلف","الأغواط","أم البواقي","باتنة","بجاية","بسكرة","بشار","البليدة","البويرة","تمنراست","تبسة","تلمسان","تيارت","تيزي وزو","الجزائر","الجلفة","جيجل","سطيف","سعيدة","سكيكدة","سيدي بلعباس","عنابة","قالمة","قسنطينة","المدية","مستغانم","المسيلة","معسكر","ورقلة","وهران","البيض","إليزي","برج بوعريريج","بومرداس","الطارف","تندوف","تيسمسيلت","الوادي","خنشلة","سوق أهراس","تيبازة","ميلة","عين الدفلى","النعامة","عين تموشنت","غرداية","غليزان","تيميمون","برج باجي مختار","أولاد جلال","بني عباس","عين صالح","عين قزام","تقرت","جانت","المغير","المنيعة"];
  const KEYS = {
    shops: "khadamati.shops.v1",
    products: "khadamati.shop-products.v1",
    orders: "khadamati.shop-orders.v1",
    session: "khadamati.shop-session.v1",
    seed: "khadamati.shops.seeded.v1",
    customer: "khadamati.shop-customer.v1",
    cart: "khadamati.shop-cart.v1"
  };
  let feeStatus = { smallFeeEnabled: false, smallFeeDzd: 100, paymentMethod: "BaridiMob / CCP" };
  fetch("/api/growth/fee").then(function (r) { return r.json(); }).then(function (data) {
    if (data) feeStatus = Object.assign(feeStatus, data);
  }).catch(function () {});
  const state = {
    routeKey: "",
    search: "",
    category: "",
    sellerView: "dashboard",
    editingProduct: "",
    productImage: "",
    logoDraft: "",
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
  function getShops() { ensureDemo(); const list = read(KEYS.shops, []); return Array.isArray(list) ? list : []; }
  function getProducts() { ensureDemo(); const list = read(KEYS.products, []); return Array.isArray(list) ? list : []; }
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
    api("/api/shops/" + encodeURIComponent(order.shopId) + "/orders", { method: "POST", body: order }).catch(function () {});
  }
  function hydrateRemote() {
    if (window.__khShopsRemoteTried) return;
    window.__khShopsRemoteTried = true;
    api("/api/shops").then(function (data) {
      const remote = data && Array.isArray(data.shops) ? data.shops : [];
      if (!remote.length) return;
      const shops = getShops();
      let changed = false;
      remote.forEach(function (shop) {
        if (!shops.some(function (s) { return s.id === shop.id; })) {
          shops.push(Object.assign({}, shop, { remote: true }));
          changed = true;
        }
      });
      if (changed) saveShops(shops);
      return Promise.all(remote.slice(0, 8).map(function (shop) {
        return api("/api/shops/" + encodeURIComponent(shop.id)).then(function (detail) {
          if (!detail || !Array.isArray(detail.products)) return;
          const products = getProducts();
          detail.products.forEach(function (product) {
            if (!products.some(function (p) { return p.id === product.id; })) products.push(product);
          });
          saveProducts(products);
        }).catch(function () {});
      })).then(function () {
        if (routeInfo()) requestRender();
      });
    }).catch(function () {});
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
    const existing = document.getElementById("khadamati-shops-home");
    const onHome = location.pathname === "/" || location.pathname === "";
    const main = document.querySelector("main");
    if (!onHome || !main) { if (existing) existing.remove(); return; }
    if (existing && existing.isConnected) return;
    const c = homeCopy();
    const section = document.createElement("section");
    section.id = "khadamati-shops-home";
    section.setAttribute("aria-label", c.title);
    section.innerHTML = '<div class="khs-home-card">' +
      '<div class="khs-home-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M9 13h6"/></svg></div>' +
      '<div class="khs-home-copy"><span>' + esc(c.eyebrow) + '</span><strong>' + esc(c.title) + '</strong><p>' + esc(c.sub) + '</p><small>' + esc(c.note) + '</small></div>' +
      '<div class="khs-home-actions"><a href="/shops" data-khs-link class="khs-btn khs-btn-primary">' + esc(c.browse) + '</a><a href="/my-shop" data-khs-link class="khs-btn khs-btn-ghost">' + esc(c.seller) + '</a></div>' +
      '</div>';
    const target = document.getElementById("khadamati-home-assistants");
    if (target && target.parentElement === main) main.insertBefore(section, target.nextSibling);
    else main.appendChild(section);
  }

  function topBar(info) {
    const isSeller = info.view === "seller";
    const isProduct = info.view === "product";
    const isShop = info.view === "shop";
    const title = isSeller ? "حانوتي" : isProduct ? "تفاصيل السلعة" : isShop ? "واجهة الحانوت" : info.view === "cart" ? "سلة الطلبات" : info.view === "orders" ? "طلباتي" : "الحوانيت";
    const sub = isSeller ? "إدارة حانوتك وسلعك وطلبات الزبائن" : isProduct ? "اطلب، اتصل، أو راسل التاجر" : isShop ? "واجهة الحانوت والمنتجات" : info.view === "cart" ? "راجع سلعك وأكّد الطلب" : info.view === "orders" ? "طلباتك وحالة كل طلب" : "سوق الحوانيت في خدماتي";
    const action = isSeller
      ? '<a href="/shops" data-khs-link class="khs-top-action">الحوانيت</a>'
      : '<a href="/my-shop" data-khs-link class="khs-top-action">حانوتي</a>';
    const cart = '<a href="/cart" data-khs-link class="khs-top-action">🛒 السلة (' + cartCount() + ')</a>';
    return '<header class="khs-top"><button type="button" class="khs-top-back" data-khs-action="back" aria-label="رجوع">→</button><div class="khs-top-title"><strong>' + title + '</strong><small>' + sub + '</small></div><div class="khs-top-actions">' + cart + action + '</div></header>';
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
    page.innerHTML = topBar(info) + body + confirmMarkup();
    hydrateShare();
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
      ensureHomeCard();
      return;
    }
    if (info.key !== state.routeKey) {
      state.routeKey = info.key;
      state.search = "";
      state.category = "";
      state.sellerView = "dashboard";
      state.editingProduct = "";
      state.productImage = "";
      state.logoDraft = "";
      state.orderOpen = false;
      state.orderSuccess = null;
      state.cartSuccess = null;
      state.confirm = null;
      window.scrollTo(0, 0);
    }
    const page = ensurePage();
    if (page.dataset.key !== info.key || state.needsRender) render(info);
    try {
      if (info.view === "seller") document.title = "حانوتي · خدماتي";
      else if (info.view === "cart") document.title = "سلة الطلبات · خدماتي";
      else if (info.view === "orders") document.title = "طلباتي · خدماتي";
      else if (info.view === "product") {
        const product = findProduct(info.productId);
        document.title = (product ? product.name : "السلعة") + " · خدماتي";
      } else if (info.view === "shop") {
        const shop = findShop(info.shopId);
        document.title = (shop ? shop.name : "الحانوت") + " · خدماتي";
        updateShopMeta(shop);
      } else document.title = "الحوانيت · خدماتي";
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
    const categories = Array.from(new Set(products.map(function (p) { return p.category; }))).slice(0, 3);
    const matched = matchingProduct(shop, state.search);
    return '<article class="khs-shop-card">' +
      '<div class="khs-shop-main">' +
        '<a href="/shops/' + encodeURIComponent(shop.id) + '" data-khs-link aria-label="' + esc(shop.name) + '">' + shopLogo(shop) + '</a>' +
        '<div class="khs-shop-copy"><h3><a href="/shops/' + encodeURIComponent(shop.id) + '" data-khs-link>' + esc(shop.name) + '</a></h3>' +
          '<div class="khs-shop-meta"><span>📍 ' + esc(shop.wilaya) + (shop.commune ? ' · ' + esc(shop.commune) : '') + '</span><span>🛒 ' + products.length + ' سلعة</span></div>' +
          '<p class="khs-shop-desc">' + esc(shop.description || "حانوت على خدماتي") + '</p>' +
          '<div class="khs-shop-tags">' + categories.map(function (c) { return '<span class="khs-tag orange">' + esc(c) + '</span>'; }).join("") + (matched ? '<span class="khs-tag green">منتج مطابق: ' + esc(matched.name) + '</span>' : '') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="khs-shop-actions"><a href="/shops/' + encodeURIComponent(shop.id) + '" data-khs-link class="khs-btn khs-btn-primary">افتح الحانوت</a><a href="' + telHref(shop.phone) + '" class="khs-btn khs-btn-ghost">اتصال</a></div>' +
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
    const title = shop.name + " · خدماتي";
    const text = (shop.description || (shop.name + " — حانوت على خدماتي"));
    return '<section class="khs-share-panel" data-share-root data-share-url="' + esc(url) + '" data-share-title="' + esc(title) + '" data-share-text="' + esc(text) + '">' +
      '<h2>شارك الحانوت ورمز QR</h2>' +
      '<p>شارك رابط الحانوت مع صاحبك، أو خلّيه يمسح الرمز ويوصل مباشرة.</p>' +
      '<div class="khs-share-grid">' +
        '<div>' +
          '<div class="khs-share-url"><div class="khs-share-url-text" dir="ltr" data-share-url-input data-share-display="' + esc(displayUrl) + '" aria-label="رابط مشاركة الحانوت">' + esc(displayUrl) + '</div><button type="button" data-share-copy>نسخ</button></div>' +
          '<div class="khs-share-buttons">' +
            '<a class="is-wa" href="#" target="_blank" rel="noopener" data-share-platform="whatsapp">واتساب</a>' +
            '<a class="is-fb" href="#" target="_blank" rel="noopener" data-share-platform="facebook">فيسبوك</a>' +
            '<button type="button" data-share-native>مشاركة</button>' +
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
    document.title = shop.name + " · خدماتي";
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
      const haystack = (shop.name + " " + shop.wilaya + " " + shop.commune + " " + (shop.description || "") + " " + products.map(function (p) { return p.name + " " + p.category; }).join(" ")).toLowerCase();
      return categoryOk && (!q || haystack.includes(q.toLowerCase()));
    });
    return '<div class="khs-wrap">' +
      '<section class="khs-hero"><p class="khs-eyebrow">سوق خدماتي · حوانيت الجزائر</p><h1>الحوانيت</h1><p>تسوّق من حوانيت الجزائر، ابحث على حانوت أو سلعة، واطلب مباشرة من التاجر. وإذا حبيت تبيع، افتح حانوتك مجاناً.</p><div class="khs-hero-actions"><a href="/my-shop" data-khs-link class="khs-btn khs-btn-primary">افتح حانوتك</a><a href="#khs-shops-list" class="khs-btn khs-btn-ghost">تصفح الحوانيت</a></div></section>' +
      '<form class="khs-search" data-khs-form="search"><input name="q" value="' + esc(q) + '" placeholder="ابحث عن حانوت أو سلعة..." aria-label="ابحث عن حانوت أو سلعة" /><button class="khs-btn khs-btn-primary" type="submit">بحث</button></form>' +
      categoryChips(state.category) +
      '<div id="khs-shops-list" class="khs-section-head"><h2>' + (q || state.category ? "نتائج البحث" : "كل الحوانيت") + '</h2><span>' + shops.length + ' حانوت</span></div>' +
      (shops.length ? '<div class="khs-grid">' + shops.map(shopCard).join("") + '</div>' : '<div class="khs-empty"><strong>ما لقيناش حوانيت</strong><p>جرّب كلمة أخرى أو اختار فئة مختلفة.</p><button type="button" class="khs-btn khs-btn-soft" data-khs-action="clear-filters">مسح البحث</button></div>') +
      '<div class="khs-banner"><div class="khs-banner-icon">🏪</div><div class="khs-banner-copy"><strong>عندك سلعة للبيع؟</strong><small>افتح حانوتك مجاناً، زيد سلعك بالصور والأسعار، واستقبل طلبات الزبائن.</small></div><a href="/my-shop" data-khs-link class="khs-btn khs-btn-primary">حانوتي</a></div>' +
      '</div>';
  }

  function renderShop(info) {
    const shop = findShop(info.shopId);
    if (!shop) return '<div class="khs-wrap"><div class="khs-empty"><strong>الحانوت غير موجود</strong><p>يمكن التاجر حذفه أو الرابط قديم.</p><a href="/shops" data-khs-link class="khs-btn khs-btn-primary">كل الحوانيت</a></div></div>';
    const products = productsFor(shop.id).filter(function (p) { return !state.category || p.category === state.category; });
    return '<div class="khs-wrap">' +
      '<section class="khs-shop-hero">' + shopLogo(shop) + '<div class="khs-shop-copy"><h1>' + esc(shop.name) + '</h1><div class="khs-shop-meta"><span>📍 ' + esc(shop.wilaya) + (shop.commune ? ' · ' + esc(shop.commune) : '') + '</span><span>🛒 ' + productsFor(shop.id).length + ' سلعة</span></div><p>' + esc(shop.description || "حانوت على خدماتي") + '</p><div class="khs-contact-row"><a class="khs-btn khs-btn-green" href="' + waHref(shop.whatsapp || shop.phone, "سلام، شفت حانوتك في خدماتي") + '" target="_blank" rel="noopener">واتساب</a><a class="khs-btn khs-btn-ghost" href="' + telHref(shop.phone) + '">اتصال</a>' + (isOwner(shop) ? '<a class="khs-btn khs-btn-soft" href="/my-shop" data-khs-link>إدارة الحانوت</a>' : '') + '</div></div></section>' +
      sharePanel(shop) +
      categoryChips(state.category) +
      '<div class="khs-section-head"><h2>واجهة السلع</h2><span>' + products.length + ' سلعة</span></div>' +
      (products.length ? '<div class="khs-product-grid">' + products.map(function (p) { return productCard(p); }).join("") + '</div>' : '<div class="khs-empty"><strong>ما كاينش سلع في هذي الفئة</strong><p>جرّب فئة أخرى أو شوف كل السلع.</p><button type="button" class="khs-btn khs-btn-soft" data-khs-action="clear-filters">كل السلع</button></div>') +
      '</div>';
  }
  function productCard(product) {
    return '<article class="khs-product-card">' +
      '<a href="/shops/' + encodeURIComponent(product.shopId) + '/product/' + encodeURIComponent(product.id) + '" data-khs-link>' + productMedia(product, false) + '</a>' +
      '<div class="khs-product-body"><h3><a href="/shops/' + encodeURIComponent(product.shopId) + '/product/' + encodeURIComponent(product.id) + '" data-khs-link>' + esc(product.name) + '</a></h3>' +
        '<div class="khs-product-price"><span class="khs-price">' + money(product.price) + '</span>' + (product.oldPrice ? '<span class="khs-old-price">' + money(product.oldPrice) + '</span>' : '') + '</div>' +
        '<div class="khs-product-meta">' + esc(product.category) + ' · ' + (product.soldOut || product.quantity < 1 ? "كملت" : "متوفر") + '</div>' +
        '<a class="khs-btn khs-btn-soft" href="/shops/' + encodeURIComponent(product.shopId) + '/product/' + encodeURIComponent(product.id) + '" data-khs-link>' + (product.soldOut || product.quantity < 1 ? "شوف التفاصيل" : "اطلب الآن") + '</a>' +
        (product.soldOut || product.quantity < 1 ? '' : '<button type="button" class="khs-btn khs-btn-green" data-khs-action="add-cart" data-id="' + esc(product.id) + '">+ سلة</button>') +
      '</div></article>';
  }

  function renderProduct(info) {
    const product = findProduct(info.productId);
    const shop = product ? findShop(product.shopId) : null;
    if (!product || !shop) return '<div class="khs-wrap"><div class="khs-empty"><strong>السلعة غير موجودة</strong><p>يمكن التاجر حذفها أو الرابط قديم.</p><a href="/shops" data-khs-link class="khs-btn khs-btn-primary">كل الحوانيت</a></div></div>';
    const available = !product.soldOut && Number(product.quantity) > 0;
    const customer = read(KEYS.customer, {});
    const orderPanel = state.orderSuccess ? '<div class="khs-panel"><h2>تم إرسال طلبك ✅</h2><p>رقم الطلب: <strong>' + esc(state.orderSuccess.id) + '</strong><br>التاجر راح يتواصل معاك على الهاتف. تقدر تتصل بيه مباشرة من الأزرار تحت.</p><div class="khs-actions-stack"><a class="khs-btn khs-btn-green" href="' + waHref(shop.whatsapp || shop.phone, "سلام، عندي طلب رقم " + state.orderSuccess.id) + '" target="_blank" rel="noopener">راسل التاجر على واتساب</a><a class="khs-btn khs-btn-ghost" href="' + telHref(shop.phone) + '">اتصال بالتاجر</a></div></div>' : '';
    const orderForm = state.orderOpen && available ? '<div class="khs-panel"><h2>اطلب الآن</h2><p>عمّر معلوماتك، والتاجر يتواصل معاك لتأكيد الطلب والتوصيل.</p><form class="khs-form" data-khs-form="order"><input type="hidden" name="productId" value="' + esc(product.id) + '"><input type="hidden" name="shopId" value="' + esc(shop.id) + '"><div class="khs-two"><label class="khs-field"><span>الاسم الكامل</span><input name="customerName" required autocomplete="name" value="' + esc(customer.name || "") + '" placeholder="اسمك الكامل"></label><label class="khs-field"><span>رقم الهاتف</span><input name="phone" required inputmode="tel" autocomplete="tel" value="' + esc(customer.phone || "") + '" placeholder="05xxxxxxxx"></label></div><div class="khs-two"><label class="khs-field"><span>الولاية</span><select name="wilaya" required>' + wilayaOptions(customer.wilaya || shop.wilaya) + '</select></label><label class="khs-field"><span>الكمية</span><input name="quantity" type="number" min="1" max="' + Math.max(1, Number(product.quantity)) + '" value="1" inputmode="numeric"></label></div><label class="khs-field"><span>ملاحظة (اختياري)</span><textarea name="note" placeholder="اللون، المقاس، عنوان التوصيل..."></textarea></label><p class="khs-error" data-khs-error hidden></p><div class="khs-two"><button class="khs-btn khs-btn-green" type="submit">إرسال الطلب</button><button class="khs-btn khs-btn-ghost" type="button" data-khs-action="close-order">إلغاء</button></div></form></div>' : '';
    return '<div class="khs-wrap"><div class="khs-detail-layout"><div>' + productMedia(product, true) + '</div><div class="khs-detail-copy"><h1>' + esc(product.name) + '</h1><div class="khs-detail-price"><span class="khs-price">' + money(product.price) + '</span>' + (product.oldPrice ? '<span class="khs-old-price">' + money(product.oldPrice) + '</span>' : '') + '<span class="khs-tag ' + (available ? "green" : "orange") + '">' + (available ? "متوفر · " + Number(product.quantity) + " قطعة" : "كملت") + '</span></div><p>' + esc(product.description || "ما كاينش وصف إضافي.") + '</p><div class="khs-seller-box">' + shopLogo(shop) + '<div><strong>' + esc(shop.name) + '</strong><small>📍 ' + esc(shop.wilaya) + (shop.commune ? ' · ' + esc(shop.commune) : '') + '</small><small>التوصيل والدفع يتمان بالاتفاق مع التاجر.</small></div></div><div class="khs-actions-stack">' + (available ? '<button type="button" class="khs-btn khs-btn-green" data-khs-action="open-order">اطلب الآن</button><button type="button" class="khs-btn khs-btn-primary" data-khs-action="add-cart" data-id="' + esc(product.id) + '">+ أضف للسلة</button>' : '<button type="button" class="khs-btn" disabled>كملت — غير متوفر حالياً</button>') + '<a class="khs-btn khs-btn-ghost" href="' + telHref(shop.phone) + '">اتصال</a><a class="khs-btn khs-btn-primary" href="' + waHref(shop.whatsapp || shop.phone, "سلام، مهتم بسلعة: " + product.name) + '" target="_blank" rel="noopener">واتساب</a></div></div></div>' + orderPanel + orderForm + '</div>';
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
      return '<article class="khs-order-card"><div class="khs-order-head"><strong>' + esc(order.productName || "طلب") + ' · ' + Number(order.quantity || 1) + ' قطعة</strong><span class="khs-tag ' + (order.status === "done" ? "green" : "orange") + '">' + (order.status === "done" ? "تم" : "جديد") + '</span></div><p>🏪 ' + esc(shop ? shop.name : "حانوت") + ' · ' + money(Number(order.quantity || 1) * Number(product ? product.price : 0)) + '<br>📅 ' + esc(String(order.createdAt || "").slice(0, 10)) + ' · 📍 ' + esc(order.wilaya || "") + '</p><div class="khs-row-actions" style="justify-content:flex-start;margin-top:6px">' + (shop ? '<a class="khs-btn khs-btn-green" href="' + waHref(shop.whatsapp || shop.phone, "سلام، بخصوص طلبي رقم " + order.id) + '" target="_blank" rel="noopener">واتساب التاجر</a><a class="khs-btn khs-btn-ghost" href="' + telHref(shop.phone) + '">اتصال</a>' : '') + (product && !product.soldOut && Number(product.quantity) > 0 ? '<button type="button" class="khs-btn khs-btn-soft" data-khs-action="reorder" data-id="' + esc(product.id) + '">أعد الطلب</button>' : '') + '</div></article>';
    }).join("");
    return '<div class="khs-wrap"><section class="khs-hero"><p class="khs-eyebrow">طلباتي · كل طلباتي</p><h1>طلباتي</h1><p>تابع طلباتك من الحوانيت، وحالة كل طلب. للاستفسار راسل التاجر مباشرة.</p></section><div class="khs-list">' + cards + '</div></div>';
  }

  function uploadBox(kind, src, label, emoji) {
    const preview = src ? '<img src="' + esc(src) + '" alt="">' : '<span>' + esc(emoji || "🖼️") + '</span>';
    return '<div class="khs-upload"><div class="khs-upload-preview" data-khs-preview="' + kind + '">' + preview + '</div><div><label for="khs-file-' + kind + '">' + esc(label) + '</label><input id="khs-file-' + kind + '" type="file" accept="image/*" data-khs-image="' + kind + '"><small>اختياري. صورة واضحة JPG أو PNG، وتُضغط تلقائياً. إذا ما رفعتش شعار، نستعمل أيقونة الحانوت.</small></div></div>';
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
      '<section class="khs-hero"><p class="khs-eyebrow">حانوتي · بيع على خدماتي</p><h1>افتح حانوتك 🏪</h1><p>سجّل حانوتك مجاناً، زيد سلعك بالصور والأسعار، واستقبل طلبات الزبائن مباشرة. ما تحتاجش تدفع باش تفتح حانوت.</p></section>' +
      '<div class="khs-panel"><h2>معلومات الحانوت</h2><form class="khs-form" data-khs-form="create-shop">' +
        '<label class="khs-field"><span>اسم الحانوت</span><input name="name" required maxlength="100" placeholder="مثال: حانوت النور" autocomplete="organization"></label>' +
        uploadBox("logo", state.logoDraft, "شعار الحانوت (اختياري)", "🏪") +
        '<div class="khs-two"><label class="khs-field"><span>الولاية</span><select name="wilaya" required>' + wilayaOptions("") + '</select></label><label class="khs-field"><span>البلدية</span><input name="commune" required maxlength="80" placeholder="مثال: وهران"></label></div>' +
        '<div class="khs-two"><label class="khs-field"><span>رقم الهاتف</span><input name="phone" required inputmode="tel" autocomplete="tel" placeholder="05xxxxxxxx"></label><label class="khs-field"><span>واتساب</span><input name="whatsapp" inputmode="tel" placeholder="+2135xxxxxxxx"></label></div>' +
        '<label class="khs-field"><span>وصف الحانوت</span><textarea name="description" maxlength="1200" placeholder="شنو تبيع؟ وشنو يميز حانوتك؟"></textarea></label>' +
        '<p class="khs-hint">التسجيل مجاني. كل تاجر يقدر يعدل حانوتو وسلعو فقط، والزبائن يشوفو الحانوت والسلع.</p><p class="khs-error" data-khs-error hidden></p>' +
        '<button class="khs-btn khs-btn-primary khs-btn-block" type="submit">فتح حانوتي</button>' +
      '</form></div>' +
      '<div class="khs-banner"><div class="khs-banner-icon">🛡️</div><div class="khs-banner-copy"><strong>حانوتك آمن</strong><small>جلسة التاجر محفوظة على جهازك، وغيرك ما يقدرش يعدل حانوتك أو سلعك.</small></div></div>' +
      '</div>';
  }
  function renderShopForm(shop) {
    const logo = state.logoDraft || shop.logo || "";
    return '<div class="khs-wrap"><div class="khs-panel"><h2>تعديل بيانات الحانوت</h2><form class="khs-form" data-khs-form="edit-shop"><input type="hidden" name="id" value="' + esc(shop.id) + '">' +
      '<label class="khs-field"><span>اسم الحانوت</span><input name="name" required maxlength="100" value="' + esc(shop.name) + '"></label>' +
      uploadBox("logo", logo, "تغيير الشعار (اختياري)", shopEmoji(shop)) +
      '<div class="khs-two"><label class="khs-field"><span>الولاية</span><select name="wilaya" required>' + wilayaOptions(shop.wilaya) + '</select></label><label class="khs-field"><span>البلدية</span><input name="commune" required maxlength="80" value="' + esc(shop.commune) + '"></label></div>' +
      '<div class="khs-two"><label class="khs-field"><span>رقم الهاتف</span><input name="phone" required inputmode="tel" value="' + esc(shop.phone) + '"></label><label class="khs-field"><span>واتساب</span><input name="whatsapp" inputmode="tel" value="' + esc(shop.whatsapp || "") + '"></label></div>' +
      '<label class="khs-field"><span>وصف الحانوت</span><textarea name="description" maxlength="1200">' + esc(shop.description || "") + '</textarea></label>' +
      '<p class="khs-error" data-khs-error hidden></p><div class="khs-two"><button class="khs-btn khs-btn-primary" type="submit">حفظ التعديل</button><button class="khs-btn khs-btn-ghost" type="button" data-khs-action="cancel-seller">إلغاء</button></div></form></div></div>';
  }
  function renderProductForm(product) {
    const editing = !!product;
    const image = state.productImage || (product && product.image) || "";
    const emoji = product ? productEmoji(product) : "🛍️";
    return '<div class="khs-wrap"><div class="khs-panel"><h2>' + (editing ? "تعديل السلعة" : "إضافة سلعة جديدة") + '</h2><form class="khs-form" data-khs-form="product"><input type="hidden" name="id" value="' + esc(editing ? product.id : "") + '">' +
      uploadBox("product", image, "صورة السلعة", emoji) +
      '<label class="khs-field"><span>اسم السلعة</span><input name="name" required maxlength="120" value="' + esc(editing ? product.name : "") + '" placeholder="مثال: سماعات بلوتوث"></label>' +
      '<div class="khs-two"><label class="khs-field"><span>السعر بالدينار</span><input name="price" type="number" min="1" step="1" required inputmode="numeric" value="' + esc(editing ? product.price : "") + '" placeholder="4500"></label><label class="khs-field"><span>السعر القديم (اختياري)</span><input name="oldPrice" type="number" min="0" step="1" inputmode="numeric" value="' + esc(editing && product.oldPrice ? product.oldPrice : "") + '" placeholder="6000"></label></div>' +
      '<div class="khs-two"><label class="khs-field"><span>الفئة</span><select name="category" required>' + categoryOptions(editing ? product.category : CATEGORIES[0]) + '</select></label><label class="khs-field"><span>الكمية</span><input name="quantity" type="number" min="0" step="1" required inputmode="numeric" value="' + esc(editing ? product.quantity : "1") + '"></label></div>' +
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
      : '<p>👤 ' + esc(order.customerName) + ' · 📞 ' + esc(order.phone) + '<br>📍 ' + esc(order.wilaya) + (order.note ? '<br>📝 ' + esc(order.note) : '') + '</p><div class="khs-row-actions" style="justify-content:flex-start;margin-top:6px"><a class="khs-btn khs-btn-ghost" href="' + telHref(order.phone) + '">اتصال</a><a class="khs-btn khs-btn-green" href="' + waHref(order.phone, "سلام، بخصوص طلبك: " + (order.productName || "")) + '" target="_blank" rel="noopener">واتساب</a>' + (order.status === "done" ? '' : '<button type="button" class="khs-btn khs-btn-soft" data-khs-action="mark-order" data-id="' + esc(order.id) + '">تم</button>') + '</div>';
    return '<article class="khs-order-card"><div class="khs-order-head"><strong>' + esc(order.productName || "طلب") + ' · ' + Number(order.quantity || 1) + ' قطعة</strong><span class="khs-tag ' + (order.status === "done" ? "green" : "orange") + '">' + (order.status === "done" ? "تم" : "جديد") + '</span>' + pill + '</div>' + contact + '</article>';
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
    const button = event.target.closest("[data-khs-action]");
    if (!button) return;
    const action = button.getAttribute("data-khs-action");
    const id = button.getAttribute("data-id") || "";
    if (action === "back") { event.preventDefault(); goBack(); return; }
    if (action === "shops" || action === "seller") { event.preventDefault(); navigate(action === "seller" ? "/my-shop" : "/shops"); return; }
    if (action === "category") { event.preventDefault(); state.category = button.getAttribute("data-category") || ""; requestRender(); return; }
    if (action === "clear-filters") { event.preventDefault(); state.search = ""; state.category = ""; requestRender(); return; }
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
      state.sellerView = "add"; state.editingProduct = ""; state.productImage = ""; requestRender(); return;
    }
    if (action === "edit-product") {
      event.preventDefault();
      const product = findProduct(id);
      if (!product || !ownedShop()) { toast("ما عندكش صلاحية تعدل هذي السلعة.", "error"); return; }
      state.sellerView = "edit"; state.editingProduct = product.id; state.productImage = product.image || ""; requestRender(); return;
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
    if (action === "edit-shop") { event.preventDefault(); const shop = ownedShop(); if (!shop) return; state.logoDraft = shop.logo || ""; state.sellerView = "shop"; requestRender(); return; }
    if (action === "cancel-seller") { event.preventDefault(); state.sellerView = "dashboard"; state.editingProduct = ""; state.productImage = ""; state.logoDraft = ""; requestRender(); return; }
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
    if (action === "mark-order") {
      event.preventDefault();
      const shop = ownedShop();
      if (!shop) { toast("ما عندكش صلاحية.", "error"); return; }
      const orders = getOrders().map(function (o) { return o.id === id && o.shopId === shop.id ? Object.assign({}, o, { status: "done" }) : o; });
      saveOrders(orders); toast("تم تعليم الطلب كمنجز.", "ok"); requestRender(); return;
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
    if (kind === "create-shop") {
      const name = String(data.name || "").trim();
      const wilaya = String(data.wilaya || "").trim();
      const phone = String(data.phone || "").trim();
      if (!name) { formError(form, "اكتب اسم الحانوت."); return; }
      if (!wilaya) { formError(form, "اختار الولاية."); return; }
      if (digits(phone).length < 8) { formError(form, "اكتب رقم هاتف صحيح."); return; }
      const token = newToken();
      const shop = {
        id: newId("shop"), name: name, logo: state.logoDraft || "", emoji: "🏪",
        wilaya: wilaya, commune: String(data.commune || "").trim(), phone: phone,
        whatsapp: String(data.whatsapp || phone).trim(), description: String(data.description || "").trim(),
        ownerTokenHash: hashToken(token), demo: false, createdAt: new Date().toISOString()
      };
      saveShops([shop].concat(getShops()));
      setSession({ shopId: shop.id, token: token });
      syncCreateShop(shop, token);
      state.logoDraft = "";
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
      shop.wilaya = String(data.wilaya || shop.wilaya).trim();
      shop.commune = String(data.commune || "").trim();
      shop.phone = String(data.phone || shop.phone).trim();
      shop.whatsapp = String(data.whatsapp || shop.phone).trim();
      shop.description = String(data.description || "").trim();
      if (state.logoDraft) shop.logo = state.logoDraft;
      saveShops(getShops().map(function (s) { return s.id === shop.id ? shop : s; }));
      syncShop(shop);
      state.logoDraft = "";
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
      const product = {
        id: editing ? old.id : newId("product"), shopId: shop.id, name: name, price: price,
        oldPrice: Number(data.oldPrice || 0) > price ? Number(data.oldPrice) : null,
        description: String(data.description || "").trim(), category: String(data.category || "أخرى"),
        quantity: quantity, soldOut: data.soldOut === "on" || quantity < 1,
        image: state.productImage || (old && old.image) || "", emoji: productEmoji({ category: data.category }), createdAt: (old && old.createdAt) || new Date().toISOString()
      };
      const products = getProducts();
      saveProducts(editing ? products.map(function (p) { return p.id === product.id ? product : p; }) : [product].concat(products));
      syncProduct(product, !editing);
      state.sellerView = "dashboard"; state.editingProduct = ""; state.productImage = "";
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
    const input = event.target.closest("input[data-khs-image]");
    if (!input) return;
    const file = input.files && input.files[0];
    if (!file) return;
    const kind = input.getAttribute("data-khs-image");
    try {
      const data = await readImage(file, kind === "logo" ? 520 : 900);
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
