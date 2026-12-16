document.addEventListener("DOMContentLoaded", () => {
  // 1) مراقب الانبثاق عند النزول للأسفل (Scroll Reveal Pop)
  const revealElements = document.querySelectorAll(".reveal-pop");

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -30px 0px"
    }
  );

  function refreshRevealsInSection(sectionEl) {
    if (!sectionEl) return;
    const targets = sectionEl.querySelectorAll(".reveal-pop");
    targets.forEach((el) => {
      el.classList.remove("is-revealed");
      revealObserver.observe(el);
    });

    requestAnimationFrame(() => {
      targets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight - 20) {
          el.classList.add("is-revealed");
          revealObserver.unobserve(el);
        }
      });
    });
  }

  revealElements.forEach((el) => revealObserver.observe(el));
  refreshRevealsInSection(document.querySelector(".page-section.active"));

  // 2) التحكم باللوحة الجانبية الزجاجية 3D عبر زر الثلاث شخوط
  const openMenuBtn = document.getElementById("openMenuBtn");
  const sidebarStage = document.getElementById("sidebarStage");
  const sideMenu = document.getElementById("sideMenu");
  const glassBackdrop = document.getElementById("glassBackdrop");
  const sidebarSearchInput = document.getElementById("sidebarSearchInput");

  function setDrawerOpen(isOpen) {
    if (!sidebarStage) return;
    sidebarStage.classList.toggle("open", isOpen);
    if (glassBackdrop) glassBackdrop.classList.toggle("show", isOpen);
    if (openMenuBtn) {
      openMenuBtn.classList.toggle("active", isOpen);
      openMenuBtn.setAttribute("aria-expanded", String(isOpen));
    }
    if (!isOpen && sideMenu) {
      sideMenu.style.transform = "rotateX(0deg) rotateY(0deg)";
    }
  }

  if (openMenuBtn) {
    openMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const currentlyOpen = sidebarStage ? sidebarStage.classList.contains("open") : false;
      setDrawerOpen(!currentlyOpen);
    });
  }

  if (glassBackdrop) {
    glassBackdrop.addEventListener("click", () => setDrawerOpen(false));
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setDrawerOpen(false);
  });

  // استجابة الإمالة ثلاثية الأبعاد 3D عند تحريك الماوس فوق اللوحة
  if (sidebarStage && sideMenu) {
    sidebarStage.addEventListener("mousemove", (e) => {
      if (!sidebarStage.classList.contains("open")) return;
      const rect = sideMenu.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotateY = ((x - centerX) / centerX) * 7;
      const rotateX = -((y - centerY) / centerY) * 5;

      sideMenu.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    });

    sidebarStage.addEventListener("mouseleave", () => {
      sideMenu.style.transform = "rotateX(0deg) rotateY(0deg)";
    });
  }

  // فلترة البحث داخل اللوحة الجانبية
  const navItems = document.querySelectorAll(".nav-item");
  if (sidebarSearchInput) {
    sidebarSearchInput.addEventListener("input", (e) => {
      const term = e.target.value.toLowerCase().trim();
      navItems.forEach((item) => {
        const text = item.textContent.toLowerCase();
        item.style.display = text.includes(term) ? "flex" : "none";
      });
    });
  }

  // 3) التنقل بين الأقسام وتحديث عدّاد الشرائح
  const sections = document.querySelectorAll(".page-section");
  const breadcrumbText = document.getElementById("breadcrumbText");
  const slideCounterText = document.getElementById("slideCounterText");
  const sectionOrder = [
    "homeSection",
    "loginSection",
    "rolesSection",
    "trackerSection",
    "loyaltySection",
    "plansSection",
    "demoSection"
  ];

  function navigateToSection(targetId, customLabel) {
    const matchingNav = Array.from(navItems).find(
      (item) => item.getAttribute("data-section") === targetId
    );
    const label =
      customLabel ||
      (matchingNav ? matchingNav.getAttribute("data-label") : "كيف يعمل النظام");

    navItems.forEach((item) => {
      item.classList.toggle("active", item.getAttribute("data-section") === targetId);
    });

    let activeSec = null;
    sections.forEach((sec) => {
      const isMatch = sec.id === targetId;
      sec.classList.toggle("active", isMatch);
      if (isMatch) activeSec = sec;
    });

    if (breadcrumbText) {
      breadcrumbText.textContent = `ORVEN — ${label}`;
    }

    if (slideCounterText) {
      const idx = sectionOrder.indexOf(targetId);
      const num = idx >= 0 ? String(idx + 1).padStart(2, "0") : "01";
      slideCounterText.textContent = `${num} / 07`;
    }

    setDrawerOpen(false);
    refreshRevealsInSection(activeSec);
  }

  navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-section");
      const label = btn.getAttribute("data-label");
      navigateToSection(targetId, label);
    });
  });

  document.querySelectorAll("[data-jump-section]").forEach((jumpBtn) => {
    jumpBtn.addEventListener("click", () => {
      const targetId = jumpBtn.getAttribute("data-jump-section");
      navigateToSection(targetId);
    });
  });

  // 4) تسجيل دخول صاحب المطعم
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

      loginFeedback.textContent = `مرحباً (${username})، تم تسجيل الدخول للمعاينة؛ سيتم ربط التحقق المشفر بالخادم في المرحلة القادمة.`;
      loginPasswordInput.value = "";
    });
  }

  // 5) تنبيه صوتي واهتزاز عند جاهزية الدور
  function playChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const notes = [659.25, 987.77];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;

        const startAt = ctx.currentTime + idx * 0.2;
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.2, startAt + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.36);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + 0.38);
      });

      if (navigator.vibrate) {
        navigator.vibrate([200, 80, 240]);
      }
    } catch (_) {
      // تجاهل إذا منع المتصفح الصوت قبل التفاعل
    }
  }

  // 6) مولد رمز QR محلي على Canvas
  const qrCanvas = document.getElementById("qrCanvas");
  const orderCodeText = document.getElementById("orderCodeText");

  function drawQrCanvas(payloadText) {
    if (!qrCanvas) return;
    const ctx = qrCanvas.getContext("2d");
    const size = qrCanvas.width;
    const cells = 21;
    const cellSize = Math.floor(size / cells);
    const offset = Math.floor((size - cells * cellSize) / 2);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);

    function drawFinder(r, c) {
      for (let dr = 0; dr < 7; dr++) {
        for (let dc = 0; dc < 7; dc++) {
          const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          ctx.fillStyle = isBorder || isCenter ? "#1f2328" : "#ffffff";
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
          ctx.fillStyle = "#1f2328";
          ctx.fillRect(offset + c * cellSize, offset + r * cellSize, cellSize, cellSize);
        }
      }
    }
  }

  // 7) المؤقت التنازلي للدور وزر الجاهزية وتقييم Google
  let remainingSeconds = 90;
  let timerInterval = null;
  const countdownDisplay = document.getElementById("countdownDisplay");
  const orderStatusText = document.getElementById("orderStatusText");
  const startTimerBtn = document.getElementById("startTimerBtn");
  const markReadyBtn = document.getElementById("markReadyBtn");
  const resetTimerBtn = document.getElementById("resetTimerBtn");
  const reviewPromptBox = document.getElementById("reviewPromptBox");

  function renderTimer() {
    if (!countdownDisplay) return;
    const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
    const secs = String(remainingSeconds % 60).padStart(2, "0");
    countdownDisplay.textContent = `${mins}:${secs}`;
  }

  function triggerOrderReady() {
    clearInterval(timerInterval);
    timerInterval = null;
    remainingSeconds = 0;
    renderTimer();
    if (orderStatusText) {
      orderStatusText.textContent = "طلبك جاهز على الكاونتر! تم إطلاق التنبيه الصوتي.";
    }
    if (reviewPromptBox) {
      reviewPromptBox.classList.remove("is-hidden");
    }
    playChime();
  }

  function startTimer() {
    if (timerInterval || remainingSeconds <= 0) return;
    if (orderStatusText) {
      orderStatusText.textContent = "بالتحضير — الضيف يتابع العدّاد على جواله";
    }
    timerInterval = setInterval(() => {
      if (remainingSeconds > 1) {
        remainingSeconds -= 1;
        renderTimer();
      } else {
        triggerOrderReady();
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
    if (orderStatusText) orderStatusText.textContent = "طلب جديد — جاهز لتشغيل العدّاد";
    if (reviewPromptBox) reviewPromptBox.classList.add("is-hidden");
    renderTimer();
    drawQrCanvas(`ORVEN:${code}`);
  }

  if (startTimerBtn) startTimerBtn.addEventListener("click", startTimer);
  if (markReadyBtn) markReadyBtn.addEventListener("click", triggerOrderReady);
  if (resetTimerBtn) resetTimerBtn.addEventListener("click", resetOrder);

  renderTimer();
  drawQrCanvas("ORVEN:ORD-112");

  // 8) نظام الأختام والمكافآت ونقاط الولاء مع منع تكرار الفاتورة
  const stampsTarget = 6;
  let currentStamps = 2;
  let totalPoints = 120;
  const usedInvoices = new Set(["INV-100"]);

  const loyaltyForm = document.getElementById("loyaltyForm");
  const invoiceInput = document.getElementById("invoiceInput");
  const pointsInput = document.getElementById("pointsInput");
  const stampsProgressText = document.getElementById("stampsProgressText");
  const rewardStatusText = document.getElementById("rewardStatusText");
  const redeemRewardBtn = document.getElementById("redeemRewardBtn");
  const loyaltyFeedback = document.getElementById("loyaltyFeedback");
  const usedInvoicesList = document.getElementById("usedInvoicesList");

  function refreshLoyaltyDisplay() {
    if (stampsProgressText) {
      stampsProgressText.textContent = `${currentStamps} / ${stampsTarget} أختام`;
    }
    if (rewardStatusText) {
      const rewardHint = currentStamps >= stampsTarget
        ? "المكافأة مكتملة وجاهزة للاستبدال!"
        : `المكافأة: مشروب ضيافة مجاني (الرصيد: ${totalPoints} نقطة)`;
      rewardStatusText.textContent = rewardHint;
    }
  }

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
      currentStamps = Math.min(stampsTarget, currentStamps + 1);
      refreshLoyaltyDisplay();

      loyaltyFeedback.textContent = `تمت إضافة ختم و+${addedPts} نقطة للفاتورة ${invoiceCode}.`;

      const li = document.createElement("li");
      li.textContent = `${invoiceCode} — ختم + ${addedPts} نقطة`;
      usedInvoicesList.prepend(li);
      invoiceInput.value = "";
    });
  }

  if (redeemRewardBtn) {
    redeemRewardBtn.addEventListener("click", () => {
      if (currentStamps < stampsTarget) {
        loyaltyFeedback.textContent = `باقي (${stampsTarget - currentStamps}) أختام لاستبدال المكافأة.`;
        return;
      }
      currentStamps = 0;
      refreshLoyaltyDisplay();
      loyaltyFeedback.textContent = "تم استبدال المكافأة بنجاح وتصفير عدّاد الأختام للدورة الجديدة.";

      const li = document.createElement("li");
      li.textContent = "استبدال مكافأة — تم تصفير الأختام";
      usedInvoicesList.prepend(li);
    });
  }

  refreshLoyaltyDisplay();

  // 9) نموذج طلب التجربة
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
