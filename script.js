/* =========================================================
   [1] التنقل بين أقسام اللوحة
   ========================================================= */
function showPage(page) {
  document.querySelectorAll('.section').forEach((s) => s.classList.remove('show'));
  const targetSection = document.getElementById(page);
  if (targetSection) {
    targetSection.classList.add('show');
  }

  document.querySelectorAll('.nav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.page === page);
  });

  const names = {
    home: 'الرئيسية',
    roles: 'الأدوار والصلاحيات',
    'live-demo': 'المؤقت والـ QR',
    loyalty: 'نقاط الولاء',
    packages: 'الباقات',
    contact: 'طلب تجربة'
  };

  const titleEl = document.getElementById('pageTitle');
  const crumbEl = document.querySelector('.crumb');
  if (titleEl) titleEl.textContent = names[page] || 'الرئيسية';
  if (crumbEl) crumbEl.textContent = 'ORVEN / ' + (names[page] || 'الرئيسية');
  window.scrollTo(0, 0);
}

document.querySelectorAll('.nav a').forEach((a) => {
  a.addEventListener('click', () => showPage(a.dataset.page));
});

/* =========================================================
   [2] إعدادات المؤقت والفواتير والنقاط
   ========================================================= */
let remainingSeconds = 20;
let timerInterval = null;
let currentInvoice = '101';
let usedInvoices = new Set();

let currentPoints = 15;
const targetPoints = 17;

/* =========================================================
   [3] نغمة التنبيه عند الجاهزية أو انتهاء المؤقت
   ========================================================= */
function playAlertTone() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [0, 0.25, 0.5].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now + offset);

      gain.gain.setValueAtTime(0.25, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + offset);
      osc.stop(now + offset + 0.22);
    });
  } catch (e) {
    // تجاهل إذا منع المتصفح الصوت قبل التفاعل
  }
}

/* =========================================================
   [4] مولّد QR مدمج يعمل أوفلاين (Canvas)
   ========================================================= */
function drawQrCanvas(container, text, size = 148) {
  container.innerHTML = '';
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const modules = 21;
  const cell = Math.floor(size / modules);
  const offset = Math.floor((size - cell * modules) / 2);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);

  const grid = Array.from({ length: modules }, () => Array(modules).fill(false));

  function drawFinder(r0, c0) {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= modules || cc < 0 || cc >= modules) continue;
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[rr][cc] = onBorder || inCenter;
      }
    }
  }

  drawFinder(0, 0);
  drawFinder(0, modules - 7);
  drawFinder(modules - 7, 0);

  for (let i = 8; i < modules - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= modules - 8;
      const inBottomLeft = r >= modules - 8 && c < 8;
      const isTiming = r === 6 || c === 6;
      if (inTopLeft || inTopRight || inBottomLeft || isTiming) continue;

      hash ^= (r * 31 + c * 17 + text.length);
      hash = Math.imul(hash, 1664525) + 1013904223;
      grid[r][c] = ((hash >>> 24) & 1) === 1;
    }
  }

  ctx.fillStyle = '#070D1A';
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (grid[r][c]) {
        ctx.fillRect(offset + c * cell, offset + r * cell, cell, cell);
      }
    }
  }
}

function renderInvoiceQR(invoiceNumber) {
  const qrBox = document.getElementById('qr-box');
  const qrCaption = document.getElementById('qr-caption');
  if (!qrBox) return;

  const payload = `ORVEN|INV:${invoiceNumber}|LOYALTY`;
  drawQrCanvas(qrBox, payload, 148);

  if (qrCaption) {
    qrCaption.textContent = `كود الفاتورة #${invoiceNumber} — جاهز للمسح`;
  }
}

/* =========================================================
   [5] المؤقت التنازلي وإجراءات الكاشير والمطبخ
   ========================================================= */
function formatTime(sec) {
  const safeSec = Math.max(0, sec);
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function startCountdown(seconds) {
  clearInterval(timerInterval);
  remainingSeconds = seconds;

  const display = document.getElementById('timer-display');
  const alertStatus = document.getElementById('alert-status');
  if (display) display.textContent = formatTime(remainingSeconds);
  if (alertStatus) alertStatus.textContent = 'المؤقت يعمل الآن...';

  timerInterval = setInterval(() => {
    remainingSeconds -= 1;
    if (display) display.textContent = formatTime(remainingSeconds);

    if (remainingSeconds <= 0) {
      clearInterval(timerInterval);
      remainingSeconds = 0;
      if (display) display.textContent = '00:00';
      const badge = document.getElementById('order-badge');
      if (badge) badge.textContent = 'الطلب جاهز للاستلام';
      if (alertStatus) alertStatus.textContent = 'انتهى وقت الانتظار وتم إطلاق التنبيه الصوتي.';
      playAlertTone();
    }
  }, 1000);
}

function issueInvoice() {
  const invInput = document.getElementById('invoice-input');
  const durInput = document.getElementById('duration-input');
  const unitSelect = document.getElementById('unit-select');

  const rawInv = invInput ? invInput.value.trim() : '';
  currentInvoice = rawInv || '101';

  let rawDur = durInput ? parseInt(durInput.value, 10) : 10;
  if (isNaN(rawDur) || rawDur < 1) rawDur = 10;

  const totalSeconds = unitSelect && unitSelect.value === 'min' ? rawDur * 60 : rawDur;

  const custInv = document.getElementById('customer-invoice');
  const badge = document.getElementById('order-badge');
  if (custInv) custInv.textContent = '#' + currentInvoice;
  if (badge) badge.textContent = 'جاري التحضير';

  renderInvoiceQR(currentInvoice);
  startCountdown(totalSeconds);

  const nextNum = parseInt(currentInvoice, 10);
  if (!isNaN(nextNum) && invInput) {
    invInput.value = String(nextNum + 1);
  }
}

function setKitchenPreparing() {
  const badge = document.getElementById('order-badge');
  const alertStatus = document.getElementById('alert-status');
  if (badge) badge.textContent = 'جاري التحضير';
  if (alertStatus) alertStatus.textContent = 'المطبخ يعمل على تجهيز الطلب.';
}

function confirmOrderReady() {
  clearInterval(timerInterval);
  remainingSeconds = 0;
  const display = document.getElementById('timer-display');
  const badge = document.getElementById('order-badge');
  const alertStatus = document.getElementById('alert-status');
  if (display) display.textContent = '00:00';
  if (badge) badge.textContent = 'الطلب جاهز للاستلام';
  if (alertStatus) alertStatus.textContent = 'أكد المطبخ جاهزية الطلب وتم إطلاق التنبيه الصوتي.';
  playAlertTone();
}

/* =========================================================
   [6] نظام النقاط ومنع تكرار احتساب الفاتورة
   ========================================================= */
function addVisitPoint() {
  const rewardText = document.getElementById('reward-text');

  if (usedInvoices.has(currentInvoice)) {
    if (rewardText) {
      rewardText.textContent = `تنبيه: الفاتورة #${currentInvoice} تم احتساب نقاطها مسبقاً.`;
      rewardText.style.color = '#FB7185';
    }
    return;
  }

  usedInvoices.add(currentInvoice);
  currentPoints += 1;
  if (currentPoints > targetPoints) {
    currentPoints = 1;
  }
  renderPoints();
}

function renderPoints() {
  const pointsText = document.getElementById('points-text');
  const pointsBar = document.getElementById('points-bar');
  const rewardText = document.getElementById('reward-text');

  if (pointsText) pointsText.textContent = `${currentPoints} / ${targetPoints} نقطة`;
  const pct = Math.min(100, Math.round((currentPoints / targetPoints) * 100));
  if (pointsBar) pointsBar.style.width = `${pct}%`;

  if (rewardText) {
    if (currentPoints >= targetPoints) {
      rewardText.textContent = 'مبروك! اكتملت النقاط ويمكن استبدال المكافأة.';
      rewardText.style.color = '#FB7185';
    } else {
      const rem = targetPoints - currentPoints;
      rewardText.textContent = `باقي ${rem} ${rem === 1 ? 'نقطة' : 'نقاط'} للحصول على المكافأة.`;
      rewardText.style.color = '#94A3B8';
    }
  }
}

/* =========================================================
   [7] نموذج طلب التجربة والتشغيل الأولي
   ========================================================= */
function submitLeadForm(event) {
  event.preventDefault();
  const place = document.getElementById('place-name').value.trim();
  const phone = document.getElementById('phone-num').value.trim();
  const msg = document.getElementById('form-msg');

  if (!place || !phone) return;
  if (msg) msg.textContent = `تم تسجيل طلب التجربة لمنشأة "${place}".`;
  event.target.reset();
}

window.addEventListener('DOMContentLoaded', () => {
  renderInvoiceQR(currentInvoice);
  renderPoints();
  const display = document.getElementById('timer-display');
  if (display) display.textContent = formatTime(remainingSeconds);
});