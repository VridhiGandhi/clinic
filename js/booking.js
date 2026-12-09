const SLOTS = [
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "12:30 PM",
  "06:00 PM",
  "06:30 PM",
  "07:00 PM",
  "07:30 PM",
  "08:00 PM",
  "08:30 PM",
];

const SLOT_CAP = 1;
const CLINIC_FOR_DOCTOR = {
  "Dr. Hitesh P. Gandhi": "Manmandir, Sitladevi Chawl, D.N. Nagar",
  "Dr. Mona Gandhi": "Dhanashree Heights, Azad Nagar",
};

const form = document.getElementById("booking-form");
const notice = document.getElementById("booking-notice");
const slotHidden = document.getElementById("slot");
const slotGrid = document.getElementById("slot-grid");

function slotDayId(doctor, date) {
  return `${doctor}_${date}`.replace(/[\/.#$\[\]]/g, "_");
}

function parseSlot(dateStr, slotLabel) {
  const [time, mer] = slotLabel.split(" ");
  const parts = time.split(":");
  let h = Number(parts[0]);
  const m = Number(parts[1]);
  if (mer === "PM" && h !== 12) h += 12;
  if (mer === "AM" && h === 12) h = 0;
  const t = new Date(`${dateStr}T00:00:00`);
  t.setHours(h, m, 0, 0);
  return t;
}

function isPastSlot(dateStr, slotLabel) {
  if (!dateStr) return false;
  return parseSlot(dateStr, slotLabel).getTime() <= Date.now();
}

function localCounts(doctor, date) {
  const bookings = JSON.parse(localStorage.getItem("gandhi-bookings") || "[]");
  const counts = {};
  bookings.forEach((b) => {
    if (b.doctor === doctor && b.date === date && b.slot) {
      counts[b.slot] = (counts[b.slot] || 0) + 1;
    }
  });
  return counts;
}

async function remoteCounts(doctor, date) {
  const g = window.gandhiAuth;
  if (!g || !g.db) return {};
  try {
    const snap = await g.db.collection("slotDays").doc(slotDayId(doctor, date)).get();
    if (!snap.exists) return {};
    return snap.data().counts || {};
  } catch (err) {
    return {};
  }
}

function mergeCounts(a, b) {
  const out = { ...a };
  Object.keys(b).forEach((k) => {
    out[k] = Math.max(out[k] || 0, b[k] || 0);
  });
  return out;
}

function selectedDoctor() {
  return form?.doctor?.value || "";
}

function selectedDate() {
  return form?.date?.value || "";
}

function renderSlots(counts) {
  if (!slotGrid) return;
  const doctor = selectedDoctor();
  const date = selectedDate();
  const chosen = slotHidden.value;
  slotGrid.innerHTML = "";

  SLOTS.forEach((slot) => {
    const used = counts[slot] || 0;
    const full = used >= SLOT_CAP;
    const past = isPastSlot(date, slot);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "slot-btn";
    btn.dataset.slot = slot;
    const blocked = !doctor || !date || full || past;
    if (full) btn.classList.add("is-full");
    if (chosen === slot && !blocked) btn.classList.add("is-on");
    btn.disabled = blocked;
    if (full) {
      btn.innerHTML = `${slot}<small>Full</small>`;
    } else if (past) {
      btn.innerHTML = `${slot}<small>Passed</small>`;
    } else {
      btn.textContent = slot;
    }
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      slotHidden.value = slot;
      slotHidden.dispatchEvent(new Event("change"));
      renderSlots(counts);
    });
    slotGrid.appendChild(btn);
  });

  if (chosen && (counts[chosen] >= SLOT_CAP || isPastSlot(date, chosen))) {
    slotHidden.value = "";
  }
}

async function refreshSlots() {
  const doctor = selectedDoctor();
  const date = selectedDate();
  if (!doctor || !date) {
    renderSlots({});
    return;
  }
  const remote = await remoteCounts(doctor, date);
  const local = localCounts(doctor, date);
  renderSlots(mergeCounts(remote, local));
}

function minDate() {
  const date = document.getElementById("date");
  if (!date) return;
  date.min = new Date().toISOString().split("T")[0];
}

function doctorContact(doctor) {
  if (doctor.includes("Mona")) {
    return { phone: "919867510576", email: "doctormonagandhi@gmail.com" };
  }
  return { phone: "919869999178", email: "doctorhiteshgandhi@gmail.com" };
}

async function takeSlot(doctor, date, slot) {
  const g = window.gandhiAuth;
  if (!g || !g.db) return true;
  const ref = g.db.collection("slotDays").doc(slotDayId(doctor, date));
  try {
    await g.db.runTransaction(async (t) => {
      const snap = await t.get(ref);
      const data = snap.exists ? snap.data() : { doctor, date, counts: {} };
      data.counts = data.counts || {};
      const n = data.counts[slot] || 0;
      if (n >= SLOT_CAP) {
        throw new Error("full");
      }
      data.counts[slot] = n + 1;
      t.set(ref, data);
    });
    return true;
  } catch (err) {
    if (err && err.message === "full") return false;
    return true;
  }
}

if (form) {
  minDate();
  renderSlots({});

  const params = new URLSearchParams(location.search);
  if (params.get("doctor")) form.doctor.value = params.get("doctor");
  if (params.get("clinic")) form.clinic.value = params.get("clinic");
  if (form.doctor.value && !form.clinic.value) {
    form.clinic.value = CLINIC_FOR_DOCTOR[form.doctor.value] || "";
  }

  form.doctor.addEventListener("change", () => {
    const mapped = CLINIC_FOR_DOCTOR[form.doctor.value];
    if (mapped) form.clinic.value = mapped;
    slotHidden.value = "";
    refreshSlots();
  });
  form.date.addEventListener("change", () => {
    slotHidden.value = "";
    refreshSlots();
  });

  refreshSlots();
  document.addEventListener("gandhi-auth", () => refreshSlots());

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    if (!data.slot) {
      notice.textContent = "Pick a time that is still open.";
      notice.className = "notice warn";
      return;
    }

    const taken = await takeSlot(data.doctor, data.date, data.slot);
    if (!taken) {
      notice.textContent = "That time just filled. Please choose another slot.";
      notice.className = "notice warn";
      await refreshSlots();
      return;
    }

    const contact = doctorContact(data.doctor);
    const message = [
      "New appointment request — Gandhi Clinic",
      `Name: ${data.name}`,
      `Phone: ${data.phone}`,
      `Email: ${data.email || "-"}`,
      `Doctor: ${data.doctor}`,
      `Clinic: ${data.clinic}`,
      `Date: ${data.date}`,
      `Time: ${data.slot}`,
      `Reason: ${data.reason || "-"}`,
    ].join("\n");

    const bookings = JSON.parse(localStorage.getItem("gandhi-bookings") || "[]");
    bookings.push({ ...data, createdAt: new Date().toISOString() });
    localStorage.setItem("gandhi-bookings", JSON.stringify(bookings));

    const g = window.gandhiAuth;
    if (g && g.db && window.gandhiUser) {
      try {
        await g.db.collection("appointments").add({
          ...data,
          uid: window.gandhiUser.uid,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
      } catch (err) {
        /* local save is enough if rules are tight */
      }
    }

    notice.textContent =
      "Request saved. WhatsApp will open so you can send it to the clinic. You can also call if you prefer.";
    notice.className = "notice show";

    const wa = `https://wa.me/${contact.phone}?text=${encodeURIComponent(message)}`;
    window.open(wa, "_blank");

    const mailto = `mailto:${contact.email}?subject=${encodeURIComponent(
      "Appointment request — Gandhi Clinic"
    )}&body=${encodeURIComponent(message)}`;
    setTimeout(() => {
      window.location.href = mailto;
    }, 600);

    form.reset();
    minDate();
    slotHidden.value = "";
    refreshSlots();
  });
}
