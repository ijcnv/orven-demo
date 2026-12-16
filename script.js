document.addEventListener("DOMContentLoaded", () => {
  // 1) حركة الانبثاق عند التمرير
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  document.querySelectorAll(".reveal-pop").forEach((el) => revealObserver.observe(el));

  // 2) قائمة الجوال
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const navLinks = document.getElementById("navLinks");

  if (mobileMenuBtn && navLinks) {
    mobileMenuBtn.addEventListener("click", () => {
      navLinks.classList.toggle("is-mobile-open");
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => navLinks.classList.remove("is-mobile-open"));
    });
  }

  // 3) نافذة تسجيل الدخول المنبثقة (Modal)
  const loginModal = document.getElementById("loginModal");
  const openLoginModalBtn = document.getElementById("openLoginModalBtn");
  const closeLoginModalBtn = document.getElementById("closeLoginModalBtn");
  const ownerLoginForm = document.getElementById("ownerLoginForm");
  const loginFeedback = document.getElementById("loginFeedback");

  function toggleLoginModal(show) {
    if (!loginModal) return;
    loginModal.classList.toggle("is-open", show);
    loginModal.setAttribute("aria-hidden", String(!show));
  }

  if (openLoginModalBtn) openLoginModalBtn.addEventListener("click", () => toggleLoginModal(true));
  if (closeLoginModalBtn) closeLoginModalBtn.addEventListener("click", () => toggleLoginModal(false));
  if (loginModal) {
    loginModal.addEventListener("click", (e) => {
      if (e.target === loginModal) toggleLoginModal(false);
    });
  }

  if (ownerLoginForm) {
    ownerLoginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const username = document.getElementById("loginUsernameInput").value.trim();
      if (!username) return;
      loginFeedback.textContent = `مرحباً (${username})، جاري نقلك إلى لوحة الإعدادات...`;
      setTimeout(() => {
        window.location.href = "settings.html";
      }, 900);
    });
  }

  // 4) توليد رمز QR حقيقي قابل للمسح يفتح صفحة order.html
  const realQrContainer = document.getElementById("realQrContainer");

  function renderRealQr(orderCode) {
    if (!realQrContainer) return;
    realQrContainer.innerHTML = "";
    const targetUrl = new URL("order.html", window.location.href);
    targetUrl.searchParams.set("order", orderCode);

    if (typeof QRCode !== "undefined") {
      new QRCode(realQrContainer, {
        text: targetUrl.href,
        width: 170,
        height: 170,
        colorDark: "#0f172a",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.M
      });
    } else {
      realQrContainer.textContent = targetUrl.href;
    }
  }

  renderRealQr("ORD-112");

  // 5) التنبيه الصوتي والاهتزاز + المؤقت التنازلي
  function playChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      [659.25, 987.77].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const startAt = ctx.currentTime + idx * 0.18;
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.22, startAt + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + 0.37);
      });
      if (navigator.vibrate) navigator.vibrate([220, 90, 260]);
    } catch (_) {}
  }

  let remainingSeconds = 90;
  let timerInterval = null;
  const orderSimCard = document.getElementById("orderSimCard");
  const statusBadge = document.getElementById("statusBadge");
  const orderCodeText = document.getElementById("orderCodeText");
  const countdownDisplay = document.getElementById("countdownDisplay");
  const orderStatusText = document.getElementById("orderStatusText");
  const reviewPromptBox = document.getElementById("reviewPromptBox");
  const customRestaurantInput = document.getElementById("customRestaurantInput");
  const googleReviewLink = document.getElementById("googleReviewLink");

  function renderTimer() {
    const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
    const secs = String(remainingSeconds % 60).padStart(2, "0");
    countdownDisplay.textContent = `${mins}:${secs}`;
  }

  function triggerOrderReady() {
    clearInterval(timerInterval);
    timerInterval = null;
    remainingSeconds = 0;
    renderTimer();
    orderSimCard.classList.add("is-ready");
    statusBadge.textContent = "جاهز للاستلام ✓";
    orderStatusText.textContent = "تم إرسال الرنين والاهتزاز إلى جوال الضيف!";
    reviewPromptBox.classList.remove("is-hidden");
    playChime();
  }

  document.getElementById("startTimerBtn").addEventListener("click", () => {
    if (timerInterval || remainingSeconds <= 0) return;
    orderSimCard.classList.remove("is-ready");
    statusBadge.textContent = "بالتحضير...";
    timerInterval = setInterval(() => {
      if (remainingSeconds > 1) {
        remainingSeconds -= 1;
        renderTimer();
      } else {
        triggerOrderReady();
      }
    }, 1000);
  });

  document.getElementById("markReadyBtn").addEventListener("click", triggerOrderReady);

  document.getElementById("resetTimerBtn").addEventListener("click", () => {
    clearInterval(timerInterval);
    timerInterval = null;
    remainingSeconds = 90;
    const newCode = `ORD-${Math.floor(105 + Math.random() * 890)}`;
    orderCodeText.textContent = newCode;
    orderSimCard.classList.remove("is-ready");
    statusBadge.textContent = "قيد التحضير";
    orderStatusText.textContent = "طلب جديد — جاهز لتشغيل العدّاد";
    reviewPromptBox.classList.add("is-hidden");
    renderTimer();
    renderRealQr(newCode);
  });

  if (customRestaurantInput && googleReviewLink) {
    customRestaurantInput.addEventListener("input", (e) => {
      const name = e.target.value.trim() || "Sanaa Restaurant";
      googleReviewLink.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`;
    });
  }

  // 6) بطاقة الأختام البصرية التفاعلية
  const stampsTarget = 6;
  let currentStamps = 2;
  let totalPoints = 120;
  const usedInvoices = new Set(["INV-100"]);

  const stampsVisualGrid = document.getElementById("stampsVisualGrid");
  const stampsProgressText = document.getElementById("stampsProgressText");
  const rewardStatusText = document.getElementById("rewardStatusText");
  const loyaltyFeedback = document.getElementById("loyaltyFeedback");
  const usedInvoicesList = document.getElementById("usedInvoicesList");

  function renderVisualStamps() {
    if (!stampsVisualGrid) return;
    stampsVisualGrid.innerHTML = "";
    for (let i = 1; i <= stampsTarget; i++) {
      const circle = document.createElement("div");
      circle.className = "stamp-circle" + (i <= currentStamps ? " is-stamped" : "");
      circle.textContent = i <= currentStamps ? "★" : i;
      stampsVisualGrid.appendChild(circle);
    }
    stampsProgressText.textContent = `${currentStamps} / ${stampsTarget} أختام`;
    rewardStatusText.textContent =
      currentStamps >= stampsTarget
        ? "🎉 المكافأة مكتملة وجاهزة للاستبدال الآن!"
        : `المكافأة: مشروب ضيافة مجاني (الرصيد: ${totalPoints} نقطة)`;
  }

  renderVisualStamps();

  document.getElementById("loyaltyForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const invoiceInput = document.getElementById("invoiceInput");
    const pointsInput = document.getElementById("pointsInput");
    const code = invoiceInput.value.trim().toUpperCase();
    const pts = parseInt(pointsInput.value, 10) || 0;

    if (!code || pts <= 0) return;

    if (usedInvoices.has(code)) {
      loyaltyFeedback.textContent = `⚠️ مرفوض: الفاتورة (${code}) مسجلة مسبقاً ولا يمكن تكرارها.`;
      return;
    }

    usedInvoices.add(code);
    totalPoints += pts;
    currentStamps = Math.min(stampsTarget, currentStamps + 1);
    renderVisualStamps();

    loyaltyFeedback.textContent = `✓ تم اعتماد الفاتورة ${code} وإضافة ختم و+${pts} نقطة.`;
    const li = document.createElement("li");
    li.innerHTML = `<span>${code}</span> <strong>+${pts} نقطة (ختم مسجل)</strong>`;
    usedInvoicesList.prepend(li);
    invoiceInput.value = "";
  });

  document.getElementById("redeemRewardBtn").addEventListener("click", () => {
    if (currentStamps < stampsTarget) {
      loyaltyFeedback.textContent = `متبقي (${stampsTarget - currentStamps}) أختام لإكمال البطاقة واستبدال المكافأة.`;
      return;
    }
    currentStamps = 0;
    renderVisualStamps();
    loyaltyFeedback.textContent = "🎁 تم استبدال المكافأة بنجاح وتصفير الأختام للدورة الجديدة!";
    const li = document.createElement("li");
    li.innerHTML = `<span>استبدال مكافأة</span> <strong>تصفير الأختام ✓</strong>`;
    usedInvoicesList.prepend(li);
  });

  // 7) نموذج طلب التجربة
  document.getElementById("demoForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const place = document.getElementById("placeNameInput").value.trim();
    const city = document.getElementById("cityInput").value.trim();
    document.getElementById("demoFeedback").textContent =
      `✓ تم استلام طلب المعاينة لمنشأة (${place} - ${city})، سنتواصل معك عبر واتساب قريباً.`;
    e.target.reset();
  });
});
