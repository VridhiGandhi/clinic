(function () {
  const form = document.getElementById("auth-form");
  if (!form) return;

  const setupBox = document.getElementById("setup-box");
  const modeLogin = document.getElementById("mode-login");
  const modeSignup = document.getElementById("mode-signup");
  const nameField = document.getElementById("name-field");
  const profileFields = document.getElementById("profile-fields");
  const confirmField = document.getElementById("confirm-field");
  const nameInput = document.getElementById("full-name");
  const ageInput = document.getElementById("age");
  const genderInput = document.getElementById("gender");
  const phoneInput = document.getElementById("phone");
  const passwordInput = document.getElementById("password");
  const confirmInput = document.getElementById("confirm-password");
  const submitBtn = document.getElementById("submit-auth");
  const message = document.getElementById("auth-message");

  let mode = "login";

  function setMode(next) {
    mode = next;
    modeLogin.classList.toggle("on", mode === "login");
    modeSignup.classList.toggle("on", mode === "signup");
    nameField.hidden = mode !== "signup";
    profileFields.hidden = mode !== "signup";
    confirmField.hidden = mode !== "signup";
    nameInput.required = mode === "signup";
    ageInput.required = mode === "signup";
    genderInput.required = mode === "signup";
    confirmInput.required = mode === "signup";
    passwordInput.autocomplete = mode === "signup" ? "new-password" : "current-password";
    submitBtn.textContent = mode === "signup" ? "Create account" : "Log in";
    clearMsg();
  }

  function showMsg(text, kind) {
    message.textContent = text;
    message.className = "auth-msg " + (kind || "");
  }
  function clearMsg() {
    message.textContent = "";
    message.className = "auth-msg";
  }

  function phoneDigits(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (digits.length === 10) return "91" + digits;
    if (digits.length === 12 && digits.startsWith("91")) return digits;
    return null;
  }

  function accountEmail(digits) {
    return digits + "@clinic-product.firebaseapp.com";
  }

  async function saveProfile(user, extra) {
    const db = firebase.firestore();
    const ref = db.collection("users").doc(user.uid);
    const existing = await ref.get();
    const prev = existing.exists ? existing.data() : {};
    await ref.set(
      {
        name: extra.name || prev.name || "",
        phone: extra.phone,
        age: extra.age || prev.age || "",
        gender: extra.gender || prev.gender || "",
        lastLoginAt: firebase.firestore.FieldValue.serverTimestamp(),
        createdAt: prev.createdAt || firebase.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }

  async function isNewMobile(email) {
    try {
      const methods = await firebase.auth().fetchSignInMethodsForEmail(email);
      return !methods || methods.length === 0;
    } catch (err) {
      return null;
    }
  }

  async function submit() {
    clearMsg();
    if (!window.firebaseReady()) {
      showMsg("Firebase is not connected yet.", "err");
      return;
    }
    const digits = phoneDigits(phoneInput.value);
    if (!digits) {
      showMsg("Enter a valid 10-digit Indian mobile number.", "err");
      return;
    }
    const password = passwordInput.value;
    if (password.length < 6) {
      showMsg("Password must be at least 6 characters.", "err");
      return;
    }
    if (mode === "signup" && !nameInput.value.trim()) {
      showMsg("Enter your full name to sign up.", "err");
      return;
    }
    if (mode === "signup" && !ageInput.value) {
      showMsg("Enter your age to sign up.", "err");
      return;
    }
    if (mode === "signup" && !genderInput.value) {
      showMsg("Select your gender to sign up.", "err");
      return;
    }
    if (mode === "signup" && password !== confirmInput.value) {
      showMsg("Passwords do not match.", "err");
      return;
    }

    const email = accountEmail(digits);
    const phone = "+" + digits;
    submitBtn.disabled = true;
    showMsg(mode === "signup" ? "Creating your account…" : "Logging in…");

    try {
      let cred;
      if (mode === "signup") {
        cred = await firebase.auth().createUserWithEmailAndPassword(email, password);
        if (nameInput.value.trim()) {
          await cred.user.updateProfile({ displayName: nameInput.value.trim() });
        }
      } else {
        const isNew = await isNewMobile(email);
        if (isNew === true) {
          showMsg("You are new. Please sign up.", "err");
          submitBtn.disabled = false;
          return;
        }
        try {
          cred = await firebase.auth().signInWithEmailAndPassword(email, password);
        } catch (err) {
          if (err.code === "auth/user-not-found") {
            showMsg("You are new. Please sign up.", "err");
            submitBtn.disabled = false;
            return;
          }
          if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password") {
            const again = await isNewMobile(email);
            if (again === true) {
              showMsg("You are new. Please sign up.", "err");
            } else {
              showMsg("Wrong password. Try again.", "err");
            }
            submitBtn.disabled = false;
            return;
          }
          throw err;
        }
      }
      await saveProfile(cred.user, {
        name: nameInput.value.trim(),
        phone: phone,
        age: ageInput.value,
        gender: genderInput.value,
      });
      showMsg("Welcome. Opening the clinic…", "ok");
      location.href = "index.html";
    } catch (err) {
      showMsg(readableError(err), "err");
    } finally {
      submitBtn.disabled = false;
    }
  }

  function readableError(err) {
    const code = err && err.code;
    if (code === "auth/email-already-in-use") return "This mobile number already has an account. Log in instead.";
    if (code === "auth/user-not-found") return "You are new. Please sign up.";
    if (code === "auth/invalid-credential" || code === "auth/wrong-password") return "Wrong password. Try again.";
    if (code === "auth/weak-password") return "Password must be at least 6 characters.";
    if (code === "auth/too-many-requests") return "Too many attempts. Wait a few minutes.";
    if (code === "auth/operation-not-allowed") {
      return "Enable Email/Password in Firebase: Authentication → Sign-in method → Email/Password.";
    }
    if (code === "auth/unauthorized-domain") {
      return "Add vridhigandhi.github.io in Authentication → Settings → Authorized domains.";
    }
    return (err && err.message) || "Could not complete sign in.";
  }

  document.querySelectorAll(".eye-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      const hide = input.type === "password";
      input.type = hide ? "text" : "password";
      btn.textContent = hide ? "🙈" : "👁";
      btn.setAttribute("aria-label", hide ? "Hide password" : "Show password");
    });
  });

  modeLogin.addEventListener("click", () => setMode("login"));
  modeSignup.addEventListener("click", () => setMode("signup"));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submit();
  });

  setMode("login");

  document.addEventListener("gandhi-auth", (ev) => {
    if (setupBox) setupBox.hidden = !!(ev.detail && ev.detail.ready);
    if (!window.firebaseReady()) {
      setupBox.hidden = false;
      showMsg("Firebase is not connected yet.", "err");
    }
  });
  if (!window.firebaseReady() && setupBox) setupBox.hidden = false;
})();
