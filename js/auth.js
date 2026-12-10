(function () {
  const isLoginPage = document.body.dataset.page === "login";
  const homeHref = "index.html";
  const loginHref = "login.html";

  function mountBoot() {
    if (document.querySelector(".boot-screen")) return;
    const el = document.createElement("div");
    el.className = "boot-screen";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.innerHTML =
      '<div class="boot-card">' +
      '<p class="boot-name">Gandhi Clinic</p>' +
      '<p class="boot-sub">Andheri West</p>' +
      '<div class="boot-spin" aria-hidden="true"></div>' +
      '<p class="boot-msg">Loading…</p>' +
      "</div>";
    document.body.appendChild(el);
  }
  if (document.body) mountBoot();

  function hideApp() {
    document.documentElement.classList.add("auth-wait");
    mountBoot();
  }
  function showApp() {
    document.documentElement.classList.remove("auth-wait");
  }

  if (!window.firebaseReady || !window.firebaseReady()) {
    if (!isLoginPage) {
      hideApp();
      location.href = loginHref;
      return;
    }
    showApp();
    document.dispatchEvent(new CustomEvent("gandhi-auth", { detail: { ready: false } }));
    return;
  }

  if (!firebase.apps.length) {
    firebase.initializeApp(window.firebaseConfig);
  }
  const auth = firebase.auth();
  const db = firebase.firestore();
  window.gandhiAuth = { auth, db };

  hideApp();

  auth.onAuthStateChanged(async (user) => {
    if (!user) {
      if (!isLoginPage) {
        location.href = loginHref;
        return;
      }
      showApp();
      document.dispatchEvent(new CustomEvent("gandhi-auth", { detail: { user: null, ready: true } }));
      return;
    }

    if (isLoginPage) {
      location.href = homeHref;
      return;
    }

    try {
      const snap = await db.collection("users").doc(user.uid).get();
      const profile = snap.exists ? snap.data() : { phone: user.phoneNumber };
      window.gandhiUser = { uid: user.uid, ...profile };
      addAccountControls(profile);
    } catch (err) {
      window.gandhiUser = { uid: user.uid, phone: user.phoneNumber };
      addAccountControls({ phone: user.phoneNumber });
    }
    showApp();
    document.dispatchEvent(new CustomEvent("gandhi-auth", { detail: { user, ready: true } }));
  });

  function addAccountControls(profile) {
    const end = document.querySelector(".header-end");
    if (!end || end.querySelector(".logout-btn")) return;
    const name = profile.name || profile.phone || "Patient";
    const wrap = document.createElement("div");
    wrap.className = "account-chip";
    wrap.innerHTML =
      '<span class="account-name"></span>' +
      '<a class="logout-btn" href="account.html">Password</a>' +
      '<button class="logout-btn" type="button">Log out</button>';
    wrap.querySelector(".account-name").textContent = name;
    wrap.querySelector("button.logout-btn").addEventListener("click", () => {
      auth.signOut().then(() => {
        location.href = loginHref;
      });
    });
    const staff = ["9869999178", "9867510576", "9082391198"];
    const n = String(profile.phone || "").replace(/\D/g, "").slice(-10);
    const mail = ((auth.currentUser && auth.currentUser.email) || "").split("@")[0].replace(/\D/g, "").slice(-10);
    if (staff.includes(n) || staff.includes(mail)) {
      const desk = document.createElement("a");
      desk.className = "logout-btn";
      desk.href = "admin.html";
      desk.textContent = "Clinic desk";
      wrap.insertBefore(desk, wrap.querySelector("button.logout-btn"));
    }
    end.prepend(wrap);
  }
})();
