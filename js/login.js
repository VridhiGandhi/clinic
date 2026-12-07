(function () {
  const form = document.getElementById("auth-form");
  if (!form) return;

  const setupBox = document.getElementById("setup-box");
  const stepPhone = document.getElementById("step-phone");
  const stepOtp = document.getElementById("step-otp");
  const modeLogin = document.getElementById("mode-login");
  const modeSignup = document.getElementById("mode-signup");
  const nameField = document.getElementById("name-field");
  const nameInput = document.getElementById("full-name");
  const phoneInput = document.getElementById("phone");
  const otpInput = document.getElementById("otp");
  const sendBtn = document.getElementById("send-otp");
  const verifyBtn = document.getElementById("verify-otp");
  const resendBtn = document.getElementById("resend-otp");
  const backBtn = document.getElementById("back-phone");
  const message = document.getElementById("auth-message");
  const phonePreview = document.getElementById("phone-preview");

  let mode = "login";
  let confirmation = null;
  let verifier = null;
  let e164 = "";

  function setMode(next) {
    mode = next;
    modeLogin.classList.toggle("on", mode === "login");
    modeSignup.classList.toggle("on", mode === "signup");
    nameField.hidden = mode !== "signup";
    nameInput.required = mode === "signup";
    sendBtn.textContent = mode === "signup" ? "Send OTP to sign up" : "Send OTP to log in";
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

  function toE164(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (digits.length === 10) return "+91" + digits;
    if (digits.length === 12 && digits.startsWith("91")) return "+" + digits;
    if (String(raw).trim().startsWith("+") && digits.length >= 11) return "+" + digits;
    return null;
  }

  function makeVerifier() {
    if (verifier) {
      try {
        verifier.clear();
      } catch (e) {
        /* ignore */
      }
    }
    verifier = new firebase.auth.RecaptchaVerifier("recaptcha-container", {
      size: "invisible",
    });
    return verifier;
  }

  async function sendOtp() {
    clearMsg();
    if (!window.firebaseReady()) {
      showMsg("Add your Firebase keys in js/firebase-config.js first.", "err");
      return;
    }
    const phone = toE164(phoneInput.value);
    if (!phone) {
      showMsg("Enter a valid 10-digit Indian mobile number.", "err");
      return;
    }
    if (mode === "signup" && !nameInput.value.trim()) {
      showMsg("Enter your full name to sign up.", "err");
      return;
    }
    e164 = phone;
    sendBtn.disabled = true;
    showMsg("Sending OTP…");
    try {
      confirmation = await firebase.auth().signInWithPhoneNumber(phone, makeVerifier());
      stepPhone.hidden = true;
      stepOtp.hidden = false;
      phonePreview.textContent = phone;
      otpInput.value = "";
      otpInput.focus();
      showMsg("OTP sent to " + phone + ". Enter the 6-digit code.", "ok");
    } catch (err) {
      showMsg(readableError(err), "err");
    } finally {
      sendBtn.disabled = false;
    }
  }

  async function verifyOtp() {
    clearMsg();
    const code = otpInput.value.replace(/\D/g, "");
    if (!confirmation) {
      showMsg("Request an OTP first.", "err");
      return;
    }
    if (code.length !== 6) {
      showMsg("Enter the 6-digit OTP.", "err");
      return;
    }
    verifyBtn.disabled = true;
    showMsg("Checking OTP…");
    try {
      const result = await confirmation.confirm(code);
      const user = result.user;
      const db = firebase.firestore();
      const ref = db.collection("users").doc(user.uid);
      const existing = await ref.get();
      const isNew = !existing.exists;
      if (mode === "login" && isNew) {
        await ref.set({
          name: "",
          phone: user.phoneNumber,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          lastLoginAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
      } else if (mode === "signup") {
        await ref.set(
          {
            name: nameInput.value.trim(),
            phone: user.phoneNumber,
            createdAt: existing.exists
              ? existing.data().createdAt || firebase.firestore.FieldValue.serverTimestamp()
              : firebase.firestore.FieldValue.serverTimestamp(),
            lastLoginAt: firebase.firestore.FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      } else {
        await ref.set(
          { lastLoginAt: firebase.firestore.FieldValue.serverTimestamp(), phone: user.phoneNumber },
          { merge: true }
        );
      }
      showMsg("Welcome. Opening the clinic…", "ok");
      location.href = "index.html";
    } catch (err) {
      showMsg(readableError(err), "err");
    } finally {
      verifyBtn.disabled = false;
    }
  }

  function readableError(err) {
    const code = err && err.code;
    if (code === "auth/invalid-phone-number") return "That mobile number is not valid.";
    if (code === "auth/too-many-requests") return "Too many attempts. Wait a few minutes and try again.";
    if (code === "auth/invalid-verification-code") return "Wrong OTP. Check the SMS and try again.";
    if (code === "auth/code-expired") return "OTP expired. Request a new one.";
    if (code === "auth/captcha-check-failed") return "reCAPTCHA failed. Refresh the page and try again.";
    if (code === "auth/operation-not-allowed") return "Phone login is not enabled yet in Firebase Authentication.";
    if (code === "auth/unauthorized-domain") return "Add this website domain in Firebase Authentication → Settings → Authorized domains.";
    return (err && err.message) || "Could not complete sign in.";
  }

  modeLogin.addEventListener("click", () => setMode("login"));
  modeSignup.addEventListener("click", () => setMode("signup"));
  sendBtn.addEventListener("click", (e) => {
    e.preventDefault();
    sendOtp();
  });
  verifyBtn.addEventListener("click", (e) => {
    e.preventDefault();
    verifyOtp();
  });
  resendBtn.addEventListener("click", (e) => {
    e.preventDefault();
    sendOtp();
  });
  backBtn.addEventListener("click", (e) => {
    e.preventDefault();
    stepOtp.hidden = true;
    stepPhone.hidden = false;
    clearMsg();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (stepOtp.hidden) sendOtp();
    else verifyOtp();
  });

  setMode("login");

  document.addEventListener("gandhi-auth", (ev) => {
    if (setupBox) setupBox.hidden = !!(ev.detail && ev.detail.ready);
    if (!window.firebaseReady()) {
      setupBox.hidden = false;
      showMsg("Firebase is not connected yet. Follow the steps below, then refresh.", "err");
    }
  });
  if (!window.firebaseReady()) {
    if (setupBox) setupBox.hidden = false;
  }
})();
