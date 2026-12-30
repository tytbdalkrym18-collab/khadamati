/* Khadamati professional layer: favorites, share, shop filters, customer dashboard, install. */
(() => {
  "use strict";

  const FAV_W = "khadamati.favorites.workers.v1";
  const FAV_S = "khadamati.favorites.shops.v1";
  const ORDERS = "khadamati.shop-orders.v1";
  const BOOKINGS = "khadamati.standalone.bookings.v1";
  const CART = "khadamati.shop-cart.v1";
  let installPrompt = null;
  let toastTimer = 0;

  const read = (key, fallback) => {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (_error) { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (_error) { return false; }
  };
  const arr = (key) => { const value = read(key, []); return Array.isArray(value) ? value : []; };
  const path = () => location.pathname;
  const onServices = () => path() === "/services" || path() === "/local-services";
  const onShops = () => path() === "/shops";
  const onProfile = () => path() === "/profile";

  function toast(message) {
    let node = document.getElementById("kh-pro-toast");
    if (!node) {
      node = document.createElement("div");
      node.id = "kh-pro-toast";
      node.setAttribute("role", "status");
      node.setAttribute("aria-live", "polite");
      document.body.append(node);
    }
    node.textContent = message;
    node.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove("is-on"), 2600);
  }

  function share(title, text, url) {
    const payload = { title: title || "خدماتي", text: text || title || "خدماتي", url: url || location.href };
    if (navigator.share) {
      navigator.share(payload).catch(() => {});
      return;
    }
    const value = payload.url;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(() => toast("تنسخ الرابط ✅")).catch(() => toast(value));
    } else {
      toast(value);
    }
  }

  function icon(name) {
    if (name === "star") return "★";
    if (name === "share") return "↗";
    return "•";
  }

  function makeButton(label, title, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "kh-pro-btn";
    button.textContent = label;
    button.title = title;
    button.setAttribute("aria-label", title);
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      onClick(event);
    });
    return button;
  }

  /* ------------------------------------------------------------ workers */
  function workerKey(card) {
    return card.getAttribute("data-testid") || card.querySelector("h3")?.textContent?.trim() || "";
  }
  function workerName(card) {
    return card.querySelector("h3")?.textContent?.trim() || "حرفي";
  }
  function favWorkers() {
    const list = arr(FAV_W);
    return new Set(list.map((item) => typeof item === "string" ? item : item && item.key).filter(Boolean));
  }
  function saveWorker(card, active) {
    const key = workerKey(card);
    const name = workerName(card);
    const list = arr(FAV_W).filter((item) => (typeof item === "string" ? item : item && item.key) !== key);
    if (active) list.unshift({ key, name, at: Date.now() });
    write(FAV_W, list);
    toast(active ? "تزاد في المفضلة ⭐" : "تحيد من المفضلة");
  }
  function addWorkerTools() {
    if (!onServices()) return;
    document.querySelectorAll("article.worker-card").forEach((card) => {
      if (card.querySelector("[data-kh-pro-tools]")) return;
      const key = workerKey(card);
      const name = workerName(card);
      const active = favWorkers().has(key);
      const tools = document.createElement("div");
      tools.className = "kh-pro-card-tools";
      tools.setAttribute("data-kh-pro-tools", "1");
      const star = makeButton(active ? icon("star") : "☆", active ? "تحيد من المفضلة" : "زيد للمفضلة", () => {
        const next = !favWorkers().has(key);
        saveWorker(card, next);
        star.textContent = next ? icon("star") : "☆";
        star.title = next ? "تحيد من المفضلة" : "زيد للمفضلة";
        star.setAttribute("aria-label", star.title);
        star.classList.toggle("is-active", next);
        renderWorkerFilter();
      });
      star.classList.toggle("is-active", active);
      const shareButton = makeButton(icon("share"), "شارك الحرفي", () => {
        share(name + " | خدماتي DZ | حرفيين وحوانيت وزبائن", name + " على خدماتي", location.origin + "/services?worker=" + encodeURIComponent(key));
      });
      tools.append(star, shareButton);
      const header = card.querySelector(".flex.items-start.gap-3");
      if (header) header.append(tools);
      else card.append(tools);
      if (!card.querySelector("[data-kh-pro-avail]")) {
        const copy = card.querySelector(".min-w-0.flex-1");
        if (copy) {
          const avail = document.createElement("span");
          avail.setAttribute("data-kh-pro-avail", "1");
          avail.className = "kh-pro-avail";
          avail.textContent = "متوفر للحجز";
          copy.append(avail);
        }
      }
    });
  }

  function renderWorkerFilter() {
    const bar = document.getElementById("kh-pro-worker-bar");
    if (!bar) return;
    const favorites = favWorkers();
    const only = document.querySelector("main")?.dataset.khProFavOnly === "1";
    bar.querySelector("[data-kh-pro-fav-count]").textContent = String(favorites.size);
    bar.querySelector("[data-kh-pro-fav-toggle]")?.classList.toggle("is-active", only);
    document.querySelectorAll("article.worker-card").forEach((card) => {
      const isFav = favorites.has(workerKey(card));
      card.dataset.khProFavorite = isFav ? "1" : "0";
      if (only && !isFav) card.classList.add("kh-pro-hidden");
      else card.classList.remove("kh-pro-hidden");
    });
    const empty = document.getElementById("kh-pro-fav-empty");
    if (empty) empty.hidden = !(only && favorites.size === 0);
  }

  function ensureWorkerBar() {
    if (!onServices()) return;
    const main = document.querySelector("main");
    if (!main || document.getElementById("kh-pro-worker-bar")) { renderWorkerFilter(); return; }
    const bar = document.createElement("div");
    bar.id = "kh-pro-worker-bar";
    bar.className = "kh-pro-fav-bar";
    bar.innerHTML = `
      <button type="button" class="kh-pro-btn kh-pro-fav-toggle" data-kh-pro-fav-toggle>★ المفضلة (<span data-kh-pro-fav-count>0</span>)</button>
      <button type="button" class="kh-pro-btn" data-kh-pro-share-app>↗ شارك خدماتي</button>
      <span class="kh-pro-hint">اضغط ☆ على أي حرفي باش تحفظه هنا</span>`;
    const anchor = main.querySelector('[data-testid="input-services-search"]')?.closest("div.mb-6") || main.querySelector("div.mb-7");
    if (anchor && anchor.parentNode) anchor.insertAdjacentElement("afterend", bar);
    else main.prepend(bar);
    const empty = document.createElement("div");
    empty.id = "kh-pro-fav-empty";
    empty.className = "kh-pro-empty";
    empty.hidden = true;
    empty.innerHTML = "<strong>ما عندكش حرفيين في المفضلة بعد</strong><p>اضغط ☆ على أي حرفي، وترجع له بسرعة من هنا.</p>";
    bar.insertAdjacentElement("afterend", empty);
    bar.querySelector("[data-kh-pro-fav-toggle]").addEventListener("click", () => {
      main.dataset.khProFavOnly = main.dataset.khProFavOnly === "1" ? "0" : "1";
      renderWorkerFilter();
    });
    bar.querySelector("[data-kh-pro-share-app]").addEventListener("click", () => share("خدماتي", "خدماتي — حرفيون وخدمات قريبة منك", location.origin));
    renderWorkerFilter();
  }

  /* -------------------------------------------------------------- shops */
  function shopId(card) {
    const link = card.querySelector('a[href^="/shops/"]');
    return link ? decodeURIComponent(link.getAttribute("href").split("/").pop() || "") : "";
  }
  function shopName(card) {
    return card.querySelector("h3")?.textContent?.trim() || "حانوت";
  }
  function favShops() {
    return new Set(arr(FAV_S).map((item) => typeof item === "string" ? item : item && item.id).filter(Boolean));
  }
  function addShopTools() {
    if (!onShops()) return;
    document.querySelectorAll("article.khs-shop-card").forEach((card) => {
      if (card.querySelector("[data-kh-pro-shop-tools]")) return;
      const id = shopId(card);
      const name = shopName(card);
      const active = favShops().has(id);
      const tools = document.createElement("div");
      tools.className = "kh-pro-shop-tools";
      tools.setAttribute("data-kh-pro-shop-tools", "1");
      const star = makeButton(active ? icon("star") : "☆", active ? "تحيد من المفضلة" : "زيد الحانوت للمفضلة", () => {
        const next = !favShops().has(id);
        const list = arr(FAV_S).filter((item) => (typeof item === "string" ? item : item && item.id) !== id);
        if (next) list.unshift({ id, name, at: Date.now() });
        write(FAV_S, list);
        star.textContent = next ? icon("star") : "☆";
        star.classList.toggle("is-active", next);
        toast(next ? "تزاد الحانوت في المفضلة ⭐" : "تحيد من المفضلة");
        applyShopFilters();
      });
      star.classList.toggle("is-active", active);
      const shareButton = makeButton(icon("share"), "شارك الحانوت", () => {
        share(name + " | خدماتي DZ | حرفيين وحوانيت وزبائن", name + " على خدماتي", location.origin + "/shops/" + encodeURIComponent(id));
      });
      tools.append(star, shareButton);
      const actions = card.querySelector(".khs-shop-actions");
      if (actions) actions.append(tools);
      else card.append(tools);
    });
  }

  function shopProductRange(id) {
    const products = arr("khadamati.shop-products.v1").filter((item) => item && item.shopId === id);
    const prices = products.map((item) => Number(item.price || 0)).filter((price) => price > 0);
    return prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : { min: 0, max: 0 };
  }

  function ensureShopFilters() {
    if (!onShops()) return;
    const search = document.querySelector("form.khs-search");
    if (!search) return;
    let bar = document.getElementById("kh-pro-shop-filters");
    if (!bar) {
      const cities = Array.from(new Set(Array.from(document.querySelectorAll("article.khs-shop-card")).map((card) => {
        const meta = card.querySelector(".khs-shop-meta")?.textContent || "";
        return meta.replace(/[📍🛒]/g, "").split("·")[0].trim();
      }).filter(Boolean))).sort();
      bar = document.createElement("div");
      bar.id = "kh-pro-shop-filters";
      bar.className = "kh-pro-shop-filters";
      bar.innerHTML = `
        <label>المدينة
          <select data-kh-pro-shop-city><option value="">كل المدن</option>${cities.map((city) => `<option value="${city}">${city}</option>`).join("")}</select>
        </label>
        <label>السعر
          <select data-kh-pro-shop-price>
            <option value="">كل الأسعار</option>
            <option value="low">أقل من 2.000 دج</option>
            <option value="mid">2.000 – 5.000 دج</option>
            <option value="high">أكثر من 5.000 دج</option>
          </select>
        </label>
        <label>الترتيب
          <select data-kh-pro-shop-sort>
            <option value="default">الافتراضي</option>
            <option value="price-asc">الأرخص أولاً</option>
            <option value="price-desc">الأغلى أولاً</option>
            <option value="name">الاسم</option>
          </select>
        </label>
        <button type="button" class="kh-pro-btn kh-pro-fav-toggle" data-kh-pro-shop-fav>★ المفضلة (<span data-kh-pro-shop-fav-count>0</span>)</button>`;
      search.insertAdjacentElement("afterend", bar);
      bar.querySelectorAll("select").forEach((select) => select.addEventListener("change", applyShopFilters));
      bar.querySelector("[data-kh-pro-shop-fav]").addEventListener("click", () => {
        bar.dataset.favOnly = bar.dataset.favOnly === "1" ? "0" : "1";
        applyShopFilters();
      });
    }
    applyShopFilters();
  }

  function applyShopFilters() {
    const bar = document.getElementById("kh-pro-shop-filters");
    if (!bar) return;
    const city = bar.querySelector("[data-kh-pro-shop-city]")?.value || "";
    const price = bar.querySelector("[data-kh-pro-shop-price]")?.value || "";
    const sort = bar.querySelector("[data-kh-pro-shop-sort]")?.value || "default";
    const favOnly = bar.dataset.favOnly === "1";
    const favorites = favShops();
    const grid = document.querySelector(".khs-grid");
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll("article.khs-shop-card"));
    cards.forEach((card) => {
      const id = shopId(card);
      const meta = card.querySelector(".khs-shop-meta")?.textContent || "";
      const cityOk = !city || meta.includes(city);
      const range = shopProductRange(id);
      const priceOk = !price || (price === "low" ? range.min > 0 && range.min < 2000 : price === "mid" ? range.max >= 2000 && range.min <= 5000 : range.max > 5000);
      const favOk = !favOnly || favorites.has(id);
      card.classList.toggle("kh-pro-hidden", !(cityOk && priceOk && favOk));
    });
    bar.querySelector("[data-kh-pro-shop-fav-count]").textContent = String(favorites.size);
    bar.querySelector("[data-kh-pro-shop-fav]")?.classList.toggle("is-active", favOnly);
    if (sort !== "default") {
      cards.sort((a, b) => {
        if (sort === "name") return shopName(a).localeCompare(shopName(b), "ar");
        const ar = shopProductRange(shopId(a)).min || 0;
        const br = shopProductRange(shopId(b)).min || 0;
        return sort === "price-asc" ? ar - br : br - ar;
      }).forEach((card) => grid.append(card));
    }
  }

  /* ------------------------------------------------------------ profile */
  function countBookings() {
    return arr(BOOKINGS).length;
  }
  function countOrders() {
    return arr(ORDERS).length;
  }
  function countCart() {
    return arr(CART).reduce((sum, item) => sum + Number(item && item.quantity || 0), 0);
  }

  function ensureProfileDashboard() {
    if (!onProfile()) return;
    const main = document.querySelector("main");
    if (!main || document.getElementById("kh-pro-dashboard")) return;
    const card = document.createElement("section");
    card.id = "kh-pro-dashboard";
    card.className = "kh-pro-dashboard";
    card.innerHTML = `
      <div class="kh-pro-dashboard-head"><div><p class="kh-pro-eyebrow">لوحة الزبون</p><h2>كلشي ديالك في مكان واحد</h2></div><button type="button" class="kh-pro-btn" data-kh-pro-install>ثبّت التطبيق</button></div>
      <div class="kh-pro-stats">
        <a href="/my-orders" data-kh-pro-link><strong>${countOrders()}</strong><span>طلبات الحوانيت</span></a>
        <a href="/bookings" data-kh-pro-link><strong>${countBookings()}</strong><span>الحجوزات</span></a>
        <a href="/cart" data-kh-pro-link><strong>${countCart()}</strong><span>السلة</span></a>
        <a href="/services" data-kh-pro-link><strong>${favWorkers().size}</strong><span>حرفيون مفضلون</span></a>
      </div>
      <div class="kh-pro-links">
        <a href="/services" data-kh-pro-link>⭐ المفضلة والحرفيون</a>
        <a href="/shops" data-kh-pro-link>🛍️ الحوانيت</a>
        <a href="/time-organizer" data-kh-pro-link>⏰ نظم وقتي</a>
        <a href="/police-ai" data-kh-pro-link>🛡️ Police AI</a>
      </div>
      <p class="kh-pro-note" data-kh-pro-install-note>ثبّت خدماتي على الشاشة الرئيسية باش يفتح بسرعة ويخدم حتى بالشبكة الضعيفة.</p>`;
    main.prepend(card);
    card.querySelector("[data-kh-pro-install]").addEventListener("click", async () => {
      if (installPrompt) {
        installPrompt.prompt();
        try { await installPrompt.userChoice; } catch (_error) { /* ignore */ }
        installPrompt = null;
        toast("إذا قبلت، التطبيق يتثبت ✅");
      } else {
        toast("من قائمة المتصفح اختار «إضافة إلى الشاشة الرئيسية».");
      }
    });
    card.querySelectorAll("[data-kh-pro-link]").forEach((link) => link.addEventListener("click", (event) => {
      event.preventDefault();
      location.assign(link.getAttribute("href"));
    }));
    if (window.matchMedia("(display-mode: standalone)").matches) {
      card.querySelector("[data-kh-pro-install]").textContent = "التطبيق مثبّت ✅";
      card.querySelector("[data-kh-pro-install-note]").textContent = "راك تستعمل خدماتي كتطبيق مثبّت. كلشي محفوظ على جهازك.";
    }
  }

  function refresh() {
    if (onServices()) { ensureWorkerBar(); addWorkerTools(); }
    if (onShops()) { addShopTools(); ensureShopFilters(); }
    if (onProfile()) ensureProfileDashboard();
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
  });
  window.addEventListener("appinstalled", () => toast("تثبت خدماتي ✅"));

  document.addEventListener("DOMContentLoaded", refresh);
  if (document.readyState !== "loading") refresh();
  new MutationObserver(() => {
    clearTimeout(refresh._timer);
    refresh._timer = setTimeout(refresh, 120);
  }).observe(document.body, { childList: true, subtree: true });
  setInterval(refresh, 900);
})();
