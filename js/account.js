(function () {
  const form = document.getElementById("password-form");
  const message = document.getElementById("password-message");
  if (!form) return;

  function showMsg(text, kind) {
    message.textContent = text;
    message.className = "auth-msg " + (kind || "");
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

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const current = document.getElementById("current-password").value;
    const next = document.getElementById("new-password").value;
    const confirm = document.getElementById("confirm-password").value;
    if (next.length < 6) {
      showMsg("New password must be at least 6 characters.", "err");
      return;
    }
    if (next !== confirm) {
      showMsg("New passwords do not match.", "err");
      return;
    }
    if (next === current) {
      showMsg("Choose a password that is different from the current one.", "err");
      return;
    }

    const g = window.gandhiAuth;
    const user = g && g.auth && g.auth.currentUser;
    if (!user || !user.email) {
      showMsg("Please log in first.", "err");
      return;
    }

    showMsg("Updating…");
    try {
      const cred = firebase.auth.EmailAuthProvider.credential(user.email, current);
      await user.reauthenticateWithCredential(cred);
      await user.updatePassword(next);
      form.reset();
      showMsg("Password updated. Use the new one the next time you log in.", "ok");
    } catch (err) {
      const code = err && err.code;
      if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
        showMsg("Current password is wrong.", "err");
      } else if (code === "auth/weak-password") {
        showMsg("New password must be at least 6 characters.", "err");
      } else if (code === "auth/too-many-requests") {
        showMsg("Too many attempts. Wait a few minutes.", "err");
      } else {
        showMsg((err && err.message) || "Could not update password.", "err");
      }
    }
  });
})();
