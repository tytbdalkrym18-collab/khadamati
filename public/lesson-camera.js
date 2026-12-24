/* Khadamati lessons: camera, gallery, preview, compression and image solving. */
(() => {
  "use strict";

  const TESSERACT_URL = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
  const UNREADABLE = "عاود صور قريب وبوضوح. ما قدرتش نقرا التمرين من الصورة، وما نخترعش الحل. صوّر الورقة كاملة، وبضوء مليح، ومسك التيليفون ثابت.";
  const state = {
    file: null,
    dataUrl: "",
    originalSize: 0,
    compressedSize: 0,
    busy: false,
    hasResult: false,
    lastResult: null,
    tesseractPromise: null,
  };

  function panel() {
    return document.querySelector('[data-testid="panel-ai-helper-main"]');
  }

  function form() {
    return panel()?.querySelector("form") || null;
  }

  function lessonsMode() {
    const button = document.querySelector('[data-testid="button-ai-mode-lessons"]');
    return !!button && String(button.className || "").includes("bg-[#FF6B00]");
  }

  function positiveMode() {
    const button = document.querySelector('[data-testid="button-ai-mode-positive"]');
    return !!button && String(button.className || "").includes("bg-[#FF6B00]");
  }

  function language() {
    const select = document.querySelector('[data-testid="select-ai-language"]');
    const value = select ? String(select.value || "") : "";
    if (value && value !== "auto") return value;
    return String(document.documentElement.lang || "ar").startsWith("ar") ? "ar" : String(document.documentElement.lang || "ar");
  }

  function autoSpeakEnabled() {
    const checkbox = document.querySelector('[data-testid="checkbox-ai-autospeak"]');
    return !checkbox || !!checkbox.checked;
  }

  function speak(text) {
    const value = String(text || "").trim();
    if (!value) return;
    try {
      if (window.__khSpeakAnswer) {
        window.__khSpeakAnswer(value, language());
        return;
      }
      if (window.__khSpeakRobust) {
        window.__khSpeakRobust(value, language());
        return;
      }
      if (window.__khSpeakEdge) {
        window.__khSpeakEdge(value, language());
        return;
      }
      if (window.__khSpeakMale) window.__khSpeakMale(value, language());
    } catch (_error) { /* ignore */ }
  }

  function setStatus(text) {
    const tools = document.querySelector("[data-kh-lesson-tools]");
    const status = tools?.querySelector("[data-kh-lesson-status]");
    if (status) status.textContent = String(text || "");
  }

  function setBusy(value) {
    state.busy = !!value;
    const solve = document.querySelector("[data-kh-lesson-solve]");
    if (solve) solve.disabled = !!value;
  }

  function createTools() {
    const tools = document.createElement("div");
    tools.setAttribute("data-kh-lesson-tools", "1");
    tools.innerHTML = `
      <button type="button" data-kh-lesson-camera="1" aria-label="صوّر التمرين بالكاميرا">
        <span data-kh-lesson-camera-icon="1" aria-hidden="true">📷</span>
        <span>صوّر التمرين</span>
      </button>
      <button type="button" data-kh-lesson-gallery="1" aria-label="اختار صورة التمرين من المعرض">
        <span aria-hidden="true">🖼️</span>
        <span>من المعرض</span>
      </button>
      <p data-kh-lesson-hint="1">صوّر ورقة التمرين أو ارفع صورة واضحة. الكاميرا تطلب الإذن فقط وقت ما تضغط، والصورة تستعمل غير باش نحل التمرين.</p>
      <p data-kh-lesson-status="1" role="status" aria-live="polite"></p>
      <input data-kh-lesson-camera-input="1" type="file" accept="image/*" capture="environment" hidden />
      <input data-kh-lesson-gallery-input="1" type="file" accept="image/*" hidden />
    `;
    const cameraInput = tools.querySelector("[data-kh-lesson-camera-input]");
    const galleryInput = tools.querySelector("[data-kh-lesson-gallery-input]");
    const cameraButton = tools.querySelector("[data-kh-lesson-camera]");
    const galleryButton = tools.querySelector("[data-kh-lesson-gallery]");
    cameraButton.addEventListener("click", () => {
      if (state.busy) return;
      setStatus("باش نحل التمرين، نحتاج نصور الورقة بالكاميرا. التطبيق يطلب الإذن غير كي تضغط، والصورة تستعمل غير لحل التمرين.");
      try { tools.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (_error) { /* ignore */ }
      try { cameraInput.value = ""; } catch (_error) { /* ignore */ }
      cameraInput.click();
    });
    galleryButton.addEventListener("click", () => {
      if (state.busy) return;
      setStatus("اختار صورة التمرين من التيليفون، ونضغطوها قبل ما نرسلوها.");
      try { tools.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (_error) { /* ignore */ }
      try { galleryInput.value = ""; } catch (_error) { /* ignore */ }
      galleryInput.click();
    });
    cameraInput.addEventListener("change", () => handleFile(cameraInput.files && cameraInput.files[0]));
    galleryInput.addEventListener("change", () => handleFile(galleryInput.files && galleryInput.files[0]));
    return tools;
  }

  function createPreview() {
    const preview = document.createElement("div");
    preview.setAttribute("data-kh-lesson-preview", "1");
    preview.hidden = true;
    preview.innerHTML = `
      <img data-kh-lesson-preview-image="1" alt="معاينة صورة التمرين" />
      <div data-kh-lesson-preview-actions="1">
        <button type="button" data-kh-lesson-solve="1">حل التمرين</button>
        <button type="button" data-kh-lesson-retake="1">عاود صور</button>
      </div>
      <p data-kh-lesson-preview-note="1"></p>
    `;
    preview.querySelector("[data-kh-lesson-solve]").addEventListener("click", solveImage);
    preview.querySelector("[data-kh-lesson-retake]").addEventListener("click", retake);
    return preview;
  }

  function createResult() {
    const result = document.createElement("div");
    result.setAttribute("data-kh-lesson-result", "1");
    result.hidden = true;
    return result;
  }

  function ensureUI() {
    const host = panel();
    const anchor = form();
    if (!host || !anchor) return;
    let tools = document.querySelector("[data-kh-lesson-tools]");
    if (!tools) tools = createTools();
    let preview = document.querySelector("[data-kh-lesson-preview]");
    if (!preview) preview = createPreview();
    let result = document.querySelector("[data-kh-lesson-result]");
    if (!result) result = createResult();
    if (tools.parentElement !== host) host.insertBefore(tools, anchor);
    if (preview.parentElement !== host) host.insertBefore(preview, anchor);
    if (result.parentElement !== host) host.insertBefore(result, anchor);
    if (state.dataUrl) {
      const img = preview.querySelector("[data-kh-lesson-preview-image]");
      if (img && img.src !== state.dataUrl) img.src = state.dataUrl;
      preview.hidden = false;
    }
    if (state.hasResult && state.lastResult && !result.childElementCount) {
      result.append(makeCard(state.lastResult.answer, state.lastResult.provider, state.lastResult.unreadable));
      result.hidden = false;
    }
    syncVisibility();
  }

  function syncVisibility() {
    const show = lessonsMode() && !positiveMode();
    const tools = document.querySelector("[data-kh-lesson-tools]");
    const preview = document.querySelector("[data-kh-lesson-preview]");
    const result = document.querySelector("[data-kh-lesson-result]");
    if (tools) tools.hidden = !show;
    if (preview) preview.hidden = !show || !state.dataUrl;
    if (result) result.hidden = !show || !state.hasResult;
  }

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image load")); };
      img.src = url;
    });
  }

  function fileDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("read failed"));
      reader.readAsDataURL(file);
    });
  }

  async function compressImage(file) {
    const img = await loadImage(file);
    const maxSide = 1400;
    const naturalWidth = img.naturalWidth || img.width;
    const naturalHeight = img.naturalHeight || img.height;
    const scale = Math.min(1, maxSide / Math.max(naturalWidth, naturalHeight));
    const width = Math.max(1, Math.round(naturalWidth * scale));
    const height = Math.max(1, Math.round(naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(img, 0, 0, width, height);
    let quality = 0.74;
    let dataUrl = canvas.toDataURL("image/jpeg", quality);
    while (dataUrl.length > 1_700_000 && quality > 0.42) {
      quality -= 0.08;
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }
    let originalDataUrl = "";
    try { originalDataUrl = await fileDataUrl(file); } catch (_error) { originalDataUrl = ""; }
    if (originalDataUrl && originalDataUrl.length < dataUrl.length && file.size < 1_700_000) {
      dataUrl = originalDataUrl;
    }
    return {
      dataUrl,
      width,
      height,
      originalSize: file.size || 0,
      compressedSize: Math.round(dataUrl.length * 0.75),
    };
  }

  function sizeLabel(bytes) {
    const value = Number(bytes || 0);
    if (value >= 1024 * 1024) return (value / (1024 * 1024)).toFixed(1) + " MB";
    return Math.max(1, Math.round(value / 1024)) + " KB";
  }

  async function handleFile(file) {
    if (!file || state.busy) return;
    if (!/^image\//i.test(file.type || "")) {
      setStatus("اختار صورة واضحة للتمرين (JPG أو PNG).");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setStatus("الصورة كبيرة بزاف. صوّرها من جديد بجودة عادية.");
      return;
    }
    setBusy(true);
    setStatus("نضغطو الصورة باش ترفع بسرعة...");
    try {
      const result = await compressImage(file);
      state.file = file;
      state.dataUrl = result.dataUrl;
      state.originalSize = result.originalSize;
      state.compressedSize = result.compressedSize;
      state.hasResult = false;
      state.lastResult = null;
      const preview = document.querySelector("[data-kh-lesson-preview]");
      const image = preview?.querySelector("[data-kh-lesson-preview-image]");
      if (image) image.src = result.dataUrl;
      if (preview) preview.hidden = false;
      const note = preview?.querySelector("[data-kh-lesson-preview-note]");
      if (note) {
        const sizeLine = result.compressedSize < result.originalSize
          ? `ضغطناها من ${sizeLabel(result.originalSize)} إلى ${sizeLabel(result.compressedSize)}`
          : `حجمها ${sizeLabel(result.compressedSize)}`;
        note.textContent = `الصورة جاهزة (${result.width}×${result.height}) — ${sizeLine}. راجعها قبل ما تحل.`;
      }
      setStatus("الصورة جاهزة. اضغط «حل التمرين» باش نقراوها ونحلوها.");
      const resultBox = document.querySelector("[data-kh-lesson-result]");
      if (resultBox) { resultBox.innerHTML = ""; resultBox.hidden = true; }
      try { preview?.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (_error) { /* ignore */ }
    } catch (_error) {
      state.dataUrl = "";
      setStatus("ما قدرناش نقراو الصورة. عاود صورها أو اختار صورة JPG واضحة.");
    } finally {
      setBusy(false);
    }
  }

  function retake() {
    state.file = null;
    state.dataUrl = "";
    state.hasResult = false;
    state.lastResult = null;
    const preview = document.querySelector("[data-kh-lesson-preview]");
    if (preview) preview.hidden = true;
    const result = document.querySelector("[data-kh-lesson-result]");
    if (result) { result.innerHTML = ""; result.hidden = true; }
    setStatus("عاود صور التمرين قريب وبوضوح.");
    const cameraInput = document.querySelector("[data-kh-lesson-camera-input]");
    if (cameraInput) {
      try { cameraInput.value = ""; } catch (_error) { /* ignore */ }
      cameraInput.click();
    }
  }

  async function callAI(payload) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 65000);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: payload.question || "حل التمرين الموجود في الصورة",
          image: payload.image || "",
          mode: "lessons",
          ocrText: payload.ocrText || "",
          language: language(),
        }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!data) throw new Error("AI empty");
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (state.tesseractPromise) return state.tesseractPromise;
    state.tesseractPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = TESSERACT_URL;
      script.async = true;
      script.onload = () => window.Tesseract ? resolve(window.Tesseract) : reject(new Error("Tesseract missing"));
      script.onerror = () => reject(new Error("Tesseract load failed"));
      document.head.appendChild(script);
    });
    return state.tesseractPromise;
  }

  async function clientOcr(dataUrl, file) {
    const Tesseract = await loadTesseract();
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("OCR timeout")), 65000));
    const options = {
      logger: (message) => {
        if (message && message.status === "recognizing text") {
          setStatus("نقراو الصورة بالـ OCR... " + Math.round((message.progress || 0) * 100) + "%");
        }
      },
    };
    let result;
    try {
      result = await Promise.race([Tesseract.recognize(file || dataUrl, "ara+fra+eng", options), timeout]);
    } catch (error) {
      if (!file) throw error;
      result = await Promise.race([Tesseract.recognize(dataUrl, "ara+fra+eng", options), timeout]);
    }
    const text = String(result?.data?.text || "").replace(/[‎‏]/g, "").trim();
    const confidence = Number(result?.data?.confidence || 0);
    if (text.length < 3 || (confidence > 0 && confidence < 20)) return null;
    return { text, confidence };
  }

  function makeCard(answer, provider, unreadable) {
    const card = document.createElement("article");
    card.setAttribute("data-kh-lesson-card", "1");
    if (unreadable) card.setAttribute("data-kh-lesson-unreadable", "1");
    if (provider) card.setAttribute("data-kh-lesson-provider", String(provider));
    const canSpeak = !unreadable && provider !== "busy" && provider !== "error" && !/^المساعد راهو مشغول/.test(String(answer || ""));
    card.style.background = "rgba(15, 23, 42, 0.96)";
    card.style.color = "#ffffff";
    card.innerHTML = `
      <div class="kh-lesson-card-head">
        <span class="kh-lesson-badge">${unreadable ? "الصورة ما كانتش واضحة" : "حل التمرين"}</span>
        ${canSpeak ? '<button type="button" class="kh-lesson-speak" data-kh-lesson-speak="1">اسمع الجواب</button>' : ""}
      </div>
      <p class="kh-lesson-question">تمرين من الصورة</p>
      <p class="kh-lesson-answer"></p>
      ${unreadable ? '<button type="button" class="kh-lesson-speak" data-kh-lesson-retry-solve="1">عاود المحاولة</button>' : ""}
    `;
    const answerNode = card.querySelector(".kh-lesson-answer");
    answerNode.textContent = String(answer || "");
    const speakButton = card.querySelector("[data-kh-lesson-speak]");
    if (speakButton) {
      speakButton.addEventListener("click", () => {
        speak(answerNode.textContent || "");
        speakButton.textContent = "اسمع الجواب";
      });
    }
    const retry = card.querySelector("[data-kh-lesson-retry-solve]");
    if (retry) retry.addEventListener("click", () => solveImage());
    return card;
  }

  function showResult(answer, provider, unreadable) {
    const resultBox = document.querySelector("[data-kh-lesson-result]");
    if (!resultBox) return;
    resultBox.innerHTML = "";
    resultBox.hidden = false;
    const card = makeCard(answer, provider, unreadable);
    resultBox.append(card);
    state.hasResult = true;
    state.lastResult = { answer, provider, unreadable };
    try { card.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (_error) { /* ignore */ }
    if (!unreadable && provider !== "busy" && provider !== "error" && !/^المساعد راهو مشغول/.test(String(answer || "")) && autoSpeakEnabled()) speak(answer);
  }

  async function solveImage() {
    if (state.busy || !state.dataUrl) return;
    setBusy(true);
    setStatus("نقرا الصورة ونحل التمرين...");
    let data = null;
    try {
      try {
        data = await callAI({ question: "حل التمرين الموجود في الصورة", image: state.dataUrl });
      } catch (_error) {
        data = null;
      }
      if (!data || data.unreadable || !data.reply) {
        setStatus("الصورة ما كانتش واضحة للـ AI، نعاودو نقراوها بـ OCR مجاني...");
        let ocr = null;
        try { ocr = await clientOcr(state.dataUrl, state.file); } catch (_error) { ocr = null; }
        if (ocr && ocr.text) {
          setStatus("لقينا النص، نحل التمرين...");
          data = await callAI({
            question: "حل التمرين التالي من الصورة:\n" + ocr.text,
            ocrText: ocr.text,
          });
        }
      }
      if (!data || !data.reply || data.unreadable) {
        showResult(UNREADABLE, "vision-unreadable", true);
        setStatus("عاود صور التمرين قريب وبوضوح.");
        return;
      }
      const provider = String(data.provider || "");
      if (!/^(vision|lesson)/i.test(provider)) {
        showResult(UNREADABLE, "vision-unreadable", true);
        setStatus("ما قدرناش نثبتو الحل من الصورة. عاود صورها.");
        return;
      }
      showResult(data.reply, provider, false);
      setStatus("تم حل التمرين. تقدر تعاود تصور تمرين آخر.");
    } catch (_error) {
      showResult(UNREADABLE, "vision-unreadable", true);
      setStatus("ما قدرناش نكملو. عاود صور التمرين قريب وبوضوح.");
    } finally {
      setBusy(false);
    }
  }

  let scheduled = false;
  function scheduleUI() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      ensureUI();
      syncVisibility();
    }, 90);
  }

  try {
    const observer = new MutationObserver(scheduleUI);
    observer.observe(document.body, { childList: true, subtree: true });
  } catch (_error) { /* ignore */ }

  document.addEventListener("click", (event) => {
    const mode = event.target.closest && event.target.closest('[data-testid^="button-ai-mode"]');
    if (mode) setTimeout(scheduleUI, 60);
  }, true);

  document.addEventListener("submit", (event) => {
    if (event.target && event.target.closest && event.target.closest('[data-testid="panel-ai-helper-main"]')) {
      setTimeout(scheduleUI, 60);
    }
  }, true);

  setTimeout(ensureUI, 0);
  setTimeout(ensureUI, 700);
  setTimeout(ensureUI, 1800);
})();
