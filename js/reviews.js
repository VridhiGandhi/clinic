const GOOGLE = {
  "Dr. Hitesh P. Gandhi": "https://maps.app.goo.gl/azK8mMuyozDHp8Wc8",
  "Dr. Mona Gandhi":
    "https://www.google.com/maps/search/?api=1&query=Dr+Mona+Gandhi+Dhanashree+Heights+Azad+Nagar+Andheri+West",
};

const ADMIN_PHONES = ["9869999178", "9867510576"];
const LOCAL_KEY = "gandhi-reviews";

const form = document.getElementById("review-form");
const listEl = document.getElementById("review-list");
const notice = document.getElementById("review-notice");
const starsInput = document.getElementById("review-stars");
const starBtns = [...document.querySelectorAll("#review-stars-ui button")];
const adminNote = document.getElementById("review-admin-note");

function last10(raw) {
  return String(raw || "").replace(/\D/g, "").slice(-10);
}

function isAdmin() {
  const phone = last10(window.gandhiUser && window.gandhiUser.phone);
  return ADMIN_PHONES.includes(phone);
}

function canDelete(review) {
  const uid = window.gandhiUser && window.gandhiUser.uid;
  return isAdmin() || (uid && review.uid === uid);
}

function localReviews() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
  } catch (err) {
    return [];
  }
}

function saveLocal(reviews) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(reviews));
}

function setStars(n) {
  starsInput.value = String(n);
  starBtns.forEach((b) => b.classList.toggle("on", Number(b.dataset.stars) <= n));
}

starBtns.forEach((btn) => {
  btn.addEventListener("click", () => setStars(Number(btn.dataset.stars)));
});

function showNotice(text, kind) {
  notice.textContent = text;
  notice.className = "notice " + (kind || "show");
}

function starLine(n) {
  const s = Number(n) || 0;
  return "★".repeat(s) + "☆".repeat(Math.max(0, 5 - s));
}

function render(reviews) {
  if (adminNote) adminNote.hidden = !isAdmin();
  const sorted = [...reviews].sort((a, b) => {
    const ta = a.createdAtMs || 0;
    const tb = b.createdAtMs || 0;
    return tb - ta;
  });
  if (!sorted.length) {
    listEl.innerHTML = "<p class='slot-note'>No reviews on this website yet.</p>";
    return;
  }
  listEl.innerHTML = "";
  sorted.forEach((r) => {
    const item = document.createElement("article");
    item.className = "review-item";
    const when = r.createdAtMs ? new Date(r.createdAtMs).toLocaleDateString("en-IN") : "";
    item.innerHTML =
      "<strong></strong>" +
      "<p class='stars-read'></p>" +
      "<p class='review-body'></p>" +
      "<p class='slot-note'></p>";
    item.querySelector("strong").textContent = r.doctor || "";
    item.querySelector(".stars-read").textContent = starLine(r.stars);
    item.querySelector(".review-body").textContent = r.text || "";
    item.querySelector(".slot-note").textContent = [r.name, when].filter(Boolean).join(" · ");
    if (canDelete(r) && r.id) {
      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn-ghost";
      del.textContent = "Delete";
      del.addEventListener("click", () => removeReview(r.id));
      item.appendChild(del);
    }
    listEl.appendChild(item);
  });
}

async function loadReviews() {
  const local = localReviews();
  const g = window.gandhiAuth;
  if (!g || !g.db) {
    render(local);
    return;
  }
  try {
    const snap = await g.db.collection("reviews").orderBy("createdAt", "desc").get();
    const remote = snap.docs.map((doc) => {
      const d = doc.data();
      const ms = d.createdAt && d.createdAt.toMillis ? d.createdAt.toMillis() : Date.now();
      return { id: doc.id, ...d, createdAtMs: ms };
    });
    render(remote);
  } catch (err) {
    render(local);
  }
}

async function removeReview(id) {
  if (!id) return;
  if (!window.confirm("Delete this review from the website?")) return;
  const g = window.gandhiAuth;
  if (g && g.db) {
    try {
      await g.db.collection("reviews").doc(id).delete();
    } catch (err) {
      showNotice("Could not delete. Clinic numbers must be used to log in, and Firestore rules must allow reviews.", "warn");
      return;
    }
  }
  saveLocal(localReviews().filter((r) => r.id !== id));
  showNotice("Removed from this website. A Google review has to be taken down from Google, if they allow it.", "show");
  loadReviews();
}

function openGoogle(doctor, stars, text) {
  const url = GOOGLE[doctor];
  if (!url) return;
  const copy = `${stars} stars for ${doctor}. ${text}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(copy).catch(() => {});
  }
  window.open(url, "_blank", "noopener");
}

if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const doctor = form.doctor.value;
    const stars = Number(starsInput.value);
    const name = form.name.value.trim();
    const text = form.text.value.trim();
    if (!stars) {
      showNotice("Choose stars first.", "warn");
      return;
    }
    const user = window.gandhiUser || {};
    const payload = {
      doctor,
      stars,
      name,
      text,
      uid: user.uid || "",
      createdAtMs: Date.now(),
    };

    let id = "local-" + Date.now();
    const g = window.gandhiAuth;
    if (g && g.db && user.uid) {
      try {
        const ref = await g.db.collection("reviews").add({
          doctor,
          stars,
          name,
          text,
          uid: user.uid,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
        id = ref.id;
      } catch (err) {
        showNotice("Saved on this phone only. Add Firestore rules for reviews to show for everyone.", "warn");
      }
    }
    payload.id = id;
    const all = localReviews();
    all.unshift(payload);
    saveLocal(all);

    showNotice("Saved on the website. Google is opening — paste your review there if you also want it on Maps.", "show");
    form.reset();
    setStars(0);
    loadReviews();
    openGoogle(doctor, stars, text);
  });

  document.addEventListener("gandhi-auth", () => {
    if (window.gandhiUser && window.gandhiUser.name && !form.name.value) {
      form.name.value = window.gandhiUser.name;
    }
    loadReviews();
  });
  loadReviews();
}
