document.addEventListener("DOMContentLoaded", () => {
  // 1) التحكم بفتح وإغلاق القائمة الجانبية على الجوال بدون ظلال معيقة
  const openMenuBtn = document.getElementById("openMenuBtn");
  const closeMenuBtn = document.getElementById("closeMenuBtn");
  const menuBackdrop = document.getElementById("menuBackdrop");

  function setMenuOpen(isOpen) {
    document.body.classList.toggle("menu-open", isOpen);
    if (menuBackdrop) {
      menuBackdrop.setAttribute("aria-hidden", "true");
    }
  }

  if (openMenuBtn) {
    openMenuBtn.addEventListener("click", (e) => {
      e.preventDefault();
      setMenuOpen(true);
    });
  }

  if (closeMenuBtn) {
    closeMenuBtn.addEventListener("click", (e) => {
      e.preventDefault();
      setMenuOpen(false);
    });
  }

  // 2) التنقل بين الأقسام
  const navItems = document.querySelectorAll(".nav-item");
  const sections = document.querySelectorAll(".page-section");
  const breadcrumbText = document.getElementById("breadcrumbText");

  navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-section");
      const label = btn.textContent.trim().replace(/^[^\s]+\s*/, "");

      navItems.forEach((item) => item.classList.remove("active"));
      btn.classList.add("active");

      sections.forEach((sec) => {
        sec.classList.toggle("active", sec.id === targetId);
      });

      if (breadcrumbText) {
        breadcrumbText.textContent = `ORVEN / ${label}`;
      }

      if (window.innerWidth <= 820) {
        setMenuOpen(false);
      }
    });
  });

  // 3) نموذج تسجيل دخول صاحب المطعم
  const ownerLoginForm = document.getElementById("ownerLoginForm");
  const loginUsernameInput = document.getElementById("loginUsernameInput");
  const loginPasswordInput = document.getElementById("loginPasswordInput");
  const loginFeedback = document.getElementById("loginFeedback");

  if (ownerLoginForm) {
    ownerLoginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const username = (loginUsernameInput.value || "").trim();
      const password = (loginPasswordInput.value || "").trim();
      if (!username || !password) return;

      loginFeedback.textContent = `مرحباً (${username})، جاري التحقق من بيانات اشتراك المطعم...`;
      loginPasswordInput.value = "";
    });
  }

  // 4) تنبيه صوتي (Chime) باستخدام Web Audio API
  function playChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const notes = [587.33, 880]; // D5 ثم A5

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;

        const startAt = ctx.currentTime + idx * 0.22;
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.18, startAt + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + 0.36);
      });
    } catch (_) {
      // تجاهل إذا منع المتصفح الصوت قبل التفاعل
    }
  }

  // 5) مولد رمز QR محلي على Canvas بألوان الهوية الدافئة
  const qrCanvas = document.getElementById("qrCanvas");
  const orderCodeText = document.getElementById("orderCodeText");

  function drawQrCanvas(payloadText) {
    if (!qrCanvas) return;
    const ctx = qrCanvas.getContext("2d");
    const size = qrCanvas.width;
    const cells = 21;
    const cellSize = Math.floor(size / cells);
    const offset = Math.floor((size - cells * cellSize) / 2);

    ctx.fillStyle = "#D5C4AE";
    ctx.fillRect(0, 0, size, size);

    function drawFinder(r, c) {
      for (let dr = 0; dr < 7; dr++) {
        for (let dc = 0; dc < 7; dc++) {
          const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          ctx.fillStyle = isBorder || isCenter ? "#1A120E" : "#D5C4AE";
          ctx.fillRect(offset + (c + dc) * cellSize, offset + (r + dr) * cellSize, cellSize, cellSize);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, cells - 7);
    drawFinder(cells - 7, 0);

    let hash = 2166136261;
    for (let i = 0; i < payloadText.length; i++) {
      hash ^= payloadText.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= cells - 8;
        const inBottomLeft = r >= cells - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;

        const mix = (hash ^ (r * 31 + c * 17)) >>> 0;
        if (mix % 2 === 0) {
          ctx.fillStyle = "#1A120E";
          ctx.fillRect(offset + c * cellSize, offset + r * cellSize, cellSize, cellSize);
        }
      }
    }
  }

  // 6) المؤقت التنازلي للطلب
  let remainingSeconds = 90;
  let timerInterval = null;
  const countdownDisplay = document.getElementById("countdownDisplay");
  const orderStatusText = document.getElementById("orderStatusText");
  const startTimerBtn = document.getElementById("startTimerBtn");
  const resetTimerBtn = document.getElementById("resetTimerBtn");
  const testChimeBtn = document.getElementById("testChimeBtn");

  function renderTimer() {
    if (!countdownDisplay) return;
    const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
    const secs = String(remainingSeconds % 60).padStart(2, "0");
    countdownDisplay.textContent = `${mins}:${secs}`;
  }

  function startTimer() {
    if (timerInterval) return;
    if (orderStatusText) {
      orderStatusText.textContent = "المؤقت يعمل — جاري تجهيز الطلب";
    }
    timerInterval = setInterval(() => {
      if (remainingSeconds > 0) {
        remainingSeconds -= 1;
        renderTimer();
      } else {
        clearInterval(timerInterval);
        timerInterval = null;
        if (orderStatusText) {
          orderStatusText.textContent = "الطلب جاهز للاستلام!";
        }
        playChime();
      }
    }, 1000);
  }

  function resetOrder() {
    clearInterval(timerInterval);
    timerInterval = null;
    remainingSeconds = 90;
    const randomOrderNum = Math.floor(105 + Math.random() * 890);
    const code = `ORD-${randomOrderNum}`;
    if (orderCodeText) orderCodeText.textContent = code;
    if (orderStatusText) orderStatusText.textContent = "تم إنشاء طلب جديد — جاهز للتشغيل";
    renderTimer();
    drawQrCanvas(`ORVEN:${code}`);
  }

  if (startTimerBtn) startTimerBtn.addEventListener("click", startTimer);
  if (resetTimerBtn) resetTimerBtn.addEventListener("click", resetOrder);
  if (testChimeBtn) testChimeBtn.addEventListener("click", playChime);

  renderTimer();
  drawQrCanvas("ORVEN:ORD-104");

  // 7) نظام نقاط الولاء ومنع تكرار الفاتورة
  let totalPoints = 120;
  const usedInvoices = new Set(["INV-100"]);
  const loyaltyForm = document.getElementById("loyaltyForm");
  const invoiceInput = document.getElementById("invoiceInput");
  const pointsInput = document.getElementById("pointsInput");
  const pointsBalance = document.getElementById("pointsBalance");
  const loyaltyFeedback = document.getElementById("loyaltyFeedback");
  const usedInvoicesList = document.getElementById("usedInvoicesList");

  if (loyaltyForm) {
    loyaltyForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const invoiceCode = (invoiceInput.value || "").trim().toUpperCase();
      const addedPts = parseInt(pointsInput.value, 10) || 0;

      if (!invoiceCode || addedPts <= 0) return;

      if (usedInvoices.has(invoiceCode)) {
        loyaltyFeedback.textContent = `تنبيه: الفاتورة (${invoiceCode}) مسجلة مسبقاً ولا يمكن تكرارها.`;
        return;
      }

      usedInvoices.add(invoiceCode);
      totalPoints += addedPts;
      pointsBalance.textContent = `${totalPoints} نقطة`;
      loyaltyFeedback.textContent = `تمت إضافة +${addedPts} نقطة للفاتورة ${invoiceCode}.`;

      const li = document.createElement("li");
      li.textContent = `${invoiceCode} — +${addedPts} نقطة`;
      usedInvoicesList.prepend(li);
      invoiceInput.value = "";
    });
  }

  // 8) نموذج طلب التجربة
  const demoForm = document.getElementById("demoForm");
  const placeNameInput = document.getElementById("placeNameInput");
  const cityInput = document.getElementById("cityInput");
  const demoFeedback = document.getElementById("demoFeedback");

  if (demoForm) {
    demoForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const place = (placeNameInput.value || "").trim();
      const city = (cityInput.value || "").trim();
      if (!place || !city) return;
      demoFeedback.textContent = `تم تسجيل طلب معاينة (${place}) في (${city}) بنجاح.`;
      demoForm.reset();
    });
  }
});