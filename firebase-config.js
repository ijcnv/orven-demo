// ملف الربط السحابي والإعدادات المشتركة لمنظومة ORVEN
// 1) لتفعيل المزامنة السحابية الحقيقية بين أجهزة الكاشير وهواتف الزبائن عبر الإنترنت:
//    أنشئ مشروعاً مجانياً في Firebase (Firestore Database) والصق بياناتك هنا، ثم غيّر enabled إلى true.
const ORVEN_FIREBASE_CONFIG = {
  enabled: false,
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const ORVEN_CLOUD = (() => {
  const SETTINGS_KEY = "orven_restaurant_settings";
  const ORDERS_KEY = "orven_live_orders";
  const INVOICES_KEY = "orven_used_invoices";

  const defaultSettings = {
    restaurantName: "مطعم وكافيه ORVEN",
    googleReviewUrl: "https://www.google.com/maps/search/?api=1&query=Sanaa+Restaurant",
    stampsTarget: 6,
    rewardTitle: "مشروب أو طبق ضيافة مجاني"
  };

  let db = null;
  if (ORVEN_FIREBASE_CONFIG.enabled && typeof firebase !== "undefined") {
    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(ORVEN_FIREBASE_CONFIG);
      }
      db = firebase.firestore();
    } catch (err) {
      console.warn("Firebase init fallback to local mode:", err);
    }
  }

  // --- إدارة إعدادات المطعم ---
  async function getSettings() {
    if (db) {
      try {
        const doc = await db.collection("orven_config").doc("main_branch").get();
        if (doc.exists) return { ...defaultSettings, ...doc.data() };
      } catch (_) {}
    }
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
      return saved ? { ...defaultSettings, ...saved } : defaultSettings;
    } catch (_) {
      return defaultSettings;
    }
  }

  async function saveSettings(newSettings) {
    const merged = { ...defaultSettings, ...newSettings };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
    if (db) {
      await db.collection("orven_config").doc("main_branch").set(merged, { merge: true });
    }
    return merged;
  }

  // --- إدارة الطلبات الفورية ---
  async function upsertOrder(orderObj) {
    // حفظ محلي فوري
    let local = [];
    try { local = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]"); } catch (_) {}
    local = [orderObj, ...local.filter((o) => o.code !== orderObj.code)];
    localStorage.setItem(ORDERS_KEY, JSON.stringify(local));

    // حفظ سحابي
    if (db) {
      await db.collection("orven_orders").doc(orderObj.code).set(orderObj, { merge: true });
    }
  }

  async function markOrderReady(code) {
    let local = [];
    try { local = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]"); } catch (_) {}
    local = local.map((o) => (o.code === code ? { ...o, status: "ready" } : o));
    localStorage.setItem(ORDERS_KEY, JSON.stringify(local));

    if (db) {
      await db.collection("orven_orders").doc(code).update({ status: "ready" });
    }
  }

  async function deleteOrder(code) {
    let local = [];
    try { local = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]"); } catch (_) {}
    local = local.filter((o) => o.code !== code);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(local));

    if (db) {
      await db.collection("orven_orders").doc(code).delete();
    }
  }

  // الاستماع الفوري لجميع الطلبات (للوحة الكاشير)
  function subscribeAllOrders(callback) {
    if (db) {
      return db.collection("orven_orders").orderBy("createdAt", "desc").onSnapshot((snap) => {
        const list = [];
        snap.forEach((doc) => list.push(doc.data()));
        callback(list);
      });
    }
    const emitLocal = () => {
      try { callback(JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]")); } catch (_) { callback([]); }
    };
    emitLocal();
    const interval = setInterval(emitLocal, 1000);
    window.addEventListener("storage", emitLocal);
    return () => clearInterval(interval);
  }

  // الاستماع الفوري لطلب واحد محدد (لصفحة الزبون)
  function subscribeSingleOrder(code, callback) {
    if (db) {
      return db.collection("orven_orders").doc(code).onSnapshot((doc) => {
        callback(doc.exists ? doc.data() : null);
      });
    }
    const emitLocal = () => {
      try {
        const list = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
        callback(list.find((o) => o.code === code) || null);
      } catch (_) {
        callback(null);
      }
    };
    emitLocal();
    const interval = setInterval(emitLocal, 1000);
    window.addEventListener("storage", emitLocal);
    return () => clearInterval(interval);
  }

  // --- التحقق السحابي من عدم تكرار الفاتورة ---
  async function claimInvoice(invoiceCode) {
    const clean = invoiceCode.trim().toUpperCase();
    if (!clean) return { ok: false, reason: "empty" };

    if (db) {
      const ref = db.collection("orven_invoices").doc(clean);
      const snap = await ref.get();
      if (snap.exists) return { ok: false, reason: "duplicate" };
      await ref.set({ code: clean, claimedAt: Date.now() });
      return { ok: true };
    }

    let used = [];
    try { used = JSON.parse(localStorage.getItem(INVOICES_KEY) || '["INV-100"]'); } catch (_) {}
    if (used.includes(clean)) return { ok: false, reason: "duplicate" };
    used.push(clean);
    localStorage.setItem(INVOICES_KEY, JSON.stringify(used));
    return { ok: true };
  }

  return {
    isCloudEnabled: Boolean(db),
    getSettings,
    saveSettings,
    upsertOrder,
    markOrderReady,
    deleteOrder,
    subscribeAllOrders,
    subscribeSingleOrder,
    claimInvoice
  };
})();
